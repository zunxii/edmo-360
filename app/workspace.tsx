import { io } from "next/cache";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { plannerAccess } from "@/lib/access";
import { Dashboard, Editor } from "./planner";
import { notFound } from "next/navigation";
import { signOut } from "./login/actions";
import { LogOut } from "lucide-react";
import Link from "next/link";

async function Workspace({ id }: { id?: string }) {
  await io();
  const access = await plannerAccess();
  if (access.status === 401) redirect("/login");
  if (access.status === 403) redirect("/unauthorized");
  if (access.status === 503)
    redirect(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
        ? "/login?error=service"
        : "/login?error=config",
    );
  const query = access.db
    .from("campaigns")
    .select(
      "id,version,title,program,event_type,event_at,audience,budget_cents,goal,status,recommendations(channel,selected,budget_cents)",
    )
    .order("created_at", { ascending: false });
  const { data, error } =
    id === "new"
      ? { data: [], error: null }
      : await (id ? query.eq("id", id) : query);
  if (id && id !== "new" && !error && !data?.length) notFound();
  const current = data?.[0];
  let assets: unknown[] = [];
  let auditLogs: unknown[] = [];
  let launch: unknown = null;
  if (id && id !== "new" && current) {
    const [assetsRes, auditRes, launchRes] = await Promise.all([
      access.db
        .from("assets")
        .select(
          "id,campaign_id,kind,channel,content,revision,approved_by,approved_at",
        )
        .eq("campaign_id", id)
        .order("kind", { ascending: true })
        .order("channel", { ascending: true }),
      access.db
        .from("audit_logs")
        .select("id,campaign_id,user_id,action,entity_id,metadata,created_at")
        .eq("campaign_id", id)
        .order("created_at", { ascending: false }),
      access.db
        .from("launches")
        .select("campaign_id,launched_by,launched_at,snapshot")
        .eq("campaign_id", id)
        .maybeSingle(),
    ]);
    assets = assetsRes.data ?? [];
    auditLogs = auditRes.data ?? [];
    launch = launchRes.data ?? null;
  }
  return (
    <div className="workspace">
      <nav>
        <Link href="/" className="wordmark">
          EDMO <strong>360</strong>
        </Link>
        <span className="role">Marketing</span>
        <form action={signOut}>
          <button className="quiet">
            <LogOut size={16} />
            Sign out
          </button>
        </form>
      </nav>
      {error ? (
        <p role="alert">Could not load campaigns. Refresh to try again.</p>
      ) : id ? (
        <Editor
          key={id}
          campaign={current}
          assets={assets as never}
          auditLogs={auditLogs as never}
          launch={launch as never}
          currentUserId={access.user.id}
        />
      ) : (
        <Dashboard campaigns={data ?? []} />
      )}
    </div>
  );
}
export function PlannerPage({ id }: { id?: string }) {
  return (
    <Suspense fallback={<p className="p-10">Loading planner…</p>}>
      <Workspace id={id} />
    </Suspense>
  );
}
