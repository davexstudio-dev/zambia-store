import { authContract } from "./auth"
import { healthContract } from "./health"

export const contract = {
  health: healthContract,
  auth: authContract,
}

export type Contract = typeof contract
