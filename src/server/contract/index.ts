import { authContract } from "./auth"
import { catalogContract } from "./catalog"
import { colorsContract } from "./colors"
import { dashboardContract } from "./dashboard"
import { emailsContract } from "./emails"
import { healthContract } from "./health"
import { jobsContract } from "./jobs"
import { ordersContract } from "./orders"
import { savContract } from "./sav"
import { settingsContract } from "./settings"
import { socialContract } from "./social"
import { surveyContract } from "./survey"

export const contract = {
  health: healthContract,
  auth: authContract,
  colors: colorsContract,
  sav: savContract,
  catalog: catalogContract,
  orders: ordersContract,
  jobs: jobsContract,
  settings: settingsContract,
  emails: emailsContract,
  survey: surveyContract,
  social: socialContract,
  dashboard: dashboardContract,
}

export type Contract = typeof contract
