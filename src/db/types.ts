import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import type * as schema from "./schema"

/** Driver-independent database handle (postgres-js in production, PGlite in tests, or a transaction). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>
