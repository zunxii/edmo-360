import { eventGuidance } from "./event-guidance";
import type {
  AdContent,
  LandingPageContent,
  RegistrationFormContent,
} from "./assets";
import { displayDate, type Brief } from "./planning";

function fit(value: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  const prefix = trimmed.slice(0, max - 1);
  const space = prefix.lastIndexOf(" ");
  return (space > max * 0.65 ? prefix.slice(0, space) : prefix).trimEnd() + "…";
}

export function generateAdAsset(
  brief: Brief,
  channel: string,
  variant = 0,
): AdContent {
  const v = ((variant % 3) + 3) % 3;
  const dateLabel = displayDate(brief.event_at);
  const program = brief.program.trim();
  const eventType = brief.event_type.toLowerCase();
  const { focus } = eventGuidance(brief);

  if (channel === "Google Search") {
    const headlines = [
      fit(`${program} ${brief.event_type}`, 30),
      fit(`Connected U: ${program}`, 30),
      fit(`Explore ${program}`, 30),
    ];
    const descriptions = [
      fit(`${focus} Join us on ${dateLabel}.`, 90),
      fit(
        `Learn about ${program} admissions, curriculum, and format at our live ${eventType}.`,
        90,
      ),
      fit(
        `Designed for ${brief.audience.toLowerCase()}. Reserve your spot for ${program}.`,
        90,
      ),
    ];
    const ctas = ["Register now", "Save your seat", "Learn more"];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ctas[v],
    };
  }

  if (channel === "Meta Ads") {
    const headlines = [
      fit(`${brief.title} · ${dateLabel}`, 60),
      fit(`Inside Connected University’s ${program}`, 60),
      fit(`Live ${brief.event_type}: ${program}`, 60),
    ];
    const descriptions = [
      fit(
        `Thinking about ${program}? ${focus} Join our ${eventType} for ${brief.audience.toLowerCase()}.`,
        150,
      ),
      fit(
        `Get clear answers on curriculum, pacing, and application steps for ${program} on ${dateLabel}.`,
        150,
      ),
      fit(
        `Hear directly from Connected University faculty and explore whether ${program} fits your goals.`,
        150,
      ),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ["Register now", "Save a seat", "RSVP today"][v],
    };
  }

  if (channel === "LinkedIn") {
    const headlines = [
      fit(`${program} ${brief.event_type} for ${brief.audience}`, 70),
      fit(`Connected University: ${brief.title}`, 70),
      fit(`Advance your study in ${program}`, 70),
    ];
    const descriptions = [
      fit(
        `Join Connected University on ${dateLabel} to review ${program} coursework, faculty expectations, and admissions timelines.`,
        180,
      ),
      fit(
        `Built for ${brief.audience.toLowerCase()}. Attend our ${eventType} to ask faculty and advisors your questions live.`,
        180,
      ),
      fit(`${focus} Ask how the ${program} schedule fits your goals.`, 180),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ["Register", "Attend event", "Learn more"][v],
    };
  }

  if (channel === "Retargeting") {
    const headlines = [
      fit(`Still considering ${program}?`, 60),
      fit(`Don’t miss: ${brief.title}`, 60),
      fit(`Questions about ${program}?`, 60),
    ];
    const descriptions = [
      fit(
        `Reserve your seat for our ${eventType} on ${dateLabel} and get your questions answered live.`,
        140,
      ),
      fit(
        `You explored ${program} recently. Join Connected University faculty for a closer look on ${dateLabel}.`,
        140,
      ),
      fit(
        `Still comparing programs? ${focus} Join our ${program} ${eventType}.`,
        140,
      ),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: ["Complete RSVP", "Reserve seat", "Join session"][v],
    };
  }

  if (channel === "Email") {
    const headlines = [
      fit(`You’re invited: ${brief.title} (${dateLabel})`, 90),
      fit(`Join our upcoming ${program} ${eventType}`, 90),
      fit(
        `Save your spot for Connected University’s ${program} ${eventType}`,
        90,
      ),
    ];
    const descriptions = [
      fit(
        `Join Connected University faculty and admissions advisors on ${dateLabel} to learn about ${program}, application timelines, and student support.`,
        240,
      ),
      fit(
        `We’re hosting a live ${eventType} for ${brief.audience.toLowerCase()} interested in ${program}. Bring your questions for our Q&A.`,
        240,
      ),
      fit(
        `Explore ${program} curriculum details, financial aid resources, and upcoming cohort dates during this interactive session.`,
        240,
      ),
    ];
    return {
      variant: v,
      headline: headlines[v],
      description: descriptions[v],
      cta: [
        "Register for the event",
        "Confirm attendance",
        "Reserve your spot",
      ][v],
    };
  }

  // Organic social
  const headlines = [
    fit(`Join us for ${brief.title} on ${dateLabel}`, 90),
    fit(`Exploring ${program}? Meet us at our next ${eventType}`, 90),
    fit(`Connected University ${program} ${brief.event_type}`, 90),
  ];
  const descriptions = [
    fit(
      `Know someone considering ${program}? Share this ${eventType} with prospective students and alumni networks.`,
      240,
    ),
    fit(
      `Faculty and admissions staff will walk through ${program} highlights and answer live questions on ${dateLabel}.`,
      240,
    ),
    fit(
      `Share this ${eventType} with ${brief.audience.toLowerCase()} interested in ${program}.`,
      240,
    ),
  ];
  return {
    variant: v,
    headline: headlines[v],
    description: descriptions[v],
    cta: ["Register now", "Save the date", "Share & RSVP"][v],
  };
}

export function generateLandingPageAsset(
  brief: Brief,
  variant = 0,
): LandingPageContent {
  const v = ((variant % 3) + 3) % 3;
  const dateLabel = displayDate(brief.event_at);
  const headlines = [
    `${brief.title}`,
    `Explore ${brief.program} at Connected University`,
    `${brief.program}: Live ${brief.event_type}`,
  ];
  const subheadlines = [
    `Join Connected University faculty and admissions advisors on ${dateLabel} for a ${brief.event_type.toLowerCase()} tailored to ${brief.audience.toLowerCase()}.`,
    `Review curriculum structure, cohort expectations, and application timelines in a live session on ${dateLabel}.`,
    `Get practical answers about ${brief.program} admissions, pacing, and student resources directly from our team.`,
  ];
  const highlightSets = [
    eventGuidance(brief).highlights,
    [
      `Program overview designed for ${brief.audience.toLowerCase()}`,
      "Tuition, scholarship, and financial aid overview",
      "Interactive Q&A with Connected University admissions",
    ],
    [
      `Deep dive into ${brief.program} learning format`,
      "Step-by-step admissions checklist and key dates",
      "Direct conversation with program advisors",
    ],
  ];
  return {
    variant: v,
    hero_headline: fit(headlines[v], 160),
    hero_subheadline: fit(subheadlines[v], 320),
    highlights: highlightSets[v].map((text) => fit(text, 160)),
    cta_label: ["Reserve your seat", "Register for event", "RSVP now"][v],
  };
}

export function generateRegistrationFormAsset(
  brief: Brief,
  variant = 0,
): RegistrationFormContent {
  const v = ((variant % 3) + 3) % 3;
  const titles = [
    `Register for ${brief.title}`,
    `RSVP: ${brief.program} ${brief.event_type}`,
    `Save your seat · ${brief.program}`,
  ];
  const consentLabels = [
    "Yes, send me event reminders and Connected University program updates by email.",
    "I would like to receive email reminders for this event and future Connected University sessions.",
    "Opt in to Connected University email updates about this event and admissions deadlines.",
  ];
  return {
    variant: v,
    form_title: fit(titles[v], 160),
    submit_label: ["Complete registration", "Reserve seat", "Submit RSVP"][v],
    fields: [
      {
        name: "full_name",
        label: "Full name",
        type: "text",
        required: true,
      },
      {
        name: "email",
        label: "Email address",
        type: "email",
        required: true,
      },
      {
        name: "background",
        label: "Current role or academic background",
        type: "text",
        required: false,
      },
    ],
    email_consent_visible: true,
    email_consent_default_checked: false,
    email_consent_label: consentLabels[v],
  };
}
