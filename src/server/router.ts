import { implement } from "@orpc/server"
import { recordAuditLog } from "@/modules/audit/server"
import { RESET_PASSWORD_PATH } from "@/modules/auth/domain"
import {
  createProduct,
  getPublicProductBySlug,
  listAdminProducts,
  listPublicProductDetails,
  listPublicProducts,
  setProductPublished,
  updateProduct,
} from "@/modules/catalog/server"
import {
  createColor,
  listAdminColors,
  listPublicColors,
  setColorLabelStatus,
  updateColorLabel,
} from "@/modules/colors/server"
import { getDashboardSummary } from "@/modules/dashboard/server"
import { listEmailDeliveriesAdmin } from "@/modules/emails/server"
import { checkHealth } from "@/modules/health/server"
import { requeueEmail } from "@/modules/jobs/requeue-email"
import { listJobsAdmin, retryAbandonedJob, runDueJobs } from "@/modules/jobs/server"
import { awaitsPayment } from "@/modules/orders/domain"
import {
  confirmProofUpload,
  createOrder,
  createProofDownloadUrl,
  listOrdersAdmin,
  lookupOrderByCode,
  regenerateOrderTrackingCodeAdmin,
  requestProofUpload,
  reviewProofAdmin,
  transitionOrderStatusAdmin,
} from "@/modules/orders/server"
import {
  listPaymentSettingsAdmin,
  loadPaymentMethods,
  setPaymentSetting,
  UnreadablePaymentError,
} from "@/modules/payments/server"
import {
  createSavRequest,
  listSavRequestsAdmin,
  lookupSavRequest,
  replyToSavAsAdmin,
  replyToSavAsClient,
  transitionSavStatusAdmin,
} from "@/modules/sav/server"
import { getBusinessSettings, updateBusinessSetting } from "@/modules/settings/server"
import { listSocialPosts, scheduleSocialPost } from "@/modules/social/server"
import { getSurveySummaryAdmin, submitSurveyResponse } from "@/modules/survey/server"
import { isAuthorizedAdminEmail } from "./auth/guard"
import type { Context } from "./context"
import { contract } from "./contract"
import { jobDepsFrom } from "./job-deps"
import { logError } from "./log"
import { type RateLimitPolicy, targetKey } from "./rate-limit"

export const os = implement(contract).$context<Context>()

/** Middleware : limite le débit par client selon une politique nommée. */
export function rateLimited(policy: RateLimitPolicy = "default") {
  return os.middleware(async ({ context, next, errors }) => {
    const { success, retryAfterSeconds } = await context.rateLimiters[policy].limit(
      context.clientKey,
    )
    if (!success) {
      throw errors.RATE_LIMITED({ data: { retryAfterSeconds } })
    }
    return next()
  })
}

/**
 * Second limit, keyed by what is being guessed: a password for an account, a tracking code for a
 * file number. It holds even when the attacker changes address between attempts.
 */
async function limitTarget(
  context: Context,
  target: string,
  rateLimited: (options: { data: { retryAfterSeconds: number } }) => Error,
): Promise<void> {
  const { success, retryAfterSeconds } = await context.rateLimiters.target.limit(target)
  if (!success) throw rateLimited({ data: { retryAfterSeconds } })
}

/** Middleware : vérifie la session Supabase Auth et la correspondance exacte avec ADMIN_EMAIL. */
export const requireAdmin = os.middleware(async ({ context, next, errors }) => {
  const user = await context.auth.getSession(context.reqHeaders)
  if (!user) throw errors.UNAUTHORIZED()
  // Signed in, but not the administrator.
  if (!isAuthorizedAdminEmail(user.email, context.config.adminEmail)) throw errors.FORBIDDEN()
  return next({ context: { admin: user } })
})

/** Mutations that queue work trigger a worker run after the response. */
const runsJobs = os.middleware(async ({ context, next }) => {
  const result = await next()
  context.scheduleJobs?.()
  return result
})

const health = {
  check: os.health.check.use(rateLimited("default")).handler(async ({ context }) => {
    return checkHealth(context.healthProbe, context.now())
  }),
}

const auth = {
  session: os.auth.session.use(rateLimited("default")).handler(async ({ context }) => {
    const user = await context.auth.getSession(context.reqHeaders)
    if (!user || !isAuthorizedAdminEmail(user.email, context.config.adminEmail)) {
      return { authenticated: false }
    }
    return { authenticated: true, email: user.email }
  }),
  login: os.auth.login.use(rateLimited("login")).handler(async ({ input, context, errors }) => {
    if (!isAuthorizedAdminEmail(input.email, context.config.adminEmail)) {
      throw errors.UNAUTHORIZED()
    }
    await limitTarget(context, targetKey("account", input.email), errors.RATE_LIMITED)
    const result = await context.auth.signIn(input.email, input.password)
    if (!result.ok || !isAuthorizedAdminEmail(result.user.email, context.config.adminEmail)) {
      if (result.ok) {
        await context.auth.signOut()
      }
      throw errors.UNAUTHORIZED()
    }
    return { ok: true as const, email: result.user.email }
  }),
  requestPasswordReset: os.auth.requestPasswordReset
    .use(rateLimited("password-reset"))
    .handler(async ({ input, context, errors }) => {
      // Compté avant de regarder le compte : la limite ne révèle pas qui existe.
      const limit = await context.rateLimiters["password-reset"].limit(
        targetKey("account", input.email),
      )
      if (!limit.success) {
        throw errors.RATE_LIMITED({ data: { retryAfterSeconds: limit.retryAfterSeconds } })
      }
      if (isAuthorizedAdminEmail(input.email, context.config.adminEmail)) {
        const redirectTo = `${context.config.siteUrl}${RESET_PASSWORD_PATH}`
        context.defer(async () => {
          try {
            await context.auth.sendPasswordReset(input.email, redirectTo)
          } catch (error) {
            logError("auth.password-reset", error)
          }
        })
      }
      return { ok: true as const }
    }),
  resetPassword: os.auth.resetPassword
    .use(rateLimited("login"))
    .handler(async ({ input, context, errors }) => {
      const { password, ...tokens } = input
      const user = await context.auth.getRecoveryUser(tokens.accessToken)
      // Seul le compte administrateur se réinitialise ici.
      if (!user || !isAuthorizedAdminEmail(user.email, context.config.adminEmail)) {
        throw errors.UNAUTHORIZED()
      }
      const result = await context.auth.updatePassword(tokens, password)
      if (!result.ok) {
        if (result.reason === "invalid_link") throw errors.UNAUTHORIZED()
        throw errors.CONFLICT()
      }
      await context.auth.signOut()
      if (context.db) {
        await recordAuditLog(context.db, {
          action: "auth.password_reset",
          entityType: "admin_account",
          entityId: user.id,
          actorEmail: user.email,
          nowMs: context.now(),
        })
      }
      return { ok: true as const }
    }),
  logout: os.auth.logout.use(rateLimited("default")).handler(async ({ context }) => {
    await context.auth.signOut()
    return { ok: true as const }
  }),
}

const colors = {
  listPublic: os.colors.listPublic
    .use(rateLimited("default"))
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return listPublicColors(context.db, input.locale)
    }),

  adminList: os.colors.adminList.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return listAdminColors(context.db)
  }),

  adminCreate: os.colors.adminCreate
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return createColor(context.db, input, context.admin.email, context.now())
    }),

  adminUpdateLabel: os.colors.adminUpdateLabel
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const updated = await updateColorLabel(context.db, input, context.admin.email, context.now())
      if (!updated) throw errors.NOT_FOUND()
      return updated
    }),

  adminSetLabelStatus: os.colors.adminSetLabelStatus
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const updated = await setColorLabelStatus(
        context.db,
        input,
        context.admin.email,
        context.now(),
      )
      if (!updated) throw errors.NOT_FOUND()
      return updated
    }),
}

const sav = {
  create: os.sav.create
    .use(rateLimited("submission"))
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return createSavRequest(context.db, input, context.now())
    }),

  lookup: os.sav.lookup.use(rateLimited("default")).handler(async ({ input, context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    await limitTarget(context, targetKey("sav", input.savNumber), errors.RATE_LIMITED)
    const thread = await lookupSavRequest(context.db, input.savNumber, input.trackingCode)
    if (!thread) throw errors.UNAUTHORIZED()
    return thread
  }),

  reply: os.sav.reply
    .use(rateLimited("submission"))
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      await limitTarget(context, targetKey("sav", input.savNumber), errors.RATE_LIMITED)
      const thread = await replyToSavAsClient(context.db, input, context.now())
      if (!thread) throw errors.UNAUTHORIZED()
      return thread
    }),

  adminList: os.sav.adminList.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return listSavRequestsAdmin(context.db)
  }),

  adminReply: os.sav.adminReply
    .use(requireAdmin)
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const thread = await replyToSavAsAdmin(context.db, input, context.admin.email, context.now())
      if (!thread) throw errors.NOT_FOUND()
      return thread
    }),

  adminTransition: os.sav.adminTransition
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const result = await transitionSavStatusAdmin(
        context.db,
        input,
        context.admin.email,
        context.now(),
      )
      if (!result.ok) {
        if (result.reason === "not_found") throw errors.NOT_FOUND()
        throw errors.CONFLICT()
      }
      return result.thread
    }),
}

const catalog = {
  listPublic: os.catalog.listPublic
    .use(rateLimited("default"))
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return listPublicProducts(context.db, input)
    }),

  listDetails: os.catalog.listDetails
    .use(rateLimited("default"))
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return listPublicProductDetails(context.db, input.locale)
    }),

  getBySlug: os.catalog.getBySlug
    .use(rateLimited("default"))
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const product = await getPublicProductBySlug(context.db, input.slug, input.locale)
      if (!product) throw errors.NOT_FOUND()
      return product
    }),

  adminList: os.catalog.adminList.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return listAdminProducts(context.db)
  }),

  adminCreate: os.catalog.adminCreate
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return createProduct(context.db, input, context.admin.email, context.now())
    }),

  adminUpdate: os.catalog.adminUpdate
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const updated = await updateProduct(context.db, input, context.admin.email, context.now())
      if (!updated) throw errors.NOT_FOUND()
      return updated
    }),

  adminSetPublished: os.catalog.adminSetPublished
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const updated = await setProductPublished(
        context.db,
        input,
        context.admin.email,
        context.now(),
      )
      if (!updated) throw errors.NOT_FOUND()
      return updated
    }),
}

const orders = {
  create: os.orders.create
    .use(rateLimited("submission"))
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const result = await createOrder(context.db, input, context.now())
      if (!result.ok) {
        if (result.reason === "not_found") throw errors.NOT_FOUND()
        throw errors.CONFLICT()
      }
      return {
        id: result.id,
        orderNumber: result.orderNumber,
        trackingCode: result.trackingCode,
        status: result.status,
        totalFcfa: result.totalFcfa,
        createdAt: result.createdAt,
        lines: result.lines,
      }
    }),

  lookup: os.orders.lookup
    .use(rateLimited("default"))
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      await limitTarget(context, targetKey("order", input.orderNumber), errors.RATE_LIMITED)
      const order = await lookupOrderByCode(context.db, input.orderNumber, input.trackingCode)
      if (!order) throw errors.UNAUTHORIZED()
      // Jeton vérifié ci-dessus : les coordonnées ne sortent que pour une commande à payer.
      if (!awaitsPayment(order)) return { ...order, paymentMethods: [], paymentUnavailable: false }
      try {
        const paymentMethods = await loadPaymentMethods(
          context.db,
          context.config.settingsEncryptionKey,
        )
        return { ...order, paymentMethods, paymentUnavailable: false }
      } catch (error) {
        if (!(error instanceof UnreadablePaymentError)) throw error
        logError("payments.unreadable", error)
        return { ...order, paymentMethods: [], paymentUnavailable: true }
      }
    }),

  requestProofUpload: os.orders.requestProofUpload
    .use(rateLimited("submission"))
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      await limitTarget(context, targetKey("order", input.orderNumber), errors.RATE_LIMITED)
      const result = await requestProofUpload(
        context.db,
        context.proofStorage,
        input.orderNumber,
        input.trackingCode,
      )
      if (!result.ok) {
        if (result.reason === "unauthorized") throw errors.UNAUTHORIZED()
        throw errors.CONFLICT()
      }
      return result.upload
    }),

  confirmProofUpload: os.orders.confirmProofUpload
    .use(rateLimited("submission"))
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      await limitTarget(context, targetKey("order", input.orderNumber), errors.RATE_LIMITED)
      const result = await confirmProofUpload(
        context.db,
        context.proofStorage,
        input,
        context.now(),
      )
      if (!result.ok) {
        if (result.reason === "unauthorized") throw errors.UNAUTHORIZED()
        if (result.reason === "not_found") throw errors.NOT_FOUND()
        throw errors.CONFLICT()
      }
      return result.proof
    }),

  adminList: os.orders.adminList.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return listOrdersAdmin(context.db)
  }),

  adminReviewProof: os.orders.adminReviewProof
    .use(requireAdmin)
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const result = await reviewProofAdmin(context.db, input, context.admin.email, context.now())
      if (!result.ok) {
        if (result.reason === "not_found") throw errors.NOT_FOUND()
        throw errors.CONFLICT()
      }
      return result.proof
    }),

  adminProofUrl: os.orders.adminProofUrl
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const url = await createProofDownloadUrl(context.db, context.proofStorage, input.proofId)
      if (!url) throw errors.NOT_FOUND()
      return { url }
    }),

  adminTransition: os.orders.adminTransition
    .use(requireAdmin)
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const result = await transitionOrderStatusAdmin(
        context.db,
        input,
        context.admin.email,
        context.now(),
      )
      if (!result.ok) {
        if (result.reason === "not_found") throw errors.NOT_FOUND()
        throw errors.CONFLICT()
      }
      return result.order
    }),

  adminRegenerateTrackingCode: os.orders.adminRegenerateTrackingCode
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const result = await regenerateOrderTrackingCodeAdmin(
        context.db,
        input.id,
        context.admin.email,
        context.now(),
      )
      if (!result) throw errors.NOT_FOUND()
      return result
    }),
}

const jobs = {
  adminList: os.jobs.adminList.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return listJobsAdmin(context.db)
  }),

  adminRunNow: os.jobs.adminRunNow.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return runDueJobs(context.db, { nowMs: context.now(), deps: jobDepsFrom(context) })
  }),

  adminRetry: os.jobs.adminRetry.use(requireAdmin).handler(async ({ input, context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    const retried = await retryAbandonedJob(
      context.db,
      input.id,
      context.admin.email,
      context.now(),
    )
    if (!retried) throw errors.NOT_FOUND()
    return retried
  }),
}

const dashboard = {
  adminSummary: os.dashboard.adminSummary.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    const summary = await getDashboardSummary(
      context.db,
      context.config.settingsEncryptionKey ?? "",
    )
    return { ...summary, emailMode: context.config.emailMode }
  }),
}

const settings = {
  adminPaymentList: os.settings.adminPaymentList
    .use(requireAdmin)
    .handler(async ({ context, errors }) => {
      const key = context.config.settingsEncryptionKey
      if (!context.db || !key) throw errors.INTERNAL()
      return listPaymentSettingsAdmin(context.db, key)
    }),

  adminPaymentSet: os.settings.adminPaymentSet
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      const key = context.config.settingsEncryptionKey
      if (!context.db || !key) throw errors.INTERNAL()
      await setPaymentSetting(context.db, key, input, context.admin.email, context.now())
      return listPaymentSettingsAdmin(context.db, key)
    }),

  adminGet: os.settings.adminGet.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return getBusinessSettings(context.db)
  }),

  adminUpdate: os.settings.adminUpdate
    .use(requireAdmin)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const result = await updateBusinessSetting(
        context.db,
        input.key,
        input.value,
        context.admin.email,
        context.now(),
      )
      if (!result.ok) throw errors.CONFLICT()
      return result.settings
    }),
}

const emails = {
  adminMode: os.emails.adminMode.use(requireAdmin).handler(async ({ context }) => ({
    mode: context.config.emailMode,
  })),

  adminRetry: os.emails.adminRetry
    .use(requireAdmin)
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      const result = await requeueEmail(context.db, input.id, context.admin.email, context.now())
      if (result === "not_found") throw errors.NOT_FOUND()
      if (result === "already_sent") throw errors.CONFLICT()
      return { queued: true as const }
    }),

  adminList: os.emails.adminList.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return listEmailDeliveriesAdmin(context.db)
  }),
}

const social = {
  adminList: os.social.adminList.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return listSocialPosts(context.db)
  }),
  adminSchedule: os.social.adminSchedule
    .use(requireAdmin)
    .use(runsJobs)
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return scheduleSocialPost(context.db, input, context.admin.email, context.now())
    }),
}

const survey = {
  submit: os.survey.submit
    .use(rateLimited("submission"))
    .handler(async ({ input, context, errors }) => {
      if (!context.db) throw errors.INTERNAL()
      return submitSurveyResponse(context.db, input, context.now())
    }),

  adminSummary: os.survey.adminSummary.use(requireAdmin).handler(async ({ context, errors }) => {
    if (!context.db) throw errors.INTERNAL()
    return getSurveySummaryAdmin(context.db)
  }),
}

export const router = os.router({
  health,
  auth,
  colors,
  sav,
  catalog,
  orders,
  jobs,
  settings,
  emails,
  survey,
  social,
  dashboard,
})
