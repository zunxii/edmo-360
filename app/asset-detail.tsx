import { useState } from "react";
import {
  Eye,
  ChevronRight,
  Check,
  Edit3,
  History,
  Monitor,
  RefreshCw,
  Smartphone,
} from "@/app/icons";
import {
  CHANNEL_LIMITS,
  assetLabel,
  validateAssetCompliance,
  type AssetContent,
  type CampaignAsset,
} from "@/lib/assets";
import { displayDate, type Campaign } from "@/lib/planning";
import {
  approveAsset,
  regenerateAssetDraft,
  saveAssetDraft,
} from "./asset-actions";
import { AssetEditor } from "./asset-editor";
import { AssetPreview } from "./asset-preview";

export function AssetDetail({
  activeAsset,
  campaign,
  pending,
  draftContent,
  setDraftContent,
  nextAsset,
  advanceReview,
  runAction,
  setError,
  setStatusMsg,
}: {
  activeAsset: CampaignAsset;
  campaign: Campaign;
  pending: boolean;
  draftContent: AssetContent | null;
  setDraftContent: (content: AssetContent | null) => void;
  nextAsset?: CampaignAsset;
  advanceReview: () => void;
  runAction: (fn: () => Promise<void>) => void;
  setError: (message: string) => void;
  setStatusMsg: (message: string) => void;
}) {
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const dirty =
    draftContent &&
    JSON.stringify(draftContent) !== JSON.stringify(activeAsset.content);
  const issues = validateAssetCompliance(
    activeAsset.kind,
    activeAsset.channel,
    draftContent ?? activeAsset.content,
  );
  function startEdit() {
    if (draftContent) return;
    setDraftContent(structuredClone(activeAsset.content));
    setError("");
    setStatusMsg("");
  }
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
    <>
      {" "}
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

        <div className="asset-header-actions" inert={pending}>
          {activeAsset.kind === "landing_page" && !draftContent && (
            <div className="view-toggle">
              <button
                type="button"
                aria-label="Desktop preview"
                className={
                  deviceMode === "desktop" ? "view-btn active" : "view-btn"
                }
                onClick={() => setDeviceMode("desktop")}
              >
                <Monitor size={16} /> Desktop
              </button>
              <button
                type="button"
                aria-label="Mobile preview"
                className={
                  deviceMode === "mobile" ? "view-btn active" : "view-btn"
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
                !draftContent
                  ? "tab-btn active min-h-7 px-2.5 py-1"
                  : "tab-btn min-h-7 px-2.5 py-1"
              }
              aria-pressed={!draftContent}
              onClick={() => {
                if (
                  dirty &&
                  !window.confirm(
                    "Discard unsaved edits and return to preview?",
                  )
                )
                  return;
                setDraftContent(null);
              }}
            >
              <Eye size={17} /> Preview
            </button>
            <button
              type="button"
              className={
                !!draftContent
                  ? "tab-btn active min-h-7 px-2.5 py-1"
                  : "tab-btn min-h-7 px-2.5 py-1"
              }
              aria-pressed={!!draftContent}
              onClick={() => startEdit()}
            >
              <Edit3 size={16} className="mr-1 inline" />
              Edit
            </button>
          </div>
          {activeAsset.kind === "landing_page" && !draftContent && regenerate}
        </div>
      </div>
      {issues.length > 0 ? (
        <div className="compliance-box" role="alert">
          <b>
            {issues.length} {issues.length === 1 ? "issue" : "issues"} to
            resolve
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
                  Headline within {
                    CHANNEL_LIMITS[activeAsset.channel].headline
                  }{" "}
                  characters
                </span>
                <span>
                  <Check />
                  Description within{" "}
                  {CHANNEL_LIMITS[activeAsset.channel].description} characters
                </span>
              </>
            )}
          <span>
            <Check size={13} className="mr-1.5 inline" />
            All compliance checks passed
          </span>
          <small className="revision-info">
            <History size={16} /> Revision {activeAsset.revision}
            {activeAsset.approved_at &&
              " · Approved " + displayDate(activeAsset.approved_at)}
          </small>
        </div>
      )}
      {draftContent ? (
        <div className="grid gap-4" inert={pending}>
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
          <div className="review-actions flex flex-wrap items-center gap-3 border-t border-border pt-4">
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

            {nextAsset && (
              <button
                type="button"
                className="quiet next-asset"
                disabled={pending}
                onClick={advanceReview}
                title={"Review " + assetLabel(nextAsset)}
              >
                {activeAsset.approved_at
                  ? "Next pending asset"
                  : "Skip for now"}
                <ChevronRight size={15} />
              </button>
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
                    if (nextAsset) advanceReview();
                    setStatusMsg(assetLabel(activeAsset) + " approved.");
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
}
