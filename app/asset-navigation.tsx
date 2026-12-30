import { Fragment } from "react";
import {
  channelIcons,
  ChevronRight,
  FileText,
  LayoutTemplate,
  Megaphone,
} from "@/app/icons";
import {
  assetLabel,
  validateAssetCompliance,
  type CampaignAsset,
} from "@/lib/assets";

function statusFor(asset: CampaignAsset) {
  if (validateAssetCompliance(asset.kind, asset.channel, asset.content).length)
    return "Fix issues";
  return asset.approved_by && asset.approved_at ? "Approved" : "Needs review";
}
export function AssetNavigation({
  channelAssets,
  sharedAssets,
  activeAsset,
  pending,
  selectAsset,
}: {
  channelAssets: CampaignAsset[];
  sharedAssets: CampaignAsset[];
  activeAsset?: CampaignAsset;
  pending: boolean;
  selectAsset: (id: string) => void;
}) {
  const groups = [
    { label: "Channel copy", items: channelAssets },
    { label: "Shared assets", items: sharedAssets },
  ];
  return (
    <>
      {" "}
      <label inert={pending} className="mobile-assets">
        Campaign asset
        <select
          value={activeAsset?.id}
          onChange={(e) => selectAsset(e.target.value)}
        >
          {[...channelAssets, ...sharedAssets].map((a) => (
            <option key={a.id} value={a.id}>
              {assetLabel(a)} · {statusFor(a)}
            </option>
          ))}
        </select>
      </label>
      <div
        inert={pending}
        className="asset-nav-rail"
        role="group"
        aria-label="Campaign assets"
      >
        {groups.map(({ label, items }) => (
          <Fragment key={label}>
            <p className="asset-nav-group">{label.toUpperCase()}</p>
            <div className="grid gap-1">
              {items.map((asset) => {
                const isSelected = activeAsset?.id === asset.id;
                const status = statusFor(asset);
                const Icon =
                  asset.kind === "ad"
                    ? (channelIcons[asset.channel ?? ""] ?? Megaphone)
                    : asset.kind === "landing_page"
                      ? LayoutTemplate
                      : FileText;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={
                      isSelected ? "asset-nav-item active" : "asset-nav-item"
                    }
                    onClick={() => selectAsset(asset.id)}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon size={19} />
                      <span className="truncate">{assetLabel(asset)}</span>
                    </span>
                    <small>
                      <i
                        className={
                          status === "Approved"
                            ? "status-dot launched"
                            : "status-dot in_review"
                        }
                      />
                      {status}
                      <ChevronRight size={14} />
                    </small>
                  </button>
                );
              })}
            </div>
          </Fragment>
        ))}
      </div>
    </>
  );
}
