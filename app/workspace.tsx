import Loading from "@/app/loading";
import { io } from "next/cache";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { plannerAccess } from "@/lib/access";
import { Dashboard } from "./dashboard";
import { Editor } from "./planner";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "./shell";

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
  if (id === "new")
    return (
      <AppShell activeNav="campaigns">
        <Editor currentUserId={access.user.id} />
      </AppShell>
    );
  if (!id) {
    const [campaigns, history, assets] = await Promise.all([
      query,
      access.db
        .from("audit_logs")
        .select("id,campaign_id,user_id,action,entity_id,metadata,created_at")
        .order("created_at", { ascending: false })
        .limit(4),
      access.db.from("assets").select("campaign_id,approved_at"),
    ]);
    return (
      <AppShell activeNav="overview">
        {campaigns.error || history.error || assets.error ? (
          <p role="alert">Could not load the overview. Refresh to try again.</p>
        ) : (
          <Dashboard
            campaigns={campaigns.data}
            recentAuditLogs={history.data}
            assetStatuses={assets.data}
          />
        )}
      </AppShell>
    );
  }
  const [campaign, assetsRes, auditRes, launchRes] = await Promise.all([
    query.eq("id", id).maybeSingle(),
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
  if (!campaign.error && !campaign.data) notFound();
  const current = campaign.data;
  if (
    !current ||
    campaign.error ||
    assetsRes.error ||
    auditRes.error ||
    launchRes.error ||
    (current.status === "launched" && !launchRes.data)
  ) {
    return (
      <AppShell activeNav="campaigns">
        <p role="alert">
          Campaign details could not be loaded. Refresh to retry.
        </p>
        <Link href="/" className="back mt-3">
          Back to overview
        </Link>
      </AppShell>
    );
  }
  return (
    <AppShell activeNav="campaigns">
      <Editor
        key={id}
        campaign={current}
        assets={assetsRes.data}
        auditLogs={auditRes.data}
        launch={launchRes.data}
        currentUserId={access.user.id}
      />
    </AppShell>
  );
}
export function PlannerPage({ id }: { id?: string }) {
  return (
    <Suspense fallback={<Loading />}>
      <Workspace id={id} />
    </Suspense>
  );
}
