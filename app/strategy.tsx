import { ArrowRight, Check, channelIcons } from "@/app/icons";
import {
  type Choice,
  money,
  recommend,
  summarize,
  type Campaign,
} from "@/lib/planning";

export function Strategy({
  campaign: c,
  choices,
  saved,
  submit,
  onChange,
}: {
  campaign: Campaign;
  choices: Choice[];
  saved: boolean;
  submit: (op: "save" | "approve") => void;
  onChange: (choices: Choice[]) => void;
}) {
  const rows = recommend(c, choices);
  const { spend, estimate, error: problem, count } = summarize(c, rows);
  const pctOfTarget = Math.floor((estimate / c.goal) * 100);
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset =
    ringCircumference - (Math.min(100, pctOfTarget) / 100) * ringCircumference;
  const paidRows = rows.filter(
    (r) => r.selected && r.cost_per_registration_cents && r.budget_cents > 0,
  );
  const segColors = ["#ED6944", "#D8B88A", "#4A7856", "#242422"];

  return (
    <div className="columns strategy">
      <div className="panel">
        <div className="listhead sr-only">
          <h2>Channel recommendations </h2>
          <span>{count} selected</span>
        </div>
        {rows.map((r) => {
          const Icon = channelIcons[r.channel];
          function update(change: Partial<typeof r>) {
            onChange(
              rows.map((item) =>
                item.channel === r.channel ? { ...item, ...change } : item,
              ),
            );
          }
          return (
            <div className="channel" key={r.channel}>
              <div>
                <label className="channelname">
                  <input
                    type="checkbox"
                    checked={r.selected}
                    onChange={(e) => update({ selected: e.target.checked })}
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
                      disabled={!r.selected}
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
                    ? money(r.cost_per_registration_cents) + " / registration"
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
      <aside id="plan-summary" tabIndex={-1} className="panel">
        <h2>Plan summary</h2>
        <div className="ring-row" aria-live="polite">
          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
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
          <div className="total">
            {estimate}
            <p>
              Estimated
              <br /> registrations
            </p>
          </div>
        </div>
        <div className="goal-detail">
          Goal: {c.goal}
          <span className={estimate >= c.goal ? "status" : "goal-warning"}>
            {pctOfTarget}% of target
            {estimate < c.goal && " · " + (c.goal - estimate) + " short"}
          </span>
        </div>
        <div className="grid gap-2">
          <div className="budget-line">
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
                      backgroundColor: segColors[idx % segColors.length],
                    }}
                  />
                  {r.channel}
                  <b>{money(r.budget_cents)}</b>
                </span>
              ))}
            </div>
          )}
        </div>
        <p className="text-xs">
          Estimates are based on channel-specific planning rates.
        </p>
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
          disabled={saved}
          onClick={() => submit("save")}
        >
          {saved ? (
            <>
              <Check size={16} /> Changes saved
            </>
          ) : (
            "Save changes"
          )}
        </button>
      </aside>
    </div>
  );
}
