import { authContract } from "./auth"
import { catalogContract } from "./catalog"
import { colorsContract } from "./colors"
import { emailsContract } from "./emails"
import { healthContract } from "./health"
import { jobsContract } from "./jobs"
import { ordersContract } from "./orders"
import { savContract } from "./sav"
import { settingsContract } from "./settings"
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
}

export type Contract = typeof contract
