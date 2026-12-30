import { useState, useRef, useEffect } from "react";
import { EventThumbnail } from "./shell";
import {
  Landmark,
  channelIcons,
  Info,
  Layers,
  Users,
  Target,
  Picture,
  ArrowRight,
  Check,
  Clock,
  FileText,
  Megaphone,
  Rocket,
  X,
} from "@/app/icons";
import { assetLabel, type CampaignAsset } from "@/lib/assets";
import {
  displayDate,
  money,
  recommend,
  summarize,
  type Campaign,
} from "@/lib/planning";
import { launchCampaign } from "./asset-actions";

export function LaunchReview({
  campaign,
  assets,
  pending,
  selectAsset,
  runAction,
  setError,
  setStatusMsg,
}: {
  campaign: Campaign;
  assets: CampaignAsset[];
  pending: boolean;
  selectAsset: (id: string) => void;
  runAction: (fn: () => Promise<void>) => void;
  setError: (message: string) => void;
  setStatusMsg: (message: string) => void;
}) {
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
  const sharedAssets = assets.filter((a) => a.kind !== "ad");
  const rows = recommend(campaign, campaign.recommendations).filter(
    (row) => row.selected,
  );
  const { spend, estimate } = summarize(campaign, rows);
  return (
    <>
      {" "}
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
            disabled={pending}
            onClick={() => selectAsset(asset.id)}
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
            {assets.length} of {assets.length}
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
            I confirm that all campaign assets are ready for simulated launch.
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
          This is a simulation. No ads will be published or money spent.
        </p>
      </aside>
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
                disabled={pending}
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
    </>
  );
}
