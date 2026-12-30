"use client";
import Link from "next/link";
import { useState, useTransition, useRef, useEffect } from "react";
import { EmptyOnboardingIllustration } from "./shell";
import { Check, CheckCircle2, Clock, RotateCcw, Sparkles } from "@/app/icons";
import {
  assetLabel,
  type AssetContent,
  type AuditEntry,
  type CampaignAsset,
  type LaunchSnapshot,
} from "@/lib/assets";
import { channels, type Campaign } from "@/lib/planning";
import { generateDrafts, reopenPlan } from "./asset-actions";
import { launchIssue } from "@/lib/launch";
import { ActivityHistory } from "./activity-history";
import { LaunchReview } from "./launch-review";
import { LaunchReceipt } from "./launch-receipt";
import { AssetDetail } from "./asset-detail";
import { AssetNavigation } from "./asset-navigation";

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
  const [selectedId, setSelectedId] = useState("");
  const [draftContent, setDraftContent] = useState<AssetContent | null>(null);
  const [reopenConfirm, setReopenConfirm] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const approvedCount = assets.filter(
    (a) => a.approved_by && a.approved_at,
  ).length;
  const channelAssets = channels.flatMap((channel) =>
    assets.filter((a) => a.kind === "ad" && a.channel === channel),
  );
  const sharedAssets = assets.filter((a) => a.kind !== "ad");

  const orderedAssets = [...channelAssets, ...sharedAssets];
  const activeAsset =
    orderedAssets.find((a) => a.id === selectedId) ??
    orderedAssets.find((a) => !a.approved_at) ??
    orderedAssets[0];
  const index = orderedAssets.indexOf(activeAsset);
  const nextAsset = [
    ...orderedAssets.slice(index + 1),
    ...orderedAssets.slice(0, index),
  ].find((a) => !a.approved_at);
  const workspace = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!statusMsg) return;
    const timer = setTimeout(() => setStatusMsg(""), 2600);
    return () => clearTimeout(timer);
  }, [statusMsg]);
  function runAction(fn: () => Promise<void>) {
    setError("");
    setStatusMsg("");
    start(async () => {
      try {
        await fn();
      } catch {
        setGenerating(false);
        setError("Connection interrupted. Reload to verify changes.");
      }
    });
  }

  const dirty =
    !!draftContent &&
    JSON.stringify(draftContent) !== JSON.stringify(activeAsset?.content);
  function selectAsset(id: string) {
    if (pending) return;
    if (dirty && !window.confirm("Discard unsaved edits and switch assets?"))
      return;
    setSelectedId(id);
    setDraftContent(null);
    setError("");
    setStatusMsg("");
  }

  const blocked =
    campaign.status === "ready_to_launch"
      ? launchIssue(campaign.recommendations, assets)
      : null;
  const ready = campaign.status === "ready_to_launch" && !blocked;
  const [reviewVersion, setReviewVersion] = useState<number | null>(null);
  const reviewing = reviewVersion === campaign.version;
  const showLaunch = ready && !reviewing;
  function advanceReview() {
    if (!nextAsset) return;
    setSelectedId(nextAsset.id);
    setError("");
    setStatusMsg("");
    requestAnimationFrame(() => {
      workspace.current?.focus({ preventScroll: true });
      if ((workspace.current?.getBoundingClientRect().top ?? 0) < 0)
        workspace.current?.scrollIntoView({ block: "start" });
    });
  }
  const isLaunched = campaign.status === "launched";

  return (
    <div className="phase4-stack" aria-busy={pending}>
      {blocked && (
        <p role="alert" className="compliance-box">
          {blocked}
        </p>
      )}{" "}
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
        <LaunchReceipt launch={launch} />
      ) : (
        <>
          <div className="section-actions-bar" data-ready={ready}>
            {ready && (
              <button
                className="quiet quiet-outline"
                disabled={pending || !!draftContent}
                onClick={() => {
                  setReviewVersion(reviewing ? null : campaign.version);
                }}
              >
                {reviewing ? "Return to launch" : "Review assets"}
              </button>
            )}
            {!reopenConfirm ? (
              <button
                type="button"
                className="quiet quiet-outline"
                disabled={pending || !!draftContent}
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
                <Link
                  className="quiet quiet-outline rounded-lg px-4 py-2"
                  href="/campaigns"
                >
                  Skip for now
                </Link>
              </div>
            </section>
          ) : (
            <div
              className={showLaunch ? "columns launch-layout" : "review-layout"}
            >
              {showLaunch ? (
                <LaunchReview
                  campaign={campaign}
                  assets={assets}
                  pending={pending}
                  selectAsset={(id) => {
                    selectAsset(id);
                    setReviewVersion(campaign.version);
                  }}
                  runAction={runAction}
                  setError={setError}
                  setStatusMsg={setStatusMsg}
                />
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
                    <AssetNavigation
                      channelAssets={channelAssets}
                      sharedAssets={sharedAssets}
                      activeAsset={activeAsset}
                      pending={pending}
                      selectAsset={selectAsset}
                    />
                    {activeAsset && (
                      <div
                        className="asset-workspace"
                        role="region"
                        tabIndex={-1}
                        ref={workspace}
                        key={activeAsset.id}
                        aria-label={assetLabel(activeAsset)}
                      >
                        <AssetDetail
                          activeAsset={activeAsset}
                          campaign={campaign}
                          pending={pending}
                          draftContent={draftContent}
                          setDraftContent={(draft) => {
                            setSelectedId(activeAsset.id);
                            setDraftContent(draft);
                          }}
                          nextAsset={nextAsset}
                          advanceReview={advanceReview}
                          runAction={runAction}
                          setError={setError}
                          setStatusMsg={setStatusMsg}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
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
