/**
 * Education Grower Association (EGA) scholarship exam — hard-coded on
 * purpose. These two events are seeded by backend migration 0027 with the
 * fixed ids below; fee, bKash/Nagad numbers and on/off still come from the
 * backend (admin event form), everything else lives here.
 */
export const EGA = {
  name: "Education Grower Association",
  shortName: "EGA",
  tagline: "Touch the Dream",
  examTitle: "Fifth Scholarship Examination",
  examTitleBn: "পঞ্চম বৃত্তি পরীক্ষা",
  logo: "/ega/ega-logo.jpg",
  venue: "Hazi Abdul Mozid Residential College Yard",
  classes: [
    { key: "9", label: "Class 9", labelBn: "নবম শ্রেণি", eventId: "e6a00000-0000-4000-8000-000000000009" },
    { key: "10", label: "Class 10", labelBn: "দশম শ্রেণি", eventId: "e6a00000-0000-4000-8000-000000000010" },
  ],
} as const;

export type EgaClassKey = (typeof EGA.classes)[number]["key"];

export function egaClass(key: string | null | undefined) {
  return EGA.classes.find((c) => c.key === key) ?? null;
}

export function isEgaEvent(eventId: string) {
  return EGA.classes.some((c) => c.eventId === eventId);
}
