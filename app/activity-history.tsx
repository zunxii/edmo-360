import { History } from "@/app/icons";
import { type AuditEntry } from "@/lib/assets";
import { displayDate } from "@/lib/planning";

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
