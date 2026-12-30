import { it, expect } from "vitest";
import { findProhibitedClaims } from "../lib/claims";
import { validateAssetCompliance } from "../lib/assets";
import {
  generateLandingPageAsset,
  generateRegistrationFormAsset,
} from "../lib/templates";
import { brief } from "./fixtures";

it.each([
  "You will be admitted.",
  "You'll get accepted!",
  "We will admit you.",
  "You are guaranteed admission.",
  "Admission is 100% guaranteed.",
  "All applicants are accepted.",
  "AUTOMATIC\nACCEPTANCE",
  "You will secure admission.",
  "You’re automatically admitted!",
  "Acceptance rate of 100%",
  "A guarantee of admission.",
])("flags an admission promise: %s", (text) =>
  expect(findProhibitedClaims(text)).toContain("admission guarantee"),
);
it.each([
  "You are guaranteed a job.",
  "You will earn a six-figure salary.",
  "You’ll make $100,000.",
  "A job is guaranteed.",
  "This course will get you hired.",
  "You will land a full-time job.",
  "100% job placement",
  "We guarantee you a paid internship.",
  "Guaranteed outcomes.",
  "You will receive a raise.",
  "We cannot guarantee admission, but we promise job placement.",
])("flags a promised outcome: %s", (text) =>
  expect(findProhibitedClaims(text)).toContain("career or outcome guarantee"),
);
it.each([
  "Learn about admissions and job placement services.",
  "No guarantee of admission.",
  "We cannot guarantee admission or employment.",
  "We don’t guarantee job placement.",
  "Admission is not guaranteed.",
  "Discuss typical salaries with faculty.",
  "You will receive an email confirmation.",
])("allows neutral copy: %s", (text) =>
  expect(findProhibitedClaims(text)).toEqual([]),
);
it("checks landing page highlights", () => {
  const page = generateLandingPageAsset(brief);
  page.highlights.push("You will be admitted.");
  expect(validateAssetCompliance("landing_page", null, page).join()).toContain(
    "admission guarantee",
  );
});
it("checks labels in the registration form", () => {
  const form = generateRegistrationFormAsset(brief);
  form.fields[0].label = "You are guaranteed a job.";
  expect(
    validateAssetCompliance("registration_form", null, form).join(),
  ).toContain("outcome guarantee");
});
