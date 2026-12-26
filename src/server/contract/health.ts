import { z } from "zod"

import { base } from "./base"

export const healthContract = {
  check: base.route({ method: "GET", path: "/health", summary: "État du service" }).output(
    z.object({
      status: z.enum(["ok", "degraded"]),
      database: z.enum(["ok", "unconfigured", "error"]),
      time: z.string(),
    }),
  ),
}
