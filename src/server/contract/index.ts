import { healthContract } from "./health"

export const contract = {
  health: healthContract,
}

export type Contract = typeof contract
