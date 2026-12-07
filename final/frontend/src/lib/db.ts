/**
 * Server-Side SQL Server Database Gateway
 * ---------------------------------------------------------------------------
 * Routes every Next.js API handler (`src/app/api/...`) directly to SQL Server
 * via `mssqlDb`, executing the Milestone 2 stored procedures, functions, views,
 * and helper views without re-implementing any business logic in app code.
 */

import { mssqlDb } from "./mssqlDb";

export function getDbMode(): "mssql" {
  return "mssql";
}

export function getDb() {
  return mssqlDb;
}
