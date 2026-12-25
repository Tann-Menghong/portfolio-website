import "server-only";
import { getOwner, Problem } from "./auth";

/**
 * Wraps an admin-only route handler. Server actions check where a request came
 * from by themselves; plain routes don't, so that happens here.
 */
export function ownerRoute(handle: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    if (!sameOrigin(request)) return Response.json({ error: "Not allowed from another site." }, { status: 403 });
    if (!(await getOwner())) {
      return Response.json({ error: "You’ve been signed out. Sign in again in another tab, then come back and retry." }, { status: 401 });
    }
    try {
      return await handle(request);
    } catch (error) {
      if (error instanceof Problem) return Response.json({ error: error.message }, { status: 400 });
      console.error(error);
      return Response.json({ error: "Something went wrong on the server. Please try again." }, { status: 500 });
    }
  };
}

function sameOrigin(request: Request): boolean {
  const from = request.headers.get("sec-fetch-site");
  if (from) return from === "same-origin" || from === "none";
  const origin = request.headers.get("origin");
  if (!origin) return request.method === "GET";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return URL.canParse(origin) && new URL(origin).host === host;
}
