"use client";

import Link from "next/link";
import { useState, useTransition, useRef, useEffect } from "react";
import { EventThumbnail, EmptyOnboardingIllustration } from "./shell";
import {
  Eye,
  Landmark,
  channelIcons,
  Info,
  Layers,
  Users,
  Target,
  Picture,
  ChevronRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  History,
  LayoutTemplate,
  Lock,
  Megaphone,
  Monitor,
  RefreshCw,
  Rocket,
  RotateCcw,
  Smartphone,
  Sparkles,
  X,
} from "@/app/icons";
import {
  CHANNEL_LIMITS,
  validateAssetCompliance,
  type AdContent,
  type AssetContent,
  type AuditEntry,
  type CampaignAsset,
  type LandingPageContent,
  type LaunchSnapshot,
  type RegistrationFormContent,
} from "@/lib/assets";
import {
  channels,
  displayDate,
  money,
  recommend,
  summarize,
  type Campaign,
} from "@/lib/planning";
import {
  approveAsset,
  generateDrafts,
  launchCampaign,
  regenerateAssetDraft,
  reopenPlan,
  saveAssetDraft,
} from "./asset-actions";

function assetLabel(asset: { kind: string; channel: string | null }) {
  if (asset.kind === "ad") return `${asset.channel ?? "Channel"}`;
  if (asset.kind === "landing_page") return "Landing page";
  return "Registration form";
}

function formatAuditAction(entry: AuditEntry) {
  const meta = entry.metadata ?? {};
  const target =
    meta.channel && typeof meta.channel === "string"
      ? `${meta.channel} ad`
      : meta.kind === "landing_page"
        ? "Landing page"
        : meta.kind === "registration_form"
          ? "Registration form"
          : null;

  switch (entry.action) {
    case "plan.create":
      return "Created brief and channel recommendations";
    case "plan.save":
      return "Saved channel budget adjustments";
    case "plan.edit":
      return "Updated event brief and reset recommendations";
    case "plan.approve":
      return "Approved channel strategy";
    case "plan.reopen":
      return "Reopened strategy (cleared drafts and approvals)";
    case "assets.generate":
      return `Generated ${typeof meta.count === "number" ? meta.count : ""} campaign drafts`.trim();
    case "asset.edit":
      return `Edited ${target ?? "asset"} (rev ${String(meta.revision ?? "")})`;
    case "asset.regenerate":
      return `Regenerated ${target ?? "asset"} (rev ${String(meta.revision ?? "")})`;
    case "asset.approve":
      return `Approved ${target ?? "asset"} (rev ${String(meta.revision ?? "")})`;
    case "campaign.launch":
      return "Confirmed simulated campaign launch";
    default:
      return entry.action;
  }
}

function CharCount({ value, max }: { value: string; max: number }) {
  const len = value.trim().length;
  const over = len > max;
  return (
    <span className={over ? "charcount over" : "charcount"}>
      {len} / {max}
    </span>
  );
}

function AssetPreview({
  asset,
  campaign,
  deviceMode,
}: {
  asset: CampaignAsset;
  campaign: Campaign;
  deviceMode: "desktop" | "mobile";
}) {
  if (asset.kind === "ad") {
    const ad = asset.content as AdContent;
    if (asset.channel === "Google Search") {
      return (
        <div className="search-stage">
          <div className="search-result">
            <div className="flex items-center gap-4">
              <Landmark size={48} />
              <div>
                <strong>Connected University</strong>
                <p>
                  www.example.edu/
                  {campaign.program.toLowerCase().replace(/\s+/g, "-")}
                </p>
              </div>
            </div>
            <h3>{ad.headline || "Untitled headline"}</h3>
            <p className="mt-1 text-sm text-muted">
              {ad.description || "No description provided."}
            </p>
            <p className="mt-2 text-xs">{ad.cta}</p>
          </div>
        </div>
      );
    }
    return (
      <div className="preview-box">
        <p className="preview-meta">
          {asset.channel} · Variant {ad.variant + 1}
        </p>
        <h3>{ad.headline || "Untitled headline"}</h3>
        <p>{ad.description || "No description provided."}</p>
        <span className="preview-cta">{ad.cta || "Call to action"}</span>
      </div>
    );
  }
  if (asset.kind === "landing_page") {
    const lp = asset.content as LandingPageContent;
    return (
      <div
        className={
          deviceMode === "mobile"
            ? "browser-frame mx-auto max-w-[360px]"
            : "browser-frame"
        }
      >
        <div className="browser-chrome">
          <div className="browser-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span>
            events.example.edu/
            {campaign.program.toLowerCase().replace(/\s+/g, "-")}
          </span>
          <span />
        </div>
        <div className="landing-brand">
          <Landmark />
          Connected University
        </div>
        <div className="landing-hero">
          <div className="grid gap-4">
            <span className="text-[11px] font-semibold tracking-wider text-accent">
              {campaign.event_type.toUpperCase()}
            </span>
            <h3 className="text-2xl font-semibold tracking-tight text-foreground">
              {lp.hero_headline || "Untitled hero headline"}
            </h3>
            <p className="text-sm text-muted">
              {lp.hero_subheadline || "No subheadline provided."}
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-medium text-foreground">
              <span>{displayDate(campaign.event_at)}</span>
              <span>·</span>
              <span>{campaign.event_type}</span>
            </div>
            <span className="preview-cta w-fit">
              {lp.cta_label || "Register"}
            </span>
          </div>
          <div
            className="landing-photo"
            role="img"
            aria-label="Arched university entrance"
          />
        </div>
        <div className="landing-highlights">
          <p className="mb-2 text-xs font-semibold text-foreground">
            What you&apos;ll learn
          </p>
          <ul className="preview-list">
            {lp.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  }
  const form = asset.content as RegistrationFormContent;
  return (
    <div className="preview-box">
      <p className="preview-meta">
        Connected University · Registration Form (Variant {form.variant + 1})
      </p>
      <h3>{form.form_title || "Untitled form"}</h3>
      <div className="preview-fields">
        {form.fields.map((f) => (
          <div key={f.name} className="preview-field">
            <span>
              {f.label}
              {f.required ? " *" : ""}
            </span>
            <span className="preview-type">{f.type}</span>
          </div>
        ))}
      </div>
      {form.email_consent_visible ? (
        <label className="consent-preview rounded-lg border border-accent/30 bg-apricot/60 p-3">
          <input
            type="checkbox"
            readOnly
            checked={form.email_consent_default_checked}
          />
          <span>{form.email_consent_label || "Missing consent label"}</span>
        </label>
      ) : (
        <p role="alert">Email consent checkbox is hidden.</p>
      )}
      <span className="preview-cta">{form.submit_label || "Submit"}</span>
    </div>
  );
}

function AssetEditor({
  asset,
  draft,
  onChange,
}: {
  asset: CampaignAsset;
  draft: AssetContent;
  onChange: (next: AssetContent) => void;
}) {
  if (asset.kind === "ad") {
    const ad = draft as AdContent;
    const limits =
      (asset.channel && CHANNEL_LIMITS[asset.channel]) ||
      CHANNEL_LIMITS["Meta Ads"];
    return (
      <div className="asset-form">
        <label>
          <span className="label-row">
            <span>Headline</span>
            <CharCount value={ad.headline} max={limits.headline} />
          </span>
          <input
            value={ad.headline}
            onChange={(e) => onChange({ ...ad, headline: e.target.value })}
          />
        </label>
        <label>
          <span className="label-row">
            <span>Description</span>
            <CharCount value={ad.description} max={limits.description} />
          </span>
          <textarea
            rows={3}
            value={ad.description}
            onChange={(e) => onChange({ ...ad, description: e.target.value })}
          />
        </label>
        <label>
          <span className="label-row">
            <span>Call to action</span>
            <CharCount value={ad.cta} max={limits.cta} />
          </span>
          <input
            value={ad.cta}
            onChange={(e) => onChange({ ...ad, cta: e.target.value })}
          />
        </label>
      </div>
    );
  }

  if (asset.kind === "landing_page") {
    const lp = draft as LandingPageContent;
    return (
      <div className="asset-form">
        <label>
          <span className="label-row">
            <span>Hero headline</span>
            <CharCount value={lp.hero_headline} max={160} />
          </span>
          <input
            value={lp.hero_headline}
            onChange={(e) => onChange({ ...lp, hero_headline: e.target.value })}
          />
        </label>
        <label>
          <span className="label-row">
            <span>Hero subheadline</span>
            <CharCount value={lp.hero_subheadline} max={320} />
          </span>
          <textarea
            rows={3}
            value={lp.hero_subheadline}
            onChange={(e) =>
              onChange({ ...lp, hero_subheadline: e.target.value })
            }
          />
        </label>
        <label>
          <span>Event highlights (one per line)</span>
          <textarea
            rows={3}
            value={lp.highlights.join("\n")}
            onChange={(e) =>
              onChange({
                ...lp,
                highlights: e.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .slice(0, 5),
              })
            }
          />
        </label>
        <label>
          <span className="label-row">
            <span>Button label</span>
            <CharCount value={lp.cta_label} max={60} />
          </span>
          <input
            value={lp.cta_label}
            onChange={(e) => onChange({ ...lp, cta_label: e.target.value })}
          />
        </label>
      </div>
    );
  }

  const form = draft as RegistrationFormContent;
  return (
    <div className="asset-form">
      <label>
        <span className="label-row">
          <span>Form title</span>
          <CharCount value={form.form_title} max={160} />
        </span>
        <input
          value={form.form_title}
          onChange={(e) => onChange({ ...form, form_title: e.target.value })}
        />
      </label>
      <label>
        <span className="label-row">
          <span>Submit button label</span>
          <CharCount value={form.submit_label} max={60} />
        </span>
        <input
          value={form.submit_label}
          onChange={(e) => onChange({ ...form, submit_label: e.target.value })}
        />
      </label>
      <label>
        <span className="label-row">
          <span>Email consent label</span>
          <CharCount value={form.email_consent_label} max={240} />
        </span>
        <textarea
          rows={2}
          value={form.email_consent_label}
          onChange={(e) =>
            onChange({ ...form, email_consent_label: e.target.value })
          }
        />
      </label>
      <div className="checkbox-group rounded-lg border border-accent/30 bg-apricot/40 p-3">
        <label className="inline-check">
          <input
            type="checkbox"
            checked={form.email_consent_visible}
            onChange={(e) =>
              onChange({ ...form, email_consent_visible: e.target.checked })
            }
          />
          <span>Show email consent checkbox on form (required)</span>
        </label>
        <label className="inline-check">
          <input
            type="checkbox"
            checked={form.email_consent_default_checked}
            onChange={(e) =>
              onChange({
                ...form,
                email_consent_default_checked: e.target.checked,
              })
            }
          />
          <span>Pre-check email consent by default (non-compliant)</span>
        </label>
      </div>
    </div>
  );
}

export function ActivityHistory({
  auditLogs,
  currentUserId,
}: {
  auditLogs: AuditEntry[];
  currentUserId: string;
}) {
  return (
    <section className="panel">
      <div className="listhead">
        <h2>
          <History size={16} className="mr-2 inline align-text-bottom" />
          Activity history
        </h2>
        <span>{auditLogs.length} events</span>
      </div>
      {auditLogs.length === 0 ? (
        <p className="p-6">No activity recorded yet.</p>
      ) : (
        <div className="audit-list">
          {auditLogs.map((entry) => (
            <div key={entry.id} className="audit-row">
              <div>
                <b>{formatAuditAction(entry)}</b>
                <p>
                  Actor:{" "}
                  {entry.user_id === currentUserId
                    ? "You (Jordan Miller · Marketing)"
                    : "Marketing"}
                </p>
              </div>
              <span className="audit-time">
                {displayDate(entry.created_at)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function AssetsAndLaunchPanel({
  campaign,
  assets,
  auditLogs,
  launch,
  currentUserId,
}: {
  campaign: Campaign;
  assets: CampaignAsset[];
  auditLogs: AuditEntry[];
  launch: LaunchSnapshot | null;
  currentUserId: string;
}) {
  const [pending, start] = useTransition();
  const [generating, setGenerating] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(assets[0]?.id ?? "");
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState<AssetContent | null>(null);
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [launchConfirmed, setLaunchConfirmed] = useState(false);
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!showLaunchModal) return;
    const opener = document.activeElement;
    const dialog = modal.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLButtonElement>(".quiet")?.focus();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [showLaunchModal]);
  const [reopenConfirm, setReopenConfirm] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const activeAsset =
    assets.find((a) => a.id === selectedId) ?? assets[0] ?? null;

  const approvedCount = assets.filter(
    (a) => a.approved_by && a.approved_at,
  ).length;
  const channelAssets = channels.flatMap((channel) =>
    assets.filter((a) => a.kind === "ad" && a.channel === channel),
  );
  const sharedAssets = assets.filter((a) => a.kind !== "ad");

  function runAction(fn: () => Promise<void>) {
    setError("");
    setStatusMsg("");
    start(async () => {
      try {
        await fn();
      } catch {
        setError("Connection interrupted. Reload to verify changes.");
      }
    });
  }

  function selectAsset(id: string) {
    setSelectedId(id);
    setEditingAssetId(null);
    setDraftContent(null);
    setError("");
    setStatusMsg("");
  }
  function startEdit(asset: CampaignAsset) {
    setEditingAssetId(asset.id);
    setDraftContent(structuredClone(asset.content));
    setError("");
    setStatusMsg("");
  }

  const ready = campaign.status === "ready_to_launch";
  const [reviewing, setReviewing] = useState(false);
  const showLaunch = ready && !reviewing;
  const rows = recommend(campaign, campaign.recommendations).filter(
    (row) => row.selected,
  );
  const { spend, estimate } = summarize(campaign, rows);
  const isLaunched = campaign.status === "launched";

  const regenerate = activeAsset && (
    <button
      type="button"
      className="quiet quiet-outline"
      disabled={pending}
      onClick={() =>
        runAction(async () => {
          const res = await regenerateAssetDraft({
            assetId: activeAsset.id,
            revision: activeAsset.revision,
          });
          if ("error" in res) {
            setError(res.error);
            return;
          }
          setStatusMsg("Generated next template variant.");
        })
      }
    >
      <RefreshCw size={14} />
      Regenerate
    </button>
  );
  return (
    <div className="phase4-stack" aria-busy={pending}>
      {showLaunch && (
        <header className="launch-heading">
          <span className="status">
            <CheckCircle2 />
            All checks passed
          </span>
          <h1>Ready to launch.</h1>
          <p>Review your campaign details before confirming.</p>
        </header>
      )}
      {isLaunched && launch ? (
        <section className="panel section-pad">
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl bg-[#FAF8F4] p-6 border border-border">
            <div>
              <span className="status">
                <CheckCircle2 size={14} />
                Simulated launch complete
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                Your campaign is live.
              </h2>
              <p className="mt-1 text-sm text-muted">
                {campaign.title} launched {displayDate(launch.launched_at)}.
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted">
                <Lock size={12} /> Read-only snapshot preserved
              </p>
            </div>
            <div className="flight-art" />
          </div>

          <div className="launch-metrics">
            <div>
              <p>Selected channels</p>
              <b>{launch.snapshot.recommendations.length}</b>
            </div>
            <div>
              <p>Approved assets</p>
              <b>{launch.snapshot.assets.length}</b>
            </div>
            <div>
              <p>Committed paid budget</p>
              <b>{money(launch.snapshot.total_spend_cents)}</b>
            </div>
          </div>

          <div className="snapshot-list">
            <h3>What went live</h3>
            {launch.snapshot.assets.map((item) => (
              <div key={item.id} className="snapshot-row">
                <div>
                  <b>{assetLabel(item)}</b>
                  <p>
                    Revision {item.revision} · Approved{" "}
                    {displayDate(item.approved_at)}
                  </p>
                </div>
                <span className="status">
                  <Check size={14} />
                  Live
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/campaigns" className="primary">
              Back to campaigns
            </Link>
            <Link
              href="/activity"
              className="quiet quiet-outline rounded-lg px-4 py-2 text-sm font-medium"
            >
              View activity history
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="section-actions-bar">
            {ready && (
              <button
                className="quiet quiet-outline"
                onClick={() => {
                  setReviewing(!reviewing);
                  setLaunchConfirmed(false);
                }}
              >
                {reviewing ? "Return to launch" : "Review assets"}
              </button>
            )}
            {!reopenConfirm ? (
              <button
                type="button"
                className="quiet quiet-outline"
                disabled={pending}
                onClick={() => setReopenConfirm(true)}
              >
                <RotateCcw size={14} />
                Reopen brief &amp; channels
              </button>
            ) : (
              <div className="reopen-guard">
                <span>
                  Reopening clears all generated drafts and approvals.
                </span>
                <button
                  type="button"
                  className="quiet"
                  disabled={pending}
                  onClick={() => setReopenConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    runAction(async () => {
                      const res = await reopenPlan({
                        campaignId: campaign.id,
                        version: campaign.version,
                      });
                      if ("error" in res) {
                        setError(res.error);
                        return;
                      }
                      setReopenConfirm(false);
                    })
                  }
                >
                  Confirm reopen
                </button>
              </div>
            )}
          </div>

          {generating ? (
            <section className="panel empty-editorial">
              <EmptyOnboardingIllustration />
              <h2>Preparing your campaign.</h2>
              <p>
                Creating your channel copy, landing page and registration form.
              </p>
              <div className="mx-auto mt-6 grid max-w-xs gap-2 text-left text-xs">
                <span className="flex items-center gap-2 text-sage">
                  <Check size={14} /> Reading your event brief
                </span>
                <span className="flex items-center gap-2 text-sage">
                  <Check size={14} /> Preparing channel strategy
                </span>
                <span className="flex items-center gap-2 font-medium text-foreground">
                  <Clock size={14} className="text-accent" /> Writing
                  channel-specific copy
                </span>
                <span className="flex items-center gap-2 text-muted">
                  <Clock size={14} /> Building your landing page
                </span>
                <span className="flex items-center gap-2 text-muted">
                  <Clock size={14} /> Creating your registration form
                </span>
              </div>
            </section>
          ) : assets.length === 0 ? (
            <section className="panel empty-editorial">
              <EmptyOnboardingIllustration />
              <h2>Generate campaign drafts</h2>
              <p>
                Create one ad draft for each selected channel, plus a shared
                landing page and registration form using Connected University
                templates.
              </p>
              <div className="empty-actions">
                <button
                  type="button"
                  className="primary"
                  disabled={pending}
                  onClick={() => {
                    setGenerating(true);
                    runAction(async () => {
                      const res = await generateDrafts({
                        campaignId: campaign.id,
                        version: campaign.version,
                      });
                      setGenerating(false);
                      if ("error" in res) {
                        setError(res.error);
                        return;
                      }
                      setStatusMsg("Campaign drafts generated.");
                    });
                  }}
                >
                  <Sparkles size={16} />
                  Generate drafts
                </button>
              </div>
            </section>
          ) : (
            <div
              className={showLaunch ? "columns launch-layout" : "review-layout"}
            >
              {showLaunch ? (
                <section className="panel launch-overview">
                  <h2>Campaign overview</h2>
                  <div className="launch-event">
                    <EventThumbnail eventType={campaign.event_type} />
                    <div>
                      <h3>{campaign.title}</h3>
                      <p>
                        <Landmark /> Connected University
                      </p>
                      <p>
                        <Clock /> {displayDate(campaign.event_at)}
                      </p>
                      <p>
                        <Users />
                        {campaign.audience}
                      </p>
                    </div>
                  </div>
                  <h3>Channel allocation</h3>
                  <div className="allocation-row">
                    <span>Channel</span>
                    <span>Budget</span>
                    <span>Est. registrations</span>
                  </div>
                  {rows.map((row) => {
                    const Icon = channelIcons[row.channel];
                    return (
                      <div key={row.channel} className="allocation-row">
                        <b>
                          <Icon />
                          {row.channel}
                        </b>
                        <span>{money(row.budget_cents)}</span>
                        <span>{row.estimated_registrations}</span>
                        <Check />
                      </div>
                    );
                  })}
                  <h3>Shared assets</h3>
                  {sharedAssets.map((asset) => (
                    <button
                      key={asset.id}
                      className="quiet shared-row"
                      onClick={() => {
                        selectAsset(asset.id);
                        setReviewing(true);
                        setLaunchConfirmed(false);
                      }}
                    >
                      <FileText />
                      {assetLabel(asset)}
                      <span className="status">
                        <Check size={14} />
                        Approved
                      </span>
                      Preview <ArrowRight />
                    </button>
                  ))}
                </section>
              ) : (
                <div
                  className={
                    activeAsset?.kind === "landing_page"
                      ? "review-content landing-review"
                      : "review-content"
                  }
                >
                  <div className="listhead border-b border-border">
                    <div>
                      <h2>Review campaign assets</h2>
                      <p className="text-xs text-muted">
                        {approvedCount} of {assets.length} approved
                      </p>
                    </div>
                    <div className="w-32">
                      <progress
                        value={approvedCount}
                        max={assets.length}
                        aria-label="Approved assets"
                      />
                    </div>
                  </div>

                  <div className="asset-navigator-layout">
                    <label className="mobile-assets">
                      Campaign asset
                      <select
                        value={activeAsset?.id}
                        onChange={(e) => selectAsset(e.target.value)}
                      >
                        {[...channelAssets, ...sharedAssets].map((a) => (
                          <option key={a.id} value={a.id}>
                            {assetLabel(a)} ·{" "}
                            {a.approved_at ? "Approved" : "Needs review"}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div
                      className="asset-nav-rail"
                      role="group"
                      aria-label="Campaign assets"
                    >
                      <p className="asset-nav-group">CHANNEL COPY</p>
                      <div className="grid gap-1">
                        {channelAssets.map((asset) => {
                          const isSelected = activeAsset?.id === asset.id;
                          const Icon =
                            channelIcons[asset.channel ?? ""] ?? Megaphone;
                          const issues = validateAssetCompliance(
                            asset.kind,
                            asset.channel,
                            asset.content,
                          );
                          const isApproved =
                            Boolean(asset.approved_by && asset.approved_at) &&
                            issues.length === 0;
                          return (
                            <button
                              key={asset.id}
                              type="button"

                              aria-pressed={isSelected}
                              className={
                                isSelected
                                  ? "asset-nav-item active"
                                  : "asset-nav-item"
                              }
                              onClick={() => selectAsset(asset.id)}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <Icon size={19} />
                                <span className="truncate">
                                  {assetLabel(asset)}
                                </span>
                              </span>
                              <small>
                                <i
                                  className={
                                    isApproved
                                      ? "status-dot launched"
                                      : "status-dot in_review"
                                  }
                                />
                                {isApproved
                                  ? "Approved"
                                  : issues.length
                                    ? "Fix issues"
                                    : "Needs review"}
                                <ChevronRight size={14} />
                              </small>
                            </button>
                          );
                        })}
                      </div>

                      <p className="asset-nav-group">SHARED ASSETS</p>
                      <div className="grid gap-1">
                        {sharedAssets.map((asset) => {
                          const isSelected = activeAsset?.id === asset.id;
                          const issues = validateAssetCompliance(
                            asset.kind,
                            asset.channel,
                            asset.content,
                          );
                          const isApproved =
                            Boolean(asset.approved_by && asset.approved_at) &&
                            issues.length === 0;
                          const Icon =
                            asset.kind === "landing_page"
                              ? LayoutTemplate
                              : FileText;
                          return (
                            <button
                              key={asset.id}
                              type="button"

                              aria-pressed={isSelected}
                              className={
                                isSelected
                                  ? "asset-nav-item active"
                                  : "asset-nav-item"
                              }
                              onClick={() => selectAsset(asset.id)}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <Icon size={13} />
                                <span className="truncate">
                                  {assetLabel(asset)}
                                </span>
                              </span>
                              <small>
                                <i
                                  className={
                                    isApproved
                                      ? "status-dot launched"
                                      : "status-dot in_review"
                                  }
                                />
                                {isApproved
                                  ? "Approved"
                                  : issues.length
                                    ? "Fix issues"
                                    : "Needs review"}
                                <ChevronRight size={14} />
                              </small>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {activeAsset && (
                      <div className="asset-workspace">
                        <div className="asset-header">
                          <div>
                            <h3>{assetLabel(activeAsset)}</h3>
                            <p className="text-xs text-muted">
                              {activeAsset.channel === "Google Search"
                                ? "Search advertisement"
                                : activeAsset.approved_at
                                  ? `Approved ${displayDate(activeAsset.approved_at)}`
                                  : "Needs review"}
                            </p>
                          </div>

                          <div className="asset-header-actions">
                            {activeAsset.kind === "landing_page" &&
                              editingAssetId !== activeAsset.id && (
                                <div className="view-toggle">
                                  <button
                                    type="button"
                                    aria-label="Desktop preview"
                                    className={
                                      deviceMode === "desktop"
                                        ? "view-btn active"
                                        : "view-btn"
                                    }
                                    onClick={() => setDeviceMode("desktop")}
                                  >
                                    <Monitor size={16} /> Desktop
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Mobile preview"
                                    className={
                                      deviceMode === "mobile"
                                        ? "view-btn active"
                                        : "view-btn"
                                    }
                                    onClick={() => setDeviceMode("mobile")}
                                  >
                                    <Smartphone size={16} /> Mobile
                                  </button>
                                </div>
                              )}

                            <div className="view-toggle">
                              <button
                                type="button"
                                className={
                                  editingAssetId !== activeAsset.id
                                    ? "tab-btn active min-h-7 px-2.5 py-1"
                                    : "tab-btn min-h-7 px-2.5 py-1"
                                }
                                onClick={() => {
                                  setEditingAssetId(null);
                                  setDraftContent(null);
                                }}
                              >
                                <Eye size={17} /> Preview
                              </button>
                              <button
                                type="button"
                                className={
                                  editingAssetId === activeAsset.id
                                    ? "tab-btn active min-h-7 px-2.5 py-1"
                                    : "tab-btn min-h-7 px-2.5 py-1"
                                }
                                onClick={() => startEdit(activeAsset)}
                              >
                                <Edit3 size={16} className="mr-1 inline" />
                                Edit
                              </button>
                            </div>
                            {activeAsset.kind === "landing_page" &&
                              editingAssetId !== activeAsset.id &&
                              regenerate}
                          </div>
                        </div>

                        {(() => {
                          const contentToCheck =
                            editingAssetId === activeAsset.id && draftContent
                              ? draftContent
                              : activeAsset.content;
                          const issues = validateAssetCompliance(
                            activeAsset.kind,
                            activeAsset.channel,
                            contentToCheck,
                          );
                          return (
                            <>
                              {issues.length > 0 ? (
                                <div className="compliance-box" role="alert">
                                  <b>
                                    {issues.length}{" "}
                                    {issues.length === 1 ? "issue" : "issues"}{" "}
                                    to resolve
                                  </b>
                                  <ul>
                                    {issues.map((issue, idx) => (
                                      <li key={idx}>{issue}</li>
                                    ))}
                                  </ul>
                                </div>
                              ) : (
                                <div className="compliance-pass">
                                  {activeAsset.kind === "ad" &&
                                    activeAsset.channel &&
                                    CHANNEL_LIMITS[activeAsset.channel] && (
                                      <>
                                        <span>
                                          <Check />
                                          Headline within{" "}
                                          {
                                            CHANNEL_LIMITS[activeAsset.channel]
                                              .headline
                                          }{" "}
                                          characters
                                        </span>
                                        <span>
                                          <Check />
                                          Description within{" "}
                                          {
                                            CHANNEL_LIMITS[activeAsset.channel]
                                              .description
                                          }{" "}
                                          characters
                                        </span>
                                      </>
                                    )}
                                  <span>
                                    <Check
                                      size={13}
                                      className="mr-1.5 inline"
                                    />
                                    All compliance checks passed
                                  </span>
                                  <small className="revision-info">
                                    <History size={16} /> Revision{" "}
                                    {activeAsset.revision}
                                    {activeAsset.approved_at &&
                                      " · Approved " +
                                        displayDate(activeAsset.approved_at)}
                                  </small>
                                </div>
                              )}

                              {editingAssetId === activeAsset.id &&
                              draftContent ? (
                                <div className="grid gap-4">
                                  <AssetEditor
                                    asset={activeAsset}
                                    draft={draftContent}
                                    onChange={setDraftContent}
                                  />
                                  <div className="asset-save-row">
                                    <button
                                      type="button"
                                      className="primary"
                                      disabled={pending}
                                      onClick={() =>
                                        runAction(async () => {
                                          const res = await saveAssetDraft({
                                            assetId: activeAsset.id,
                                            revision: activeAsset.revision,
                                            content: draftContent,
                                          });
                                          if ("error" in res) {
                                            setError(res.error);
                                            return;
                                          }
                                          setEditingAssetId(null);
                                          setDraftContent(null);
                                          setStatusMsg(
                                            issues.length > 0
                                              ? "Draft saved with compliance warnings."
                                              : "Draft saved.",
                                          );
                                        })
                                      }
                                    >
                                      Save draft
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <AssetPreview
                                    asset={activeAsset}
                                    campaign={campaign}
                                    deviceMode={deviceMode}
                                  />
                                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                                    {activeAsset.kind === "landing_page" ? (
                                      <span className="revision-info">
                                        Revision {activeAsset.revision} ·{" "}
                                        {issues.length
                                          ? "Changes required"
                                          : "Compliance checks passed"}
                                      </span>
                                    ) : (
                                      regenerate
                                    )}

                                    {activeAsset.approved_at ? (
                                      <span className="status">
                                        <Check size={14} />
                                        Approved
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        className="primary"
                                        disabled={pending || issues.length > 0}
                                        onClick={() =>
                                          runAction(async () => {
                                            const res = await approveAsset({
                                              assetId: activeAsset.id,
                                              revision: activeAsset.revision,
                                            });
                                            if ("error" in res) {
                                              setError(res.error);
                                              return;
                                            }
                                            setStatusMsg("Asset approved.");
                                          })
                                        }
                                      >
                                        <Check size={15} />
                                        {activeAsset.kind === "landing_page"
                                          ? "Approve landing page"
                                          : "Approve asset"}
                                      </button>
                                    )}
                                  </div>
                                </>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {showLaunch && (
                <aside className="panel launch-summary">
                  <h2>Launch summary</h2>
                  <div className="summary-line">
                    <Layers />
                    <b>{money(spend)}</b>Total paid budget
                  </div>
                  <div className="summary-line">
                    <Users />
                    <b>{estimate}</b>Estimated registrations
                  </div>
                  <div className="summary-line">
                    <Target />
                    <b>{campaign.goal}</b>Registration goal
                  </div>
                  <div className="summary-line">
                    <Megaphone />
                    <b>{rows.length}</b>Selected channels
                  </div>
                  <div className="summary-line">
                    <Picture />
                    <b>
                      {approvedCount} of {assets.length}
                    </b>
                    Assets approved
                  </div>
                  <ul className="grid gap-1.5 text-xs text-sage">
                    {[
                      "Strategy approved",
                      "All assets approved",
                      "Channel limits verified",
                      "Email consent included",
                      "No prohibited claims detected",
                    ].map((label) => (
                      <li key={label}>
                        <Check size={16} />
                        {label}
                      </li>
                    ))}
                  </ul>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={launchConfirmed}
                      disabled={pending}
                      onChange={(e) => setLaunchConfirmed(e.target.checked)}
                    />
                    <span>
                      I confirm that all campaign assets are ready for simulated
                      launch.
                    </span>
                  </label>
                  <button
                    type="button"
                    className="primary"
                    disabled={pending || !launchConfirmed}
                    onClick={() => setShowLaunchModal(true)}
                  >
                    Launch campaign <ArrowRight size={15} />
                  </button>
                  <p className="text-[11px] text-muted">
                    <Info className="inline mr-1" size={15} />
                    This is a simulation. No ads will be published or money
                    spent.
                  </p>
                </aside>
              )}
            </div>
          )}
        </>
      )}

      {showLaunchModal && (
        <dialog
          ref={modal}
          onCancel={(event) => {
            event.preventDefault();
            if (!pending) setShowLaunchModal(false);
          }}
          className="launch-dialog"
          aria-labelledby="launch-modal-title"
        >
          <div className="modal-card">
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-apricot text-accent">
                <Rocket size={18} />
              </span>
              <button
                type="button"
                className="quiet min-h-8 size-8 p-0 text-muted"
                aria-label="Close"
                onClick={() => setShowLaunchModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <h2 id="launch-modal-title" className="mt-4 text-xl font-semibold">
              Launch this campaign?
            </h2>
            <p className="mt-1 text-sm text-muted">
              You&apos;re about to simulate the launch of{" "}
              <strong className="text-foreground">{campaign.title}</strong>.
            </p>

            <div className="mt-5 grid divide-y divide-border border-t border-b border-border text-xs">
              <div className="flex justify-between py-2.5">
                <span className="text-muted">Channels</span>
                <b className="text-foreground">
                  {campaign.recommendations.filter((r) => r.selected).length}
                </b>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted">Approved assets</span>
                <b className="text-foreground">{assets.length}</b>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-muted">Paid budget</span>
                <b className="text-foreground">{money(spend)}</b>
              </div>
            </div>

            <p className="mt-4 rounded-lg bg-background px-3 py-2.5 text-xs text-muted">
              After launch, this campaign becomes read-only. No real ads will be
              published.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                className="quiet quiet-outline"
                disabled={pending}
                onClick={() => setShowLaunchModal(false)}
              >
                Go back
              </button>
              <button
                type="button"
                className="primary"
                disabled={pending}
                onClick={() =>
                  runAction(async () => {
                    const res = await launchCampaign({
                      campaignId: campaign.id,
                      version: campaign.version,
                      confirmed: true,
                    });
                    if ("error" in res) {
                      setShowLaunchModal(false);
                      setError(res.error);
                      return;
                    }
                    setShowLaunchModal(false);
                    setStatusMsg("Campaign launched.");
                  })
                }
              >
                Confirm launch
              </button>
            </div>
          </div>
        </dialog>
      )}

      <ActivityHistory auditLogs={auditLogs} currentUserId={currentUserId} />

      {(pending || error || statusMsg) && (
        <div className="notice" role={error ? "alert" : "status"}>
          {pending ? (
            <>
              <span className="spinner" />
              Updating campaign…
            </>
          ) : (
            error || statusMsg
          )}
        </div>
      )}
    </div>
  );
}
