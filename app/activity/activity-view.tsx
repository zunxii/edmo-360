"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  Rocket,
  Search,
  Sparkles,
} from "lucide-react";
import type { AuditEntry } from "@/lib/assets";
import { displayDate, zone } from "@/lib/planning";

export type ActivityItem = AuditEntry & {
  campaign_title: string;
};

function describeActivity(entry: ActivityItem) {
  const meta = entry.metadata ?? {};
  const target =
    typeof meta.channel === "string"
      ? `${meta.channel} copy`
      : meta.kind === "landing_page"
        ? "landing page"
        : meta.kind === "registration_form"
          ? "registration form"
          : "campaign";

  switch (entry.action) {
    case "plan.create":
      return "Jordan Miller created an event brief";
    case "plan.save":
      return "Jordan Miller updated channel budgets";
    case "plan.edit":
      return "Jordan Miller edited the event brief";
    case "plan.approve":
      return "Jordan Miller approved the channel strategy";
    case "plan.reopen":
      return "Jordan Miller reopened the strategy";
    case "assets.generate":
      return `Jordan Miller generated ${String(meta.count ?? "")} campaign drafts`.trim();
    case "asset.edit":
      return `Jordan Miller edited the ${target}`;
    case "asset.regenerate":
      return `Jordan Miller regenerated ${target}`;
    case "asset.approve":
      return `Jordan Miller approved the ${target}`;
    case "campaign.launch":
      return "Jordan Miller launched the campaign";
    default:
      return entry.action;
  }
}

function dateGroupLabel(iso: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const today = fmt.format(new Date());
  const d = fmt.format(new Date(iso));
  return d === today ? "TODAY" : d.toUpperCase();
}

export function ActivityView({ items }: { items: ActivityItem[] }) {
  const [search, setSearch] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const campaignOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      map.set(item.campaign_id, item.campaign_title);
    }
    return Array.from(map.entries());
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (campaignFilter !== "all" && item.campaign_id !== campaignFilter) {
        return false;
      }
      if (actionFilter !== "all" && !item.action.startsWith(actionFilter)) {
        return false;
      }
      if (!q) return true;
      return (describeActivity(item) + " " + item.campaign_title)
        .toLowerCase()
        .includes(q);
    });
  }, [items, search, campaignFilter, actionFilter]);

  const grouped = useMemo(() => {
    const groups = new Map<string, ActivityItem[]>();
    for (const item of filtered) {
      const key = dateGroupLabel(item.created_at);
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [filtered]);

  return (
    <>
      <div className="breadcrumb">
        <Link href="/">Workspace</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span className="text-foreground">Activity</span>
      </div>

      <div className="page-header">
        <div>
          <h1>Activity history</h1>
          <p>A complete record of campaign decisions and changes.</p>
        </div>
      </div>

      <div className="panel">
        <div className="toolbar">
          <div className="input-icon-wrap w-64">
            <Search size={14} className="input-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search activity"
              placeholder="Search activity..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 py-1.5 text-xs"
            />
          </div>
          <div className="toolbar-controls">
            <select
              aria-label="Filter by campaign"
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="w-auto py-1.5 text-xs"
            >
              <option value="all">All campaigns</option>
              {campaignOptions.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by action type"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-auto py-1.5 text-xs"
            >
              <option value="all">All actions</option>
              <option value="plan">Strategy & brief</option>
              <option value="asset">Asset edits & approvals</option>
              <option value="campaign">Launches</option>
            </select>
          </div>
        </div>

        {grouped.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No activity matches your filters
            </p>
            <p className="mt-1 text-xs text-muted">
              Changes to briefs, budgets, assets, and launches appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 border-t border-border p-5 sm:p-6">
            {grouped.map(([groupDate, entries]) => (
              <div key={groupDate}>
                <p className="mb-3 text-[11px] font-semibold tracking-wider text-muted">
                  {groupDate}
                </p>
                <div className="activity-timeline">
                  {entries.map((entry) => {
                    const isLaunch = entry.action === "campaign.launch";
                    const isApprove = entry.action.includes("approve");
                    const Icon = isLaunch
                      ? Rocket
                      : isApprove
                        ? CheckCircle2
                        : entry.action.startsWith("assets")
                          ? Sparkles
                          : FileText;
                    const meta = entry.metadata ?? {};
                    const isOpen = expandedId === entry.id;
                    return (
                      <div key={entry.id} className="activity-node">
                        <span
                          className={
                            isLaunch || isApprove
                              ? "activity-dot sage"
                              : "activity-dot"
                          }
                        >
                          <Icon size={12} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-foreground">
                              {describeActivity(entry)}
                            </p>
                            <span className="text-xs text-muted">
                              {displayDate(entry.created_at)}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted">
                            <Link
                              href={"/campaigns/" + entry.campaign_id}
                              className="font-medium text-foreground hover:underline"
                            >
                              {entry.campaign_title}
                            </Link>
                            {typeof meta.revision === "number" && (
                              <span>Revision {meta.revision}</span>
                            )}
                            {typeof meta.version === "number" && (
                              <span>Plan v{meta.version}</span>
                            )}
                            {Object.keys(meta).length > 0 && (
                              <button
                                type="button"
                                className="quiet min-h-0 px-1.5 py-0.5 text-xs text-muted"
                                onClick={() =>
                                  setExpandedId(isOpen ? null : entry.id)
                                }
                              >
                                Details{" "}
                                <ChevronDown
                                  size={12}
                                  className={isOpen ? "rotate-180" : ""}
                                />
                              </button>
                            )}
                          </div>
                          {isOpen && (
                            <div className="mt-2 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted">
                              {Object.entries(meta).map(([k, v]) => (
                                <span key={k} className="mr-4 inline-block">
                                  <strong className="text-foreground">
                                    {k}:
                                  </strong>{" "}
                                  {String(v)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
