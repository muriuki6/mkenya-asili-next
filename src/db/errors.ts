/**
 * Database failures that mean the deployment itself is misconfigured, rather
 * than a query that happened to fail.
 *
 * Kept in its own module (no `server-only` import) so both the database client
 * and the server components that catch around live data can use it: a
 * transient query failure may be degraded gracefully, a missing production
 * connection must surface loudly instead of quietly rendering a hollow page.
 */
export class DatabaseNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseNotConfiguredError";
  }
}

/**
 * True for errors that must never be swallowed by a `catch` around live data:
 *
 * - `DatabaseNotConfiguredError`: the environment is missing its database
 *   configuration. Hiding it would ship a site that silently has no catalogue,
 *   no sessions and no cart.
 * - Next.js' dynamic-rendering bail-out (`DynamicServerError`): rethrowing it
 *   is how a route tells the framework it must be server-rendered on demand.
 */
export function isFatalDatabaseError(error: unknown): boolean {
  if (error instanceof DatabaseNotConfiguredError) return true;
  if (error instanceof Error) {
    if (error.name === "DynamicServerError") return true;
    if ((error as { digest?: string }).digest === "DYNAMIC_SERVER_USAGE") return true;
  }
  return false;
}
