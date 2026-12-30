import Link from "next/link";
import { Check, CheckCircle2, Lock } from "@/app/icons";
import { assetLabel, type LaunchSnapshot } from "@/lib/assets";
import { displayDate, money } from "@/lib/planning";

export function LaunchReceipt({ launch }: { launch: LaunchSnapshot }) {
  const campaign = launch.snapshot.campaign;
  return (
    <section className="panel section-pad">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl bg-[#FAF8F4] p-6 border border-border">
        <div>
          <span className="status">
            <CheckCircle2 size={14} />
            Simulated launch complete
          </span>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
            Campaign launch simulated.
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
  );
}
