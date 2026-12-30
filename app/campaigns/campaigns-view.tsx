"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  LayoutGrid,
  List,
  Plus,
  Search,
  channelIcons,
} from "@/app/icons";
import {
  events,
  displayDate,
  money,
  recommend,
  summarize,
  type Campaign,
} from "@/lib/planning";
import { EventThumbnail } from "../shell";

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  recommendations_ready: "Plan ready",
  in_review: "In review",
  ready_to_launch: "Ready to launch",
  launched: "Launched",
};

type TabKey = "all" | "drafts" | "review" | "launched";

export function CampaignsView({ campaigns }: { campaigns: Campaign[] }) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<TabKey>("all");
  const [sortBy, setSortBy] = useState<"recent" | "date" | "budget">("recent");
  const [view, setView] = useState<"table" | "grid">("table");

  const [page, setPage] = useState(1);
  const [event, setEvent] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns
      .filter((c) => {
        if (
          tab === "drafts" &&
          !["draft", "recommendations_ready"].includes(c.status)
        ) {
          return false;
        }
        if (
          tab === "review" &&
          !["in_review", "ready_to_launch"].includes(c.status)
        ) {
          return false;
        }
        if (tab === "launched" && c.status !== "launched") return false;
        if (event && event !== c.event_type) return false;
        if (!q) return true;
        return (c.title + " " + c.program + " " + c.event_type)
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => {
        if (sortBy === "date") {
          return Date.parse(a.event_at) - Date.parse(b.event_at);
        }
        if (sortBy === "budget") {
          return b.budget_cents - a.budget_cents;
        }
        return 0;
      });
  }, [campaigns, search, tab, sortBy, event]);
  const pageSize = 7;
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filtered.length / pageSize)),
  );
  const start = (currentPage - 1) * pageSize;

  return (
    <>
      <div className="breadcrumb">
        <Link href="/">Workspace</Link>/
        <span className="text-foreground">Campaigns</span>
      </div>

      <div className="page-header">
        <div>
          <div className="flex items-center gap-2.5">
            <h1>Campaigns</h1>
            <span className="count-pill">{campaigns.length}</span>
          </div>
          <p>Plan, review and manage your admissions campaigns.</p>
        </div>
        <Link className="primary" href="/campaigns/new">
          <Plus size={16} />
          New campaign
        </Link>
      </div>

      <div className="campaigns-list">
        <div className="toolbar">
          <div
            className="toolbar-tabs"
            role="group"
            aria-label="Campaign status"
          >
            {(
              [
                ["all", "All campaigns"],
                ["drafts", "Drafts"],
                ["review", "In review"],
                ["launched", "Launched"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"

                aria-pressed={tab === key}
                className={tab === key ? "tab-btn active" : "tab-btn"}
                onClick={() => {
                  setPage(1);
                  setTab(key);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="toolbar-controls">
            <div className="input-icon-wrap w-56">
              <Search size={14} className="input-icon" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search campaigns"
                placeholder="Search campaigns..."
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                className="pl-8 py-1.5 text-xs"
              />
            </div>

            <select
              aria-label="Filter event type"
              value={event}
              onChange={(e) => {
                setEvent(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Filter</option>
              {events.map((ev) => (
                <option key={ev}>{ev}</option>
              ))}
            </select>
            <select
              aria-label="Sort campaigns"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "recent" | "date" | "budget")
              }
              className="w-auto py-1.5 text-xs"
            >
              <option value="recent">Sort</option>
              <option value="date">Event date</option>
              <option value="budget">Budget</option>
            </select>

            <div className="view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                aria-label="List view"
                aria-pressed={view === "table"}
                className={view === "table" ? "view-btn active" : "view-btn"}
                onClick={() => setView("table")}
              >
                <List size={14} />
              </button>
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={view === "grid" ? "view-btn active" : "view-btn"}
                onClick={() => setView("grid")}
              >
                <LayoutGrid size={14} />
              </button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              No matching campaigns
            </p>
            <p className="mt-1 text-xs text-muted">
              Try another search term or switch tabs.
            </p>
          </div>
        ) : view === "table" ? (
          <div className="table-scroll">
            <table className="campaigns-table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th>Channels</th>
                  <th>Paid budget</th>
                  <th>Est. registrations</th>
                  <th>Event date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(start, start + pageSize).map((c, index) => {
                  const selected = c.recommendations.filter((r) => r.selected);
                  const recs = recommend(c, c.recommendations);
                  const { estimate } = summarize(c, recs);
                  const pct = Math.min(
                    100,
                    Math.round((estimate / Math.max(1, c.goal)) * 100),
                  );
                  return (
                    <tr key={c.id} className="table-row-hover">
                      <td>
                        <Link
                          href={"/campaigns/" + c.id}
                          className="flex items-center gap-3"
                        >
                          <EventThumbnail
                            compact
                            index={index}
                            eventType={c.event_type}
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-foreground truncate">
                              {c.title}
                            </p>
                            <p className="text-xs text-muted truncate">
                              {c.program} · {c.event_type}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td>
                        <span className="status-badge">
                          <span className={`status-dot ${c.status}`} />
                          {STATUS_LABELS[c.status] ?? c.status}
                        </span>
                      </td>
                      <td>
                        <div className="channel-stack">
                          {selected.slice(0, 3).map((rec) => {
                            const Icon = channelIcons[rec.channel];
                            return (
                              <span
                                key={rec.channel}
                                className="channel-chip"
                                title={rec.channel}
                              >
                                <Icon size={12} />
                              </span>
                            );
                          })}
                          {selected.length > 3 && (
                            <span className="channel-more">
                              +{selected.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="font-medium text-foreground">
                        {money(c.budget_cents)}
                      </td>
                      <td>
                        <div className="grid gap-1">
                          <span className="text-xs font-medium text-foreground">
                            {estimate} / {c.goal}
                          </span>
                          <div className="mini-progress">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </td>
                      <td
                        className="text-xs text-muted"
                        title={displayDate(c.event_at)}
                      >
                        {displayDate(c.event_at)
                          .split(", ")
                          .slice(0, 2)
                          .join(", ")}
                      </td>
                      <td className="text-right">
                        <Link
                          href={"/campaigns/" + c.id}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-background"
                        >
                          Open <ArrowRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="pagination">
              Showing {start + 1}–{Math.min(start + pageSize, filtered.length)}{" "}
              of {filtered.length} campaigns{" "}
              <div>
                <button
                  className="quiet"
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ArrowRight className="rotate-180" size={14} />
                </button>
                {currentPage}
                <button
                  className="quiet"
                  aria-label="Next page"
                  disabled={start + pageSize >= filtered.length}
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 border-t border-border p-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c, index) => (
              <Link
                key={c.id}
                href={"/campaigns/" + c.id}
                className="grid gap-3 rounded-xl border border-border bg-background/50 p-4 transition-colors hover:bg-background"
              >
                <div className="flex items-start justify-between gap-2">
                  <EventThumbnail
                    compact
                    index={index}
                    eventType={c.event_type}
                  />
                  <span className="status-badge">
                    <span className={`status-dot ${c.status}`} />
                    {STATUS_LABELS[c.status] ?? c.status}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-foreground">{c.title}</p>
                  <p className="text-xs text-muted">
                    {c.program} · {displayDate(c.event_at)}
                  </p>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted">
                  <span>{money(c.budget_cents)}</span>
                  <span className="inline-flex items-center gap-1 text-foreground">
                    Open <ArrowRight size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
