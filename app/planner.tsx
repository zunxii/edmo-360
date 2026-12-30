"use client";
import Link from "next/link";
import { useState, useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Check, Edit3 } from "@/app/icons";
import { type Campaign, type Brief } from "@/lib/planning";
import { savePlan } from "./planning-actions";
import { AssetsAndLaunchPanel } from "./assets-panel";
import type { AuditEntry, CampaignAsset, LaunchSnapshot } from "@/lib/assets";
import { ActivityHistory } from "./activity-history";
import { BriefForm } from "./brief-form";
import { Strategy } from "./strategy";

function WorkflowStepper({
  step,
  launched = false,
}: {
  step: 1 | 2 | 3 | 4;
  launched?: boolean;
}) {
  const items = [
    { num: 1, label: "Event brief" },
    { num: 2, label: "Channel strategy" },
    { num: 3, label: "Review assets" },
    { num: 4, label: "Launch" },
  ] as const;
  return (
    <div
      className="workflow-stepper"
      data-step={step}
      aria-label="Campaign workflow progress"
    >
      {items.map((item, idx) => {
        const done = launched || item.num < step;
        const active = !launched && item.num === step;
        return (
          <div
            key={item.num}
            aria-current={active ? "step" : undefined}
            className="flex items-center gap-2"
          >
            {idx > 0 && <span className="stepper-sep" aria-hidden="true" />}
            <span
              className={
                done
                  ? "stepper-item done"
                  : active
                    ? "stepper-item active"
                    : "stepper-item"
              }
            >
              <span className="stepper-num" aria-hidden>
                {done ? <Check size={16} /> : `0${item.num}`}
              </span>
              <span>{item.label}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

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
  function submit(operation: string, brief?: Brief, saveDraft = false) {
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
        if (saveDraft) router.replace("/campaigns");
        else if (!c) router.replace("/campaigns/" + result.id);
        else {
          if (operation === "edit") setChoices([]);
          setEditing(false);
          setSaved(operation === "save");
        }
      } catch {
        setError(
          "Connection interrupted. Reload to check whether your changes were saved.",
        );
      }
    });
  }
  const locked = c?.status !== "recommendations_ready";
  const stepNumber: 1 | 2 | 3 | 4 =
    editing || !c
      ? 1
      : c.status === "recommendations_ready"
        ? 2
        : c.status === "in_review"
          ? 3
          : 4;
  const previousStep = useRef(stepNumber);
  useEffect(() => {
    if (previousStep.current !== stepNumber) {
      previousStep.current = stepNumber;
      window.scrollTo({ top: 0 });
    }
  }, [stepNumber]);
  return (
    <>
      <div className="breadcrumb">
        <Link href="/campaigns">Campaigns</Link> /{" "}
        {c && (
          <>
            <span className="truncate">{c.title}</span> /{" "}
          </>
        )}
        <strong>
          {editing
            ? c
              ? "Edit brief"
              : "New campaign"
            : stepNumber === 2
              ? "Strategy"
              : stepNumber === 3
                ? "Review assets"
                : "Launch"}
        </strong>
        {editing && (
          <button
            disabled={pending}
            form="campaign-brief"
            type="submit"
            id="save-brief"
            className="quiet ml-auto"
          >
            Save draft
          </button>
        )}
      </div>
      <WorkflowStepper step={stepNumber} launched={c?.status === "launched"} />
      {!editing && !locked && (
        <div className="heading">
          <div>
            <h1>Your channel strategy</h1>
            <p>
              Six recommended channels for your {c?.program}{" "}
              {c?.event_type.toLowerCase()}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a className="summary-jump" href="#plan-summary">
              Skip to summary
            </a>
            <button
              disabled={pending}
              className="quiet quiet-outline"
              onClick={() => {
                setEditing(true);
                setError("");
              }}
            >
              <Edit3 size={15} />
              Edit brief
            </button>
          </div>
        </div>
      )}
      {!locked || editing ? (
        <fieldset disabled={pending} aria-busy={pending}>
          {editing || !c ? (
            <BriefForm
              campaign={c}
              cancel={() => setEditing(false)}
              submit={(brief, draft) =>
                submit(c ? "edit" : "create", brief, draft)
              }
            />
          ) : (
            <Strategy
              campaign={c}
              choices={choices}
              saved={saved}
              submit={submit}
              onChange={(updated) => {
                setChoices(updated);
                setSaved(false);
                setError("");
              }}
            />
          )}
        </fieldset>
      ) : null}
      {(pending || error) && (
        <div className="notice" role={error ? "alert" : "status"}>
          {pending && <span className="spinner" />}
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
      {c && !editing && c.status === "recommendations_ready" && (
        <div className="mt-8">
          <ActivityHistory
            auditLogs={auditLogs}
            currentUserId={currentUserId}
          />
        </div>
      )}
    </>
  );
}
