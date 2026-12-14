import type { Instrumentation } from "next";

/**
 * Logs every server-side error (rendering, route handlers, server actions,
 * proxy) as one JSON line. Vercel keeps these in its logs; add a log drain or
 * an error-monitoring service later without touching app code.
 * Only the path (no query string) and safe context are recorded.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const error = err instanceof Error ? err : null;
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  console.error(
    JSON.stringify({
      level: "error",
      event: "server.request_error",
      time: new Date().toISOString(),
      digest,
      name: error?.name,
      message: error?.message?.slice(0, 500),
      path: request.path.split("?")[0],
      method: request.method,
      routePath: context.routePath,
      routeType: context.routeType,
    }),
  );
};
