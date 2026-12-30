import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, FileText, Info } from "@/app/icons";
import {
  briefSchema,
  eastern,
  events,
  type Campaign,
  type Brief,
} from "@/lib/planning";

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

const eventArt = {
  Webinar: "webinar",
  "Open house": "house",
  "Information session": "session",
  "Campus tour": "tour",
};
export function BriefForm({
  campaign,
  submit,
  cancel,
}: {
  campaign?: Campaign;
  submit: (brief: Brief, saveDraft: boolean) => void;
  cancel: () => void;
}) {
  const sampleRequested = useSearchParams().get("sample") === "1";
  const {
    control,
    register,
    reset,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<Brief>({
    resolver: zodResolver(briefSchema),
    defaultValues: campaign
      ? { ...campaign, event_at: eastern(campaign.event_at) }
      : sampleRequested
        ? sample()
        : { event_type: "Webinar" },
  });
  const selectedType = useWatch({ control, name: "event_type" });
  const message = (field: keyof Brief) =>
    errors[field] && <small role="alert">{errors[field]?.message}</small>;
  return (
    <form
      id="campaign-brief"
      onSubmit={handleSubmit((brief, e) =>
        submit(
          brief,
          (e?.nativeEvent as SubmitEvent)?.submitter?.id === "save-brief",
        ),
      )}
      className="columns brief"
    >
      <div className="fields">
        <div className="listhead wide">
          <div>
            <span className="text-[11px] font-semibold tracking-wider text-accent">
              STEP 01
            </span>
            <h1 className="mt-0.5 text-lg">Let&apos;s plan your event.</h1>
            <p className="text-xs text-muted">
              Tell us about your event and we&apos;ll build a channel strategy.
            </p>
          </div>
          <button
            type="button"
            className="quiet"
            onClick={() => reset(sample())}
          >
            <FileText size={14} />
            Use sample brief
          </button>
        </div>

        <div className="wide grid gap-2">
          <span className="text-sm font-medium text-foreground">
            Event type
          </span>
          <div className="event-tiles">
            {events.map((ev) => {
              const isSelected = selectedType === ev;
              return (
                <button
                  key={ev}
                  aria-pressed={isSelected}
                  type="button"
                  className={isSelected ? "event-tile selected" : "event-tile"}
                  onClick={() =>
                    setValue("event_type", ev, { shouldValidate: true })
                  }
                >
                  <span
                    aria-hidden
                    className="event-art"
                    style={{
                      backgroundImage: "url(/art/" + eventArt[ev] + ".webp)",
                    }}
                  />
                  <span>{ev}</span>
                </button>
              );
            })}
          </div>
        </div>

        <label>
          Program
          <input required placeholder="Online MBA" {...register("program")} />
          {message("program")}
        </label>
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
        <Controller
          control={control}
          name="event_at"
          render={({ field }) => {
            const [date = "", time = ""] = (field.value ?? "").split("T");
            return (
              <div className="event-date">
                <label>
                  Event date
                  <input
                    ref={field.ref}
                    required
                    type="date"
                    value={date}
                    onBlur={field.onBlur}
                    onChange={(e) =>
                      field.onChange(e.target.value + "T" + time)
                    }
                  />
                </label>
                <label>
                  Time (ET)
                  <input
                    required
                    type="time"
                    value={time}
                    onBlur={field.onBlur}
                    onChange={(e) =>
                      field.onChange(date + "T" + e.target.value)
                    }
                  />
                </label>
                {message("event_at")}
              </div>
            );
          }}
        />
        <label>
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
        <div className="targets-art" aria-hidden />
        <h2>Campaign targets</h2>
        <label>
          Registration goal
          <span className="unit-input">
            <input
              type="number"
              min="1"
              required
              placeholder="200"
              {...register("goal", { valueAsNumber: true })}
            />
            <span>registrations</span>
          </span>
          {message("goal")}
        </label>
        <label>
          Paid advertising budget
          <span className="unit-input">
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
            <span>USD</span>
          </span>
          {message("budget_cents")}
        </label>
        <p className="budget-tip">
          <Info size={15} />
          Budget will be distributed across recommended channels.
        </p>
      </aside>
      <div className="brief-actions">
        {campaign ? (
          <button className="quiet" type="button" onClick={cancel}>
            Cancel
          </button>
        ) : (
          <Link href="/campaigns">Cancel</Link>
        )}
        <button className="primary">
          {campaign ? "Update recommendations" : "Generate strategy"}
          <ArrowRight size={16} />
        </button>
      </div>
    </form>
  );
}
