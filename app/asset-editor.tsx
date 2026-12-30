import {
  CHANNEL_LIMITS,
  type AdContent,
  type AssetContent,
  type CampaignAsset,
  type LandingPageContent,
  type RegistrationFormContent,
} from "@/lib/assets";

function CharCount({ value, max }: { value: string; max: number }) {
  const len = value.trim().length;
  const over = len > max;
  return (
    <span className={over ? "charcount over" : "charcount"}>
      {len} / {max}
    </span>
  );
}

export function AssetEditor({
  asset,
  draft,
  onChange,
}: {
  asset: CampaignAsset;
  draft: AssetContent;
  onChange: (next: AssetContent) => void;
}) {
  if (asset.kind === "ad") {
    const ad = draft as AdContent;
    const limits =
      (asset.channel && CHANNEL_LIMITS[asset.channel]) ||
      CHANNEL_LIMITS["Meta Ads"];
    return (
      <div className="asset-form">
        <label>
          <span className="label-row">
            <span>Headline</span>
            <CharCount value={ad.headline} max={limits.headline} />
          </span>
          <input
            value={ad.headline}
            onChange={(e) => onChange({ ...ad, headline: e.target.value })}
          />
        </label>
        <label>
          <span className="label-row">
            <span>Description</span>
            <CharCount value={ad.description} max={limits.description} />
          </span>
          <textarea
            rows={3}
            value={ad.description}
            onChange={(e) => onChange({ ...ad, description: e.target.value })}
          />
        </label>
        <label>
          <span className="label-row">
            <span>Call to action</span>
            <CharCount value={ad.cta} max={limits.cta} />
          </span>
          <input
            value={ad.cta}
            onChange={(e) => onChange({ ...ad, cta: e.target.value })}
          />
        </label>
      </div>
    );
  }

  if (asset.kind === "landing_page") {
    const lp = draft as LandingPageContent;
    return (
      <div className="asset-form">
        <label>
          <span className="label-row">
            <span>Hero headline</span>
            <CharCount value={lp.hero_headline} max={160} />
          </span>
          <input
            value={lp.hero_headline}
            onChange={(e) => onChange({ ...lp, hero_headline: e.target.value })}
          />
        </label>
        <label>
          <span className="label-row">
            <span>Hero subheadline</span>
            <CharCount value={lp.hero_subheadline} max={320} />
          </span>
          <textarea
            rows={3}
            value={lp.hero_subheadline}
            onChange={(e) =>
              onChange({ ...lp, hero_subheadline: e.target.value })
            }
          />
        </label>
        <label>
          <span>Event highlights (one per line)</span>
          <textarea
            rows={3}
            value={lp.highlights.join("\n")}
            onChange={(e) =>
              onChange({
                ...lp,
                highlights: e.target.value.split("\n"),
              })
            }
          />
        </label>
        <label>
          <span className="label-row">
            <span>Button label</span>
            <CharCount value={lp.cta_label} max={60} />
          </span>
          <input
            value={lp.cta_label}
            onChange={(e) => onChange({ ...lp, cta_label: e.target.value })}
          />
        </label>
      </div>
    );
  }

  const form = draft as RegistrationFormContent;
  return (
    <div className="asset-form">
      <label>
        <span className="label-row">
          <span>Form title</span>
          <CharCount value={form.form_title} max={160} />
        </span>
        <input
          value={form.form_title}
          onChange={(e) => onChange({ ...form, form_title: e.target.value })}
        />
      </label>
      <label>
        <span className="label-row">
          <span>Submit button label</span>
          <CharCount value={form.submit_label} max={60} />
        </span>
        <input
          value={form.submit_label}
          onChange={(e) => onChange({ ...form, submit_label: e.target.value })}
        />
      </label>
      <label>
        <span className="label-row">
          <span>Email consent label</span>
          <CharCount value={form.email_consent_label} max={240} />
        </span>
        <textarea
          rows={2}
          value={form.email_consent_label}
          onChange={(e) =>
            onChange({ ...form, email_consent_label: e.target.value })
          }
        />
      </label>
      <div className="checkbox-group rounded-lg border border-accent/30 bg-apricot/40 p-3">
        <label className="inline-check">
          <input
            type="checkbox"
            checked={form.email_consent_visible}
            onChange={(e) =>
              onChange({ ...form, email_consent_visible: e.target.checked })
            }
          />
          <span>Show email consent checkbox on form (required)</span>
        </label>
        <label className="inline-check">
          <input
            type="checkbox"
            checked={form.email_consent_default_checked}
            onChange={(e) =>
              onChange({
                ...form,
                email_consent_default_checked: e.target.checked,
              })
            }
          />
          <span>Pre-check email consent by default (non-compliant)</span>
        </label>
      </div>
    </div>
  );
}
