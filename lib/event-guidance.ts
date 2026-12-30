import type { Brief } from "./planning";

// Order of paid allocations is Meta, Search, LinkedIn, retargeting.
const profiles = {
  Webinar: {
    weights: [40, 35, 15, 10],
    focus: "Compare study formats and ask questions live.",
    highlights: [
      "A live program walkthrough",
      "How classes fit into your week",
      "Questions for the admissions team",
    ],
    outreach: "Use a short invitation to reach people who can attend online.",
    followUp:
      "Send the webinar details and a reminder before the live session.",
    share:
      "Give alumni a webinar invitation to share with prospective students.",
  },
  "Open house": {
    weights: [45, 30, 10, 15],
    focus: "Meet faculty and explore campus resources.",
    highlights: [
      "Meet the faculty",
      "Explore campus spaces and student services",
      "Ask about applications and financial aid",
    ],
    outreach:
      "Show campus life to local students and families planning a visit.",
    followUp:
      "Share open house details so interested visitors can plan their day.",
    share:
      "Invite current students to share the open house with their families.",
  },
  "Campus tour": {
    weights: [50, 30, 5, 15],
    focus: "See classrooms and student spaces in person.",
    highlights: [
      "A guided campus walk",
      "Classrooms and student spaces",
      "Questions about life on campus",
    ],
    outreach: "Reach nearby families comparing campuses for a visit.",
    followUp:
      "Send visit details to students who requested campus information.",
    share: "Ask student ambassadors to share their favorite stops on the tour.",
  },
  "Information session": {
    weights: [30, 45, 10, 15],
    focus: "Review application steps and key dates.",
    highlights: [
      "Program requirements",
      "Application deadlines and documents",
      "Time for admissions questions",
    ],
    outreach: "Reach prospective applicants as they compare study options.",
    followUp: "Invite opted-in contacts to bring questions about requirements.",
    share: "Share an invitation with students who know prospective applicants.",
  },
} satisfies Record<
  Brief["event_type"],
  {
    weights: [number, number, number, number];
    focus: string;
    highlights: string[];
    outreach: string;
    followUp: string;
    share: string;
  }
>;

export function eventGuidance(brief: Brief) {
  const profile = profiles[brief.event_type];
  const professional =
    /\b(professionals?|working|executives?|career|mba)\b/i.test(
      brief.program + " " + brief.audience,
    );
  const onlineProfessional =
    professional &&
    ["Webinar", "Information session"].includes(brief.event_type);
  return {
    ...profile,
    professional,
    weights: onlineProfessional ? [30, 30, 30, 10] : profile.weights,
  };
}
