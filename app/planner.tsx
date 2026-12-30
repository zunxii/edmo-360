"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
  Info,
  channelIcons,
} from "@/app/icons";
import {
  briefSchema,
  displayDate,
  eastern,
  events,
  money,
  recommend,
  summarize,
  type Campaign,
  type Brief,
} from "@/lib/planning";
import { savePlan } from "./planning-actions";
import { ActivityHistory, AssetsAndLaunchPanel } from "./assets-panel";
import { EmptyOnboardingIllustration, EventThumbnail } from "./shell";
import type { AuditEntry, CampaignAsset, LaunchSnapshot } from "@/lib/assets";

const statuses: Record<string, string> = {
  draft: "Draft",
  recommendations_ready: "Plan ready",
  in_review: "In review",
  ready_to_launch: "Ready to launch",
  launched: "Launched",
};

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
          <h1>Good morning, Jordan.</h1>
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
                        {statuses[c.status] ?? c.status}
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
              href="/campaigns/new"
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

function sample(): Brief {
  return {
    title: "Discover the Online MBA",
    program: "Online MBA",
    event_type: "Webinar",
    event_at:
      eastern(new Date(Date.now() + 30 * 86400000).toISOString()).slice(0, 10) +
      "T17:00",
    goal: 200,
    budget_cents: 400000,
    audience: "Working professionals",
  };
}

function WorkflowStepper({
  step,
  launched = false,
}: {
  step: 1 | 2 | 3 | 4;
  launched?: boolean;
}) {
  const items = [
    { num: 1, label: "Event brief" },
    { num: 2, label: "Channel strategy" },
    { num: 3, label: "Review assets" },
    { num: 4, label: "Launch" },
  ] as const;
  return (
    <div
      className="workflow-stepper"
      data-step={step}
      aria-label="Campaign workflow progress"
    >
      {items.map((item, idx) => {
        const done = launched || item.num < step;
        const active = !launched && item.num === step;
        return (
          <div
            key={item.num}
            aria-current={active ? "step" : undefined}
            className="flex items-center gap-2"
          >
            {idx > 0 && <span className="stepper-sep" aria-hidden="true" />}
            <span
              className={
                done
                  ? "stepper-item done"
                  : active
                    ? "stepper-item active"
                    : "stepper-item"
              }
            >
              <span className="stepper-num" aria-hidden>
                {done ? <Check size={16} /> : `0${item.num}`}
              </span>
              <span>{item.label}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

const eventArt = {
  Webinar: "webinar",
  "Open house": "house",
  "Information session": "session",
  "Campus tour": "tour",
};
function BriefForm({
  campaign,
  submit,
  cancel,
}: {
  campaign?: Campaign;
  submit: (brief: Brief, saveDraft: boolean) => void;
  cancel: () => void;
}) {
  const {
    control,
    register,
    reset,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<Brief>({
    resolver: zodResolver(briefSchema),
    defaultValues: campaign
      ? { ...campaign, event_at: eastern(campaign.event_at) }
      : { event_type: "Webinar" },
  });
  const selectedType = useWatch({ control, name: "event_type" });
  const message = (field: keyof Brief) =>
    errors[field] && <small role="alert">{errors[field]?.message}</small>;
  return (
    <form
      id="campaign-brief"
      onSubmit={handleSubmit((brief, e) =>
        submit(
          brief,
          (e?.nativeEvent as SubmitEvent)?.submitter?.id === "save-brief",
        ),
      )}
      className="columns brief"
    >
      <div className="fields">
        <div className="listhead wide">
          <div>
            <span className="text-[11px] font-semibold tracking-wider text-accent">
              STEP 01
            </span>
            <h1 className="mt-0.5 text-lg">Let&apos;s plan your event.</h1>
            <p className="text-xs text-muted">
              Tell us about your event and we&apos;ll build a channel strategy.
            </p>
          </div>
          <button
            type="button"
            className="quiet"
            onClick={() => reset(sample())}
          >
            <FileText size={14} />
            Use sample brief
          </button>
        </div>

        <div className="wide grid gap-2">
          <span className="text-sm font-medium text-foreground">
            Event type
          </span>
          <div className="event-tiles">
            {events.map((ev) => {
              const isSelected = selectedType === ev;
              return (
                <button
                  key={ev}
                  aria-pressed={isSelected}
                  type="button"
                  className={isSelected ? "event-tile selected" : "event-tile"}
                  onClick={() =>
                    setValue("event_type", ev, { shouldValidate: true })
                  }
                >
                  <span
                    aria-hidden
                    className="event-art"
                    style={{
                      backgroundImage: "url(/art/" + eventArt[ev] + ".webp)",
                    }}
                  />
                  <span>{ev}</span>
                </button>
              );
            })}
          </div>
        </div>

        <label>
          Program
          <input required placeholder="Online MBA" {...register("program")} />
          {message("program")}
        </label>
        <label className="wide">
          Event title
          <input
            required
            maxLength={160}
            placeholder="Discover the Online MBA"
            {...register("title")}
          />
          {message("title")}
        </label>
        <Controller
          control={control}
          name="event_at"
          render={({ field }) => {
            const [date = "", time = ""] = (field.value ?? "").split("T");
            return (
              <div className="event-date">
                <label>
                  Event date
                  <input
                    ref={field.ref}
                    required
                    type="date"
                    value={date}
                    onBlur={field.onBlur}
                    onChange={(e) =>
                      field.onChange(e.target.value + "T" + time)
                    }
                  />
                </label>
                <label>
                  Time (ET)
                  <input
                    required
                    type="time"
                    value={time}
                    onBlur={field.onBlur}
                    onChange={(e) =>
                      field.onChange(date + "T" + e.target.value)
                    }
                  />
                </label>
                {message("event_at")}
              </div>
            );
          }}
        />
        <label>
          Target audience
          <input
            required
            placeholder="Working professionals"
            {...register("audience")}
          />
          {message("audience")}
        </label>
      </div>
      <aside className="panel">
        <div className="targets-art" aria-hidden />
        <h2>Campaign targets</h2>
        <label>
          Registration goal
          <span className="unit-input">
            <input
              type="number"
              min="1"
              required
              placeholder="200"
              {...register("goal", { valueAsNumber: true })}
            />
            <span>registrations</span>
          </span>
          {message("goal")}
        </label>
        <label>
          Paid advertising budget
          <span className="unit-input">
            <Controller
              name="budget_cents"
              control={control}
              render={({ field }) => (
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="4000"
                  ref={field.ref}
                  value={field.value == null ? "" : field.value / 100}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value === ""
                        ? undefined
                        : Math.round(Number(e.target.value) * 100),
                    )
                  }
                />
              )}
            />
            <span>USD</span>
          </span>
          {message("budget_cents")}
        </label>
        <p className="budget-tip">
          <Info size={15} />
          Budget will be distributed across recommended channels.
        </p>
      </aside>
      <div className="brief-actions">
        {campaign ? (
          <button className="quiet" type="button" onClick={cancel}>
            Cancel
          </button>
        ) : (
          <Link href="/campaigns">Cancel</Link>
        )}
        <button className="primary">
          {campaign ? "Update recommendations" : "Generate strategy"}
          <ArrowRight size={16} />
        </button>
      </div>
    </form>
  );
}

export function Editor({
  campaign: c,
  assets = [],
  auditLogs = [],
  launch = null,
  currentUserId = "",
}: {
  campaign?: Campaign;
  assets?: CampaignAsset[];
  auditLogs?: AuditEntry[];
  launch?: LaunchSnapshot | null;
  currentUserId?: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(!c);
  const [choices, setChoices] = useState(c?.recommendations ?? []);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  function submit(operation: string, brief?: Brief, saveDraft = false) {
    setError("");
    setSaved(false);
    start(async () => {
      try {
        const result = await savePlan({
          operation,
          id: c?.id,
          version: c?.version,
          brief,
          choices,
        });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        if (saveDraft) router.replace("/campaigns");
        else if (!c) router.replace("/campaigns/" + result.id);
        else {
          if (operation === "edit") setChoices([]);
          setEditing(false);
          setSaved(true);
        }
      } catch {
        setError(
          "Connection interrupted. Reload to check whether your changes were saved.",
        );
      }
    });
  }
  const rows = c ? recommend(c, choices) : [];
  const locked = c?.status !== "recommendations_ready";
  const {
    spend,
    estimate,
    error: problem,
    count,
  } = c ? summarize(c, rows) : { spend: 0, estimate: 0, error: "", count: 0 };
  const stepNumber: 1 | 2 | 3 | 4 =
    editing || !c
      ? 1
      : c.status === "recommendations_ready"
        ? 2
        : c.status === "in_review"
          ? 3
          : 4;
  const pctOfTarget = c
    ? Math.round((estimate / Math.max(1, c.goal)) * 100)
    : 0;
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset =
    ringCircumference - (Math.min(100, pctOfTarget) / 100) * ringCircumference;
  const paidRows = rows.filter(
    (r) => r.selected && r.cost_per_registration_cents && r.budget_cents > 0,
  );
  const segColors = ["#ED6944", "#D8B88A", "#4A7856", "#242422"];

  return (
    <>
      <div className="breadcrumb">
        <Link href="/campaigns">Campaigns</Link> /{" "}
        {c && (
          <>
            <span className="truncate">{c.title}</span> /{" "}
          </>
        )}
        <strong>
          {editing
            ? c
              ? "Edit brief"
              : "New campaign"
            : stepNumber === 2
              ? "Strategy"
              : stepNumber === 3
                ? "Review assets"
                : "Launch"}
        </strong>
        {editing && (
          <button
            disabled={pending}
            form="campaign-brief"
            type="submit"
            id="save-brief"
            className="quiet ml-auto"
          >
            Save draft
          </button>
        )}
      </div>
      <WorkflowStepper step={stepNumber} launched={c?.status === "launched"} />
      {!editing && !locked && (
        <div className="heading">
          <div>
            <h1>Your channel strategy</h1>
            <p>
              Six recommended channels for your {c?.program}{" "}
              {c?.event_type.toLowerCase()}.
            </p>
          </div>
          {!editing && !locked && (
            <button
              disabled={pending}
              className="quiet quiet-outline"
              onClick={() => {
                setEditing(true);
                setError("");
              }}
            >
              <Edit3 size={15} />
              Edit brief
            </button>
          )}
        </div>
      )}
      {!locked || editing ? (
        <fieldset disabled={pending} aria-busy={pending}>
          {editing || !c ? (
            <BriefForm
              campaign={c}
              cancel={() => setEditing(false)}
              submit={(brief, draft) =>
                submit(c ? "edit" : "create", brief, draft)
              }
            />
          ) : (
            <div className="columns strategy">
              <div className="panel">
                <div className="listhead sr-only">
                  <h2>
                    {locked ? "Approved channels" : "Channel recommendations"}
                  </h2>
                  <span>{count} selected</span>
                </div>
                {rows.map((r) => {
                  if (locked && !r.selected) return null;
                  const Icon = channelIcons[r.channel];
                  function update(change: Partial<typeof r>) {
                    setChoices(
                      rows.map((item) =>
                        item.channel === r.channel
                          ? { ...item, ...change }
                          : item,
                      ),
                    );
                    setSaved(false);
                    setError("");
                  }
                  return (
                    <div className="channel" key={r.channel}>
                      <div>
                        <label className="channelname">
                          <input
                            type="checkbox"
                            checked={r.selected}
                            disabled={locked}
                            onChange={(e) =>
                              update({ selected: e.target.checked })
                            }
                          />
                          <Icon size={21} />
                          {r.channel}
                        </label>
                        <p>{r.reason}</p>
                        <p>Target: {r.audience}</p>
                      </div>
                      <div className="allocation">
                        {r.cost_per_registration_cents ? (
                          <label>
                            <span className="sr-only">Budget ($)</span>
                            <input
                              key={c.version}
                              aria-label={r.channel + " budget"}
                              type="number"
                              min="0"
                              max="10000000"
                              step="0.01"
                              disabled={!r.selected || locked}
                              defaultValue={r.budget_cents / 100}
                              onChange={(e) =>
                                update({
                                  budget_cents: Math.round(
                                    Number(e.target.value) * 100,
                                  ),
                                })
                              }
                            />
                          </label>
                        ) : (
                          <b>No paid spend</b>
                        )}
                        <p>
                          {r.cost_per_registration_cents
                            ? money(r.cost_per_registration_cents) +
                              " / registration"
                            : "Fixed estimate"}
                        </p>
                      </div>
                      <div className="forecast">
                        <b>{r.selected ? r.estimated_registrations : "—"}</b>
                        <p>Est. registrations</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <aside className="panel">
                <h2>Plan summary</h2>
                <div className="ring-row" aria-live="polite">
                  <svg
                    width="56"
                    height="56"
                    viewBox="0 0 56 56"
                    aria-hidden="true"
                  >
                    <circle
                      cx="28"
                      cy="28"
                      r="22"
                      fill="none"
                      stroke="#E8E7E3"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r="22"
                      fill="none"
                      stroke="#4A7856"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      transform="rotate(-90 28 28)"
                    />
                  </svg>
                  <div>
                    <div className="total">
                      {estimate}
                      <p>
                        Estimated
                        <br /> registrations
                      </p>
                    </div>
                  </div>
                </div>
                <div className="goal-detail">
                  Goal: {c.goal}
                  <span
                    className={estimate >= c.goal ? "status" : "goal-warning"}
                  >
                    {pctOfTarget}% of target
                    {estimate < c.goal ? " · Below goal" : ""}
                  </span>
                </div>
                <div className="grid gap-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-muted">Allocated budget</span>
                    <span className="text-sm font-semibold text-foreground">
                      {money(spend)} / {money(c.budget_cents)}
                    </span>
                  </div>
                  {c.budget_cents > 0 && (
                    <div className="seg-bar" aria-hidden="true">
                      {paidRows.map((r, idx) => (
                        <span
                          key={r.channel}
                          style={{
                            width: `${(r.budget_cents / Math.max(1, c.budget_cents)) * 100}%`,
                            backgroundColor: segColors[idx % segColors.length],
                          }}
                        />
                      ))}
                    </div>
                  )}
                  {paidRows.length > 0 && (
                    <div className="seg-legend">
                      {paidRows.map((r, idx) => (
                        <span key={r.channel}>
                          <i
                            className="seg-dot"
                            style={{
                              backgroundColor:
                                segColors[idx % segColors.length],
                            }}
                          />
                          {r.channel}: {money(r.budget_cents)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-xs">
                  Estimates are based on channel-specific planning rates.
                </p>
                {locked ? (
                  <div className="status">
                    <Check size={16} />
                    Strategy approved
                  </div>
                ) : (
                  <>
                    {problem && <p role="alert">{problem}</p>}
                    <button
                      className="primary"
                      disabled={!!problem}
                      onClick={() => submit("approve")}
                    >
                      Approve strategy
                      <ArrowRight size={16} />
                    </button>
                    <button
                      className="quiet quiet-outline"
                      onClick={() => submit("save")}
                    >
                      Save changes
                    </button>
                    {saved && <p role="status">Changes saved</p>}
                  </>
                )}
              </aside>
            </div>
          )}
        </fieldset>
      ) : null}
      {(pending || error) && (
        <div className="notice" role={error ? "alert" : "status"}>
          {pending && <span className="spinner" />}
          {error || "Saving campaign…"}
        </div>
      )}
      {c &&
        !editing &&
        ["in_review", "ready_to_launch", "launched"].includes(c.status) && (
          <AssetsAndLaunchPanel
            campaign={c}
            assets={assets}
            auditLogs={auditLogs}
            launch={launch}
            currentUserId={currentUserId}
          />
        )}
      {c && !editing && c.status === "recommendations_ready" && (
        <div className="mt-8">
          <ActivityHistory
            auditLogs={auditLogs}
            currentUserId={currentUserId}
          />
        </div>
      )}
    </>
  );
}
