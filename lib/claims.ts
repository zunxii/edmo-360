// Match concrete English promises, while allowing neutral discussion of admissions
// requirements, salaries, and job placement. Run the same rules on every surface.
const admissionPatterns = [
  /\b(?:guarantee[ds]?|promise[ds]?) (?:that )?(?:you |we )?will get in\b/,
  /\b(?:admissions?|acceptance) (?:rate )?(?:of |is )?100%(?!\d)/,
  /\b(?:you are|you re|everyone is) (?:already |automatically )?(?:accepted|admitted)\b/,
  /\b(?:guarantee[ds]?|promise[ds]?|assured|automatic|instant|100%) (?:of |you |your |an? ){0,3}(?:admissions?|acceptance|entry|enrollment|place in the program)\b/,
  /\b(?:admissions?|acceptance|entry|enrollment) (?:(?:is|are|will be|100%) )*(?:guarantee[ds]?|assured|automatic|certain|promised)\b/,
  /\b(?:will|shall|guaranteed to) (?:be|get) (?:automatically )?(?:admitted|accepted|enrolled)\b/,
  /\b(?:will|shall) (?:admit|accept|enroll) you\b/,
  /\b(?:will|guaranteed to) (?:gain|get|receive|secure) (?:admission|acceptance|a place in the program)\b/,
  /\b(?:everyone|every applicant|all applicants) (?:gets?|is|are) (?:accepted|admitted|in)\b/,
];
const outcomePatterns = [
  /\b(?:guarantee[ds]?|promise[ds]?) (?:of )?(?:career |financial |positive |successful )?(?:success|results?|outcomes?|graduation)\b/,
  /\b(?:success|results?|outcomes?|graduation) (?:is |are )?(?:guarantee[ds]?|assured)\b/,
  /\b(?:will|guaranteed to) (?:get|receive|earn) (?:a )?(?:raise|degree|diploma|pay rise|job offer)\b/,
  /\b(?:guarantee[ds]?|promise[ds]?|assured|100%) (?:(?:of|you|your|an?|full time|high paying|paid|six figure) ){0,4}(?:jobs?|placement|career|salary|promotion|hired|employment|degree|internship|scholarship)\b/,
  /\b(?:jobs?|placement|salary|career|employment|degree|promotion|internship|scholarship) (?:(?:is|are|will be|100%) )*(?:guarantee[ds]?|assured|certain|promised)\b/,
  /\b(?:will|guaranteed to) (?:get|be) (?:you )?(?:hired|employed|promoted|placed)\b/,
  /\b(?:will|guaranteed to) (?:get|land|secure|receive|find) (?:you )?(?:a |an |your )?(?:full time |high paying |paid )?(?:job|promotion|internship|scholarship|employment)\b/,
  /\b(?:will|guaranteed to) (?:earn|make|receive|double|increase|boost) (?:you |your |a |at least |over |more than |up to )*(?:six figures?|[0-9]+|higher salary|salary|income|pay)\b/,
  /\b(?:will|guaranteed to) (?:graduate|pass the exam)\b/,
];

export function findProhibitedClaims(text: string): string[] {
  const normalized = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/['’]ll\b/g, " will")
    .replace(/[^a-z0-9%]+/g, " ")
    // Remove the negated verb only, so a second promise in the same copy is still checked.
    .replace(
      /\b(?:no|never|cannot|can t|do not|does not|don t|doesn t|not) (?:guarantee[ds]?|promise[ds]?)\b/g,
      " ",
    )
    .trim();
  const found: string[] = [];
  if (admissionPatterns.some((pattern) => pattern.test(normalized)))
    found.push("admission guarantee");
  if (outcomePatterns.some((pattern) => pattern.test(normalized)))
    found.push("career or outcome guarantee");
  return found;
}
