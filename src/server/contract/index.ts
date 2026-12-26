import { authContract } from "./auth"
import { colorsContract } from "./colors"
import { healthContract } from "./health"
import { savContract } from "./sav"

export const contract = {
  health: healthContract,
  auth: authContract,
  colors: colorsContract,
  sav: savContract,
}

export type Contract = typeof contract
