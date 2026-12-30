"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  History,
  LayoutTemplate,
  Megaphone,
  RefreshCw,
  Rocket,
  RotateCcw,
  Sparkles,
} from "lucide-react";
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
import { displayDate, money, type Campaign } from "@/lib/planning";
import {
  approveAsset,
  generateDrafts,
  launchCampaign,
  regenerateAssetDraft,
  reopenPlan,
  saveAssetDraft,
} from "./asset-actions";

function assetLabel(asset: { kind: string; channel: string | null }) {
  if (asset.kind === "ad") return `${asset.channel ?? "Channel"} ad`;
  if (asset.kind === "landing_page") return "Shared landing page";
  return "Shared registration form";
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

function AssetPreview({ asset }: { asset: CampaignAsset }) {
  if (asset.kind === "ad") {
    const ad = asset.content as AdContent;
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
      <div className="preview-box">
        <p className="preview-meta">
          Connected University Event Page · Variant {lp.variant + 1}
        </p>
        <h3>{lp.hero_headline || "Untitled hero headline"}</h3>
        <p>{lp.hero_subheadline || "No subheadline provided."}</p>
        <ul className="preview-list">
          {lp.highlights.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
        <span className="preview-cta">{lp.cta_label || "Register"}</span>
      </div>
    );
  }
  const form = asset.content as RegistrationFormContent;
  return (
    <div className="preview-box">
      <p className="preview-meta">
        Registration Form · Variant {form.variant + 1}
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
        <label className="consent-preview">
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
            onChange={(e) =>
              onChange({ ...lp, hero_headline: e.target.value })
            }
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
      <div className="checkbox-group">
        <label className="inline-check">
          <input
            type="checkbox"
            checked={form.email_consent_visible}
            onChange={(e) =>
              onChange({ ...form, email_consent_visible: e.target.checked })
            }
          />
          <span>Show email consent checkbox on form</span>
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
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selectedId, setSelectedId] = useState<string>(assets[0]?.id ?? "");
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState<AssetContent | null>(null);
  const [launchConfirmed, setLaunchConfirmed] = useState(false);
  const [reopenConfirm, setReopenConfirm] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const activeAsset =
    assets.find((a) => a.id === selectedId) ?? assets[0] ?? null;

  const approvedCount = assets.filter(
    (a) => a.approved_by && a.approved_at,
  ).length;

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

  function startEdit(asset: CampaignAsset) {
    setEditingAssetId(asset.id);
    setDraftContent(structuredClone(asset.content));
    setError("");
    setStatusMsg("");
  }

  const isLaunched = campaign.status === "launched";

  return (
    <div className="phase4-stack">
      {isLaunched && launch ? (
        <section className="panel section-pad">
          <div className="listhead wide-pad">
            <div>
              <h2>Simulated launch complete</h2>
              <p>
                Launched {displayDate(launch.launched_at)} · Campaign is now
                read-only.
              </p>
            </div>
            <span className="status">
              <Rocket size={15} />
              Launched
            </span>
          </div>
          <div className="launch-metrics">
            <div>
              <p>Total committed spend</p>
              <b>{money(launch.snapshot.total_spend_cents)}</b>
            </div>
            <div>
              <p>Projected registrations</p>
              <b>{launch.snapshot.total_estimated_registrations}</b>
            </div>
            <div>
              <p>Live assets</p>
              <b>{launch.snapshot.assets.length}</b>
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
        </section>
      ) : (
        <>
          <div className="section-actions-bar">
            {!reopenConfirm ? (
              <button
                type="button"
                className="quiet"
                disabled={pending}
                onClick={() => setReopenConfirm(true)}
              >
                <RotateCcw size={15} />
                Reopen brief & channels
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
                      router.refresh();
                    })
                  }
                >
                  Confirm reopen
                </button>
              </div>
            )}
          </div>

          {assets.length === 0 ? (
            <section className="panel empty">
              <Sparkles size={28} className="text-primary" />
              <h2>Generate campaign drafts</h2>
              <p>
                Create one ad draft for each selected channel, plus a shared
                landing page and registration form using Connected University
                templates.
              </p>
              <button
                type="button"
                className="primary"
                disabled={pending}
                onClick={() =>
                  runAction(async () => {
                    const res = await generateDrafts({
                      campaignId: campaign.id,
                      version: campaign.version,
                    });
                    if ("error" in res) {
                      setError(res.error);
                      return;
                    }
                    setStatusMsg("Campaign drafts generated.");
                    router.refresh();
                  })
                }
              >
                <Sparkles size={16} />
                Generate drafts
              </button>
            </section>
          ) : (
            <div className="columns">
              <div className="panel">
                <div className="listhead">
                  <h2>Campaign assets</h2>
                  <span>
                    {approvedCount} / {assets.length} approved
                  </span>
                </div>
                <div className="asset-tabs" role="tablist">
                  {assets.map((asset) => {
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
                      asset.kind === "ad"
                        ? Megaphone
                        : asset.kind === "landing_page"
                          ? LayoutTemplate
                          : FileText;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        className={
                          isSelected ? "asset-tab active" : "asset-tab"
                        }
                        onClick={() => {
                          setSelectedId(asset.id);
                          setEditingAssetId(null);
                          setDraftContent(null);
                          setError("");
                          setStatusMsg("");
                        }}
                      >
                        <Icon size={15} />
                        <span>{assetLabel(asset)}</span>
                        {isApproved ? (
                          <CheckCircle2 size={15} className="ok-icon" />
                        ) : issues.length > 0 ? (
                          <AlertTriangle size={15} className="warn-icon" />
                        ) : (
                          <Clock size={15} className="muted-icon" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeAsset && (
                  <div className="asset-workspace">
                    <div className="asset-header">
                      <div>
                        <h3>{assetLabel(activeAsset)}</h3>
                        <p>
                          Revision {activeAsset.revision} ·{" "}
                          {activeAsset.approved_at
                            ? `Approved ${displayDate(activeAsset.approved_at)}`
                            : "Awaiting approval"}
                        </p>
                      </div>
                      <div className="asset-header-actions">
                        {editingAssetId === activeAsset.id ? (
                          <button
                            type="button"
                            className="quiet"
                            disabled={pending}
                            onClick={() => {
                              setEditingAssetId(null);
                              setDraftContent(null);
                            }}
                          >
                            Cancel edit
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="quiet"
                              disabled={pending}
                              onClick={() => startEdit(activeAsset)}
                            >
                              <Edit3 size={15} />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="quiet"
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
                                  setStatusMsg(
                                    "Generated next template variant.",
                                  );
                                  router.refresh();
                                })
                              }
                            >
                              <RefreshCw size={15} />
                              Regenerate
                            </button>
                          </>
                        )}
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
                          {issues.length > 0 && (
                            <div className="compliance-box" role="alert">
                              <b>Compliance issues block approval:</b>
                              <ul>
                                {issues.map((issue, idx) => (
                                  <li key={idx}>{issue}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {editingAssetId === activeAsset.id && draftContent ? (
                            <div className="asset-edit-wrap">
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
                                      router.refresh();
                                    })
                                  }
                                >
                                  Save draft
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <AssetPreview asset={activeAsset} />
                              <div className="asset-approve-row">
                                {activeAsset.approved_at ? (
                                  <span className="status">
                                    <Check size={15} />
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
                                        router.refresh();
                                      })
                                    }
                                  >
                                    <Check size={16} />
                                    Approve asset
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

              <aside className="panel">
                <h2>Launch readiness</h2>
                <div>
                  <p>Approved assets</p>
                  <div className="total">
                    {approvedCount} <span>/ {assets.length}</span>
                  </div>
                  <progress
                    value={approvedCount}
                    max={assets.length}
                    aria-label="Approved assets"
                  />
                </div>
                {campaign.status === "ready_to_launch" ? (
                  <>
                    <p>
                      All channel ads, landing page, and registration form are
                      approved and compliant.
                    </p>
                    <label className="inline-check">
                      <input
                        type="checkbox"
                        checked={launchConfirmed}
                        disabled={pending}
                        onChange={(e) => setLaunchConfirmed(e.target.checked)}
                      />
                      <span>
                        I confirm all Connected University assets are ready for
                        simulated launch.
                      </span>
                    </label>
                    <button
                      type="button"
                      className="primary"
                      disabled={pending || !launchConfirmed}
                      onClick={() =>
                        runAction(async () => {
                          const res = await launchCampaign({
                            campaignId: campaign.id,
                            version: campaign.version,
                            confirmed: true,
                          });
                          if ("error" in res) {
                            setError(res.error);
                            return;
                          }
                          setStatusMsg("Campaign launched.");
                          router.refresh();
                        })
                      }
                    >
                      <Rocket size={16} />
                      Launch campaign
                    </button>
                  </>
                ) : (
                  <p>
                    Approve every asset to unlock simulated launch confirmation.
                  </p>
                )}
              </aside>
            </div>
          )}
        </>
      )}

      <section className="panel">
        <div className="listhead">
          <h2>
            <History size={17} className="inline mr-2 align-text-bottom" />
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
                      ? "You (Marketing)"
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

      {(error || statusMsg) && (
        <div className="notice" role={error ? "alert" : "status"}>
          {error || statusMsg}
        </div>
      )}
    </div>
  );
}
