import Loading from "@/app/loading";
import { io } from "next/cache";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { plannerAccess } from "@/lib/access";
import { AppShell } from "../shell";
import { CampaignsView } from "./campaigns-view";

async function CampaignsContent() {
  await io();
  const access = await plannerAccess();
  if (access.status === 401) redirect("/login");
  if (access.status === 403) redirect("/unauthorized");
  if (access.status === 503) redirect("/login?error=service");

  const { data, error } = await access.db
    .from("campaigns")
    .select(
      "id,version,title,program,event_type,event_at,audience,budget_cents,goal,status,recommendations(channel,selected,budget_cents)",
    )
    .order("created_at", { ascending: false });

  return (
    <AppShell activeNav="campaigns">
      {error ? (
        <p role="alert">Could not load campaigns. Refresh to try again.</p>
      ) : (
        <CampaignsView campaigns={data ?? []} />
      )}
    </AppShell>
  );
}

export default function CampaignsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CampaignsContent />
    </Suspense>
  );
}
