import { Landmark } from "@/app/icons";
import {
  type AdContent,
  type CampaignAsset,
  type LandingPageContent,
  type RegistrationFormContent,
} from "@/lib/assets";
import { displayDate, type Campaign } from "@/lib/planning";

export function AssetPreview({
  asset,
  campaign,
  deviceMode,
}: {
  asset: CampaignAsset;
  campaign: Campaign;
  deviceMode: "desktop" | "mobile";
}) {
  if (asset.kind === "ad") {
    const ad = asset.content as AdContent;
    if (asset.channel === "Google Search") {
      return (
        <div className="search-stage">
          <div className="search-result">
            <div className="flex items-center gap-4">
              <Landmark size={48} />
              <div>
                <strong>Connected University</strong>
                <p>
                  www.example.edu/
                  {campaign.program.toLowerCase().replace(/\s+/g, "-")}
                </p>
              </div>
            </div>
            <h3>{ad.headline || "Untitled headline"}</h3>
            <p className="mt-1 text-sm text-muted">
              {ad.description || "No description provided."}
            </p>
            <p className="mt-2 text-xs">{ad.cta}</p>
          </div>
        </div>
      );
    }
    return (
      <div className="preview-box">
        <p className="preview-meta">
          {asset.channel} · Variant {ad.variant + 1}
        </p>
        <h3>{ad.headline || "Untitled headline"}</h3>
        <p>{ad.description || "No description provided."}</p>
        <span className="preview-cta">{ad.cta || "Call to action"}</span>
      </div>
    );
  }
  if (asset.kind === "landing_page") {
    const lp = asset.content as LandingPageContent;
    return (
      <div
        className={
          deviceMode === "mobile"
            ? "browser-frame mx-auto max-w-[360px]"
            : "browser-frame"
        }
      >
        <div className="browser-chrome">
          <div className="browser-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span>
            events.example.edu/
            {campaign.program.toLowerCase().replace(/\s+/g, "-")}
          </span>
          <span />
        </div>
        <div className="landing-brand">
          <Landmark />
          Connected University
        </div>
        <div className="landing-hero">
          <div className="grid gap-4">
            <span className="text-[11px] font-semibold tracking-wider text-accent">
              {campaign.event_type.toUpperCase()}
            </span>
            <h3 className="text-2xl font-semibold tracking-tight text-foreground">
              {lp.hero_headline || "Untitled hero headline"}
            </h3>
            <p className="text-sm text-muted">
              {lp.hero_subheadline || "No subheadline provided."}
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-medium text-foreground">
              <span>{displayDate(campaign.event_at)}</span>
              <span>·</span>
              <span>{campaign.event_type}</span>
            </div>
            <span className="preview-cta w-fit">
              {lp.cta_label || "Register"}
            </span>
          </div>
          <div
            className="landing-photo"
            role="img"
            aria-label="Arched university entrance"
          />
        </div>
        <div className="landing-highlights">
          <p className="mb-2 text-xs font-semibold text-foreground">
            What you&apos;ll learn
          </p>
          <ul className="preview-list">
            {lp.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </div>
      </div>
    );
  }
  const form = asset.content as RegistrationFormContent;
  return (
    <div className="preview-box">
      <p className="preview-meta">
        Connected University · Registration Form (Variant {form.variant + 1})
      </p>
      <h3>{form.form_title || "Untitled form"}</h3>
      <div className="preview-fields">
        {form.fields.map((f) => (
          <div key={f.name} className="preview-field">
            <span>
              {f.label}
              {f.required ? " *" : ""}
            </span>
            <span className="preview-type">{f.type}</span>
          </div>
        ))}
      </div>
      {form.email_consent_visible ? (
        <label className="consent-preview rounded-lg border border-accent/30 bg-apricot/60 p-3">
          <input
            type="checkbox"
            readOnly
            checked={form.email_consent_default_checked}
          />
          <span>{form.email_consent_label || "Missing consent label"}</span>
        </label>
      ) : (
        <p role="alert">Email consent checkbox is hidden.</p>
      )}
      <span className="preview-cta">{form.submit_label || "Submit"}</span>
    </div>
  );
}
