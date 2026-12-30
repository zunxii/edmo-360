import Loading from "@/app/loading";
import { io } from "next/cache";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { plannerAccess } from "@/lib/access";
import type { AuditEntry } from "@/lib/assets";
import { AppShell } from "../shell";
import { ActivityView, type ActivityItem } from "./activity-view";

async function ActivityContent() {
  await io();
  const access = await plannerAccess();
  if (access.status === 401) redirect("/login");
  if (access.status === 403) redirect("/unauthorized");
  if (access.status === 503) redirect("/login?error=service");

  const [logsRes, campaignsRes] = await Promise.all([
    access.db
      .from("audit_logs")
      .select("id,campaign_id,user_id,action,entity_id,metadata,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    access.db.from("campaigns").select("id,title"),
  ]);

  const titles = new Map<string, string>(
    (campaignsRes.data ?? []).map((c) => [c.id, c.title]),
  );

  const items: ActivityItem[] = ((logsRes.data ?? []) as AuditEntry[]).map(
    (entry) => ({
      ...entry,
      campaign_title: titles.get(entry.campaign_id) ?? "Campaign",
    }),
  );

  return (
    <AppShell activeNav="activity">
      {logsRes.error ? (
        <p role="alert">Could not load activity history. Refresh to retry.</p>
      ) : (
        <ActivityView items={items} />
      )}
    </AppShell>
  );
}

export default function ActivityPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ActivityContent />
    </Suspense>
  );
}
