"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Check,
  CalendarDays,
  Mail,
  Search,
  Users,
  BriefcaseBusiness,
  RefreshCw,
  Megaphone,
  FileText,
} from "lucide-react";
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
import { AssetsAndLaunchPanel } from "./assets-panel";
import type {
  AuditEntry,
  CampaignAsset,
  LaunchSnapshot,
} from "@/lib/assets";

const statuses: Record<string, string> = {
  draft: "Draft",
  recommendations_ready: "Plan ready",
  in_review: "Plan approved",
  ready_to_launch: "Ready to launch",
  launched: "Launched",
};
export function Dashboard({ campaigns }: { campaigns: Campaign[] }) {
  const [search, setSearch] = useState("");
  const filtered = campaigns.filter((c) =>
    (c.title + " " + c.program)
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <div className="heading">
        <div>
          <h1>Campaigns</h1>
          <p>Plan recruitment events and review channel budgets.</p>
        </div>
        <Link className="primary" href="/campaigns/new">
          <Plus size={18} />
          New campaign
        </Link>
      </div>
      <div className="metrics">
        {[
          ["Total campaigns", campaigns.length],
          [
            "Awaiting approval",
            campaigns.filter((c) => c.status === "recommendations_ready")
              .length,
          ],
          [
            "Approved plans",
            campaigns.filter((c) =>
              ["in_review", "ready_to_launch"].includes(c.status),
            ).length,
          ],
          ["Launched", campaigns.filter((c) => c.status === "launched").length],
        ].map(([label, value]) => (
          <div key={label}>
            <p>{label}</p>
            <b>{value}</b>
          </div>
        ))}
      </div>
      {campaigns.length ? (
        <div className="panel">
          <div className="listhead">
            <h2>All campaigns</h2>
            <input
              type="search"
              aria-label="Search campaigns"
              placeholder="Search title or program"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {!filtered.length && (
            <p className="p-6">
              No matching campaigns. Try another title or program.
            </p>
          )}
          {filtered.map((c) => (
            <Link key={c.id} className="campaign" href={"/campaigns/" + c.id}>
              <div>
                <b>{c.title}</b>
                <p>
                  {c.program} · {c.event_type}
                </p>
              </div>
              <div>
                <p>Event date</p>
                {displayDate(c.event_at)}
              </div>
              <div>
                <p>Paid budget</p>
                {money(c.budget_cents)}
              </div>
              <span className="status">{statuses[c.status]}</span>
              <ArrowRight size={17} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="panel empty">
          <div className="diagram" aria-hidden>
            <FileText />
            <i />
            <span>
              <Mail />
              <Search />
              <Users />
            </span>
            <i />
            <CalendarDays />
          </div>
          <h2>Plan your first event</h2>
          <p>
            Start with an event brief. Compare six channels, adjust spend and
            approve your plan.
          </p>
          <Link href="/campaigns/new">
            Create a campaign <ArrowRight size={16} />
          </Link>
        </div>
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

function BriefForm({
  campaign,
  submit,
  cancel,
}: {
  campaign?: Campaign;
  submit: (brief: Brief) => void;
  cancel: () => void;
}) {
  const {
    control,
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<Brief>({
    resolver: zodResolver(briefSchema),
    defaultValues: campaign
      ? { ...campaign, event_at: eastern(campaign.event_at) }
      : { event_type: "Webinar" },
  });
  const message = (field: keyof Brief) =>
    errors[field] && <small role="alert">{errors[field]?.message}</small>;
  return (
    <form onSubmit={handleSubmit(submit)} className="columns">
      <div className="panel fields">
        <div className="listhead wide">
          <h2>Event details</h2>
          <button
            type="button"
            className="quiet"
            onClick={() => reset(sample())}
          >
            Load sample brief
          </button>
        </div>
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
        <label>
          Event type
          <select {...register("event_type")}>
            {events.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </label>
        <label>
          Program
          <input required placeholder="Online MBA" {...register("program")} />
          {message("program")}
        </label>
        <label className="wide">
          Date and time · US Eastern
          <input required type="datetime-local" {...register("event_at")} />
          {message("event_at")}
        </label>
        <label className="wide">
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
        <h2>Campaign targets</h2>
        <label>
          Registration goal
          <input
            type="number"
            min="1"
            required
            placeholder="200"
            {...register("goal", { valueAsNumber: true })}
          />
          {message("goal")}
        </label>
        <label>
          Paid budget (USD)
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
          {message("budget_cents")}
        </label>
        <p>
          {campaign
            ? "Saving this brief resets the channel choices and budgets."
            : "You can adjust the recommended amounts before approval."}
        </p>
        <button className="primary">
          {campaign ? "Update recommendations" : "Generate plan"}{" "}
          <ArrowRight size={16} />
        </button>
        {campaign && (
          <button className="quiet" type="button" onClick={cancel}>
            Cancel
          </button>
        )}
      </aside>
    </form>
  );
}

const icons = [Megaphone, Search, BriefcaseBusiness, RefreshCw, Mail, Users];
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
  function submit(operation: string, brief?: Brief) {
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
        if (!c) router.replace("/campaigns/" + result.id);
        else {
          if (operation === "edit") setChoices([]);
          setEditing(false);
          setSaved(true);
          router.refresh();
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
  return (
    <>
      <Link href="/" className="back">
        <ArrowLeft size={16} />
        Campaigns
      </Link>
      <div className="heading">
        <div>
          <h1>{editing ? (c ? "Edit brief" : "New campaign") : c?.title}</h1>
          <p>
            {editing
              ? "Event brief"
              : c &&
                [c.event_type, c.program, displayDate(c.event_at)].join(" · ")}
          </p>
        </div>
        {!editing && !locked && (
          <button
            disabled={pending}
            className="quiet"
            onClick={() => {
              setEditing(true);
              setError("");
            }}
          >
            Edit brief
          </button>
        )}
      </div>
      <fieldset disabled={pending} aria-busy={pending}>
        {editing || !c ? (
          <BriefForm
            campaign={c}
            cancel={() => setEditing(false)}
            submit={(brief) => submit(c ? "edit" : "create", brief)}
          />
        ) : (
          <div className="columns">
            <div className="panel">
              <div className="listhead">
                <h2>
                  {locked ? "Approved channels" : "Channel recommendations"}
                </h2>
                <span>{count} selected</span>
              </div>
              {rows.map((r, i) => {
                if (locked && !r.selected) return null;
                const Icon = icons[i];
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
                        <Icon size={17} />
                        {r.channel}
                      </label>
                      <p>{r.audience}</p>
                      <p>{r.reason}</p>
                    </div>
                    <div className="allocation">
                      {r.cost_per_registration_cents ? (
                        <label>
                          Budget ($)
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
              <div aria-live="polite">
                <p>Estimated registrations</p>
                <div className="total">
                  {estimate} <span>/ {c.goal}</span>
                </div>
                <progress
                  value={estimate}
                  max={c.goal}
                  aria-label="Registration goal"
                />
                <p>
                  {estimate < c.goal
                    ? c.goal - estimate + " below goal"
                    : estimate === c.goal
                      ? "Goal met"
                      : estimate - c.goal + " above goal"}
                </p>
              </div>
              <div>
                <p>Selected spend</p>
                <div className="total">
                  {money(spend)} <span>/ {money(c.budget_cents)}</span>
                </div>
              </div>
              <p>Forecasts use fictional channel rates. Results may vary.</p>
              {locked ? (
                <div className="status">
                  <Check size={16} />
                  Plan approved
                </div>
              ) : (
                <>
                  {problem && <p role="alert">{problem}</p>}
                  <button
                    className="primary"
                    disabled={!!problem}
                    onClick={() => submit("approve")}
                  >
                    <Check size={17} />
                    Approve plan
                  </button>
                  <button className="quiet" onClick={() => submit("save")}>
                    Save changes
                  </button>
                  {saved && <p role="status">Changes saved</p>}
                </>
              )}
            </aside>
          </div>
        )}
      </fieldset>
      {(pending || error) && (
        <div className="notice" role={error ? "alert" : "status"}>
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
    </>
  );
}
