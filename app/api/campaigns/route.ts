import { plannerAccess } from "../../../lib/access";

export async function GET() {
  const access = await plannerAccess();
  if (access.status !== 200)
    return Response.json(
      {
        error: {
          401: "Sign in required",
          403: "Marketing access required",
          503: "Service unavailable",
        }[access.status],
      },
      { status: access.status },
    );
  const { data, error } = await access.db
    .from("campaigns")
    .select("id,title,status,event_at")
    .order("created_at", { ascending: false });
  if (error)
    return Response.json({ error: "Cannot load campaigns" }, { status: 503 });
  return Response.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
