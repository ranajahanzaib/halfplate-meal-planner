import { auth } from "@/server/auth";
import { toNextJsHandler } from "better-auth/next-js";
async function handle(request: Request) {
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET)
    return Response.json(
      { error: "Account services are not configured" },
      { status: 503 },
    );
  const handlers = toNextJsHandler(auth());
  return request.method === "GET"
    ? handlers.GET(request)
    : handlers.POST(request);
}
export { handle as GET, handle as POST };
