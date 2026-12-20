import { ApiError } from "@/server/services/household";
import { handleWorkspace } from "@/server/services/workspace-api";
type Context = { params: Promise<{ resource: string[] }> };
async function handle(request: Request, context: Context) {
  try {
    return await handleWorkspace(request, (await context.params).resource);
  } catch (error) {
    if (error instanceof ApiError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Workspace request failed", error);
    return Response.json({ error: "Request failed" }, { status: 500 });
  }
}
export { handle as GET, handle as PATCH, handle as POST };
