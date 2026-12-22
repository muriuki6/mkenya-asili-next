/**
 * Reading the cookies makes a route dynamic by throwing a signal Next.js expects to
 * see. A `catch` that swallows every error also swallows that signal, which prints a
 * long error for each page at build time. Call this first in such a `catch` to let that
 * one signal through while real failures are still handled.
 */
export function rethrowIfDynamic(error: unknown): void {
  if ((error as { digest?: string } | null)?.digest === "DYNAMIC_SERVER_USAGE") throw error;
}
