import Link from "next/link";
import {
  ArrowRight,
  Plus,
  Check,
  Layers,
  Rocket,
  CheckCircle2,
  Celebrate,
  FileText,
  Picture,
  Edit3,
  channelIcons,
} from "@/app/icons";
import { STATUS_LABELS, displayDate, type Campaign } from "@/lib/planning";
import { EmptyOnboardingIllustration, EventThumbnail } from "./shell";
import type { AuditEntry } from "@/lib/assets";

function shortAuditLabel(entry: AuditEntry) {
  switch (entry.action) {
    case "plan.create":
      return "Created event brief";
    case "plan.save":
      return "Updated channel budgets";
    case "plan.edit":
      return "Edited event brief";
    case "plan.approve":
      return "Approved channel strategy";
    case "plan.reopen":
      return "Reopened strategy";
    case "assets.generate":
      return "Generated campaign drafts";
    case "asset.edit":
      return "Edited campaign asset";
    case "asset.regenerate":
      return "Regenerated asset variant";
    case "asset.approve":
      return "Approved campaign asset";
    case "campaign.launch":
      return "Launched campaign";
    default:
      return entry.action;
  }
}

export function Dashboard({
  campaigns,
  recentAuditLogs = [],
  assetStatuses = [],
}: {
  campaigns: Campaign[];
  recentAuditLogs?: AuditEntry[];
  assetStatuses?: Array<{ campaign_id: string; approved_at: string | null }>;
}) {
  const awaitingApprovalCount = campaigns.filter((c) =>
    ["recommendations_ready", "in_review"].includes(c.status),
  ).length;
  const readyToLaunchCount = campaigns.filter(
    (c) => c.status === "ready_to_launch",
  ).length;
  const launchedCount = campaigns.filter((c) => c.status === "launched").length;

  const unapprovedAssetsCount = assetStatuses.filter(
    (a) => !a.approved_at,
  ).length;
  const briefsInProgressCount = campaigns.filter((c) =>
    ["draft", "recommendations_ready"].includes(c.status),
  ).length;

  const visibleCampaigns = campaigns.slice(0, 5);
  const firstInReview = campaigns.find(
    (c) =>
      c.status === "in_review" &&
      assetStatuses.some((a) => a.campaign_id === c.id && !a.approved_at),
  );
  const firstReady = campaigns.find((c) => c.status === "ready_to_launch");
  const firstDraft = campaigns.find((c) =>
    ["draft", "recommendations_ready"].includes(c.status),
  );

  return (
    <>
      <div className="breadcrumb">
        <span>Workspace</span>/<span className="text-foreground">Overview</span>
      </div>

      <div className="page-header">
        <div>
          <h1>Welcome back, Jordan.</h1>
          <p>Here&apos;s what&apos;s happening with your campaigns.</p>
        </div>
        <Link className="primary" href="/campaigns/new">
          <Plus size={16} />
          New campaign
        </Link>
      </div>

      <section className="metrics-bar" aria-label="Campaign summary">
        <div className="metric-cell">
          <span className="metric-label">
            <Layers size={13} aria-hidden="true" />
            Total campaigns
          </span>
          <b className="metric-value">
            {String(campaigns.length).padStart(2, "0")}
          </b>
        </div>
        <div className="metric-cell">
          <span className="metric-label">
            <CheckCircle2 size={13} aria-hidden="true" />
            Awaiting approval
          </span>
          <b className="metric-value">
            {String(awaitingApprovalCount).padStart(2, "0")}
          </b>
        </div>
        <div className="metric-cell">
          <span className="metric-label">
            <Rocket size={13} aria-hidden="true" />
            Ready to launch
          </span>
          <b className="metric-value">
            {String(readyToLaunchCount).padStart(2, "0")}
          </b>
        </div>
        <div className="metric-cell">
          <span className="metric-label">
            <Celebrate size={13} aria-hidden="true" />
            Launched
          </span>
          <b className="metric-value">
            {String(launchedCount).padStart(2, "0")}
          </b>
        </div>
      </section>

      {campaigns.length > 0 ? (
        <div className="overview-grid">
          <section id="campaigns" className="panel">
            <div className="panel-head">
              <h2>Recent campaigns</h2>
              <Link
                className="panel-link inline-flex items-center gap-2"
                href="/campaigns"
              >
                View all <ArrowRight size={16} />
              </Link>
            </div>
            <div>
              {visibleCampaigns.map((c, index) => {
                const selectedChannels = c.recommendations.filter(
                  (r) => r.selected,
                );
                const cAssets = assetStatuses.filter(
                  (a) => a.campaign_id === c.id,
                );
                const approvedAssets = cAssets.filter(
                  (a) => a.approved_at,
                ).length;
                const progressPct =
                  c.status === "launched" || c.status === "ready_to_launch"
                    ? 100
                    : cAssets.length > 0
                      ? Math.round((approvedAssets / cAssets.length) * 100)
                      : 0;

                return (
                  <Link
                    key={c.id}
                    href={"/campaigns/" + c.id}
                    className="campaign-row"
                  >
                    <EventThumbnail index={index} eventType={c.event_type} />
                    <div className="min-w-0">
                      <p className="campaign-title">{c.title}</p>
                      <p className="campaign-sub">
                        {c.event_type} ·{" "}
                        {displayDate(c.event_at)
                          .split(", ")
                          .slice(0, 2)
                          .join(", ")}
                      </p>
                    </div>
                    <div className="campaign-status-col">
                      <span className="status-badge">
                        <span className={`status-dot ${c.status}`} />
                        {STATUS_LABELS[c.status] ?? c.status}
                      </span>
                      <div className="progress-row">
                        <div className="mini-progress" aria-hidden="true">
                          <span style={{ width: `${progressPct}%` }} />
                        </div>
                        <small>{progressPct}%</small>
                      </div>
                    </div>
                    <div className="row-channels">
                      <div>
                        <div className="channel-stack" aria-label="Channels">
                          {selectedChannels.slice(0, 3).map((rec) => {
                            const Icon = channelIcons[rec.channel];
                            return (
                              <span
                                key={rec.channel}
                                className="channel-chip"
                                title={rec.channel}
                              >
                                <Icon size={12} />
                              </span>
                            );
                          })}
                          {selectedChannels.length > 3 && (
                            <span className="channel-more">
                              +{selectedChannels.length - 3}
                            </span>
                          )}
                        </div>
                        <small>{selectedChannels.length} channels</small>
                      </div>
                      <ArrowRight
                        size={15}
                        className="text-muted"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <div className="rail-stack">
            <section className="attention-card">
              <div className="attention-top">
                <div>
                  <h2>Needs your attention</h2>
                  <p>Review these items to keep campaigns moving.</p>
                </div>
              </div>
              <div className="attention-list">
                <Link
                  href={
                    firstInReview
                      ? "/campaigns/" + firstInReview.id
                      : "/campaigns"
                  }
                  className="attention-item"
                >
                  <span>
                    <Picture />
                    {unapprovedAssetsCount} assets awaiting approval
                  </span>
                  <ArrowRight size={13} className="text-muted" />
                </Link>
                <Link
                  href={
                    firstReady ? "/campaigns/" + firstReady.id : "/campaigns"
                  }
                  className="attention-item"
                >
                  <span>
                    <Rocket />
                    {readyToLaunchCount}{" "}
                    {readyToLaunchCount === 1 ? "campaign" : "campaigns"} ready
                    to launch
                  </span>
                  <ArrowRight size={13} className="text-muted" />
                </Link>
                <Link
                  href={
                    firstDraft
                      ? "/campaigns/" + firstDraft.id
                      : "/campaigns/new"
                  }
                  className="attention-item"
                >
                  <span>
                    <FileText />
                    {briefsInProgressCount}{" "}
                    {briefsInProgressCount === 1 ? "brief" : "briefs"} in
                    progress
                  </span>
                  <ArrowRight size={13} className="text-muted" />
                </Link>
              </div>
            </section>

            <section id="activity" className="panel">
              <div className="panel-head">
                <h2>Recent activity</h2>
              </div>
              {recentAuditLogs.length === 0 ? (
                <p className="border-t border-border px-5 py-4 text-xs">
                  No recent activity yet.
                </p>
              ) : (
                <div className="timeline-list">
                  {recentAuditLogs.map((entry) => (
                    <div key={entry.id} className="timeline-item">
                      <span className="timeline-icon" aria-hidden="true">
                        {entry.action.includes("approve") ? (
                          <Check />
                        ) : entry.action.includes("launch") ? (
                          <Rocket />
                        ) : entry.action.includes("edit") ? (
                          <Edit3 />
                        ) : (
                          <FileText />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="timeline-text">
                          {shortAuditLabel(entry)}
                        </p>
                        <p className="text-xs">
                          {
                            campaigns.find((c) => c.id === entry.campaign_id)
                              ?.title
                          }
                        </p>
                      </div>
                      <p className="timeline-time">
                        {displayDate(entry.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <section className="empty-editorial">
          <EmptyOnboardingIllustration />
          <h2>Your first campaign starts here.</h2>
          <p>
            Turn an event brief into a complete, ready-to-review marketing
            campaign for Connected University.
          </p>
          <div className="empty-actions">
            <Link className="primary" href="/campaigns/new">
              <Plus size={16} />
              Create your first campaign
            </Link>
            <Link
              className="quiet quiet-outline rounded-lg px-4 py-2.5 text-sm font-medium"
              href="/campaigns/new?sample=1"
            >
              Try a sample brief
            </Link>
          </div>
          <div className="steps-strip">
            <div className="step-item">
              <span className="step-num">01</span>
              <span className="step-title">Describe your event</span>
              <span className="step-desc">
                Set your program, target audience, goal, and paid budget.
              </span>
            </div>
            <div className="step-item">
              <span className="step-num">02</span>
              <span className="step-title">Review your strategy</span>
              <span className="step-desc">
                Compare six channels and adjust allocations before drafting.
              </span>
            </div>
            <div className="step-item">
              <span className="step-num">03</span>
              <span className="step-title">Approve and launch</span>
              <span className="step-desc">
                Verify compliance on every asset and confirm simulated launch.
              </span>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
