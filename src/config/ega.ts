/**
 * Education Grower Association (EGA) scholarship exam — hard-coded on
 * purpose. These two events are seeded by backend migration 0027 with the
 * fixed ids below; fee, bKash/Nagad numbers and on/off still come from the
 * backend (admin event form), everything else lives here.
 */
export const EGA = {
  name: "Education Grower Association",
  shortName: "EGA",
  /** Always shown with the name: the exam is run on Shikhor. */
  byline: "by Shikhor",
  tagline: "Touch the Dream",
  examTitle: "Fifth Scholarship Examination",
  examTitleBn: "পঞ্চম বৃত্তি পরীক্ষা",
  logo: "/ega/ega-logo.jpg",
  venue: "Hazi Abdul Mozid Residential College Yard",
  // Shown on the banner; the admit card prints the event's own date text (English).
  examDateBn: "২১ জানুয়ারি ২০২৭ (সম্ভাব্য)",
  registrationDeadlineBn: "২৫ ডিসেম্বর ২০২৬",
  syllabus: {
    // Served from public/ with a Content-Disposition: attachment header (next.config.mjs),
    // so the click saves the file under fileName instead of opening a viewer.
    href: "/downloads/ega-5th-scholarship-syllabus.pdf",
    fileName: "৫ম বৃত্তি পরীক্ষার সিলেবাস.pdf",
    format: [
      { label: "ধরন", value: "MCQ" },
      { label: "প্রশ্ন", value: "৫০টি" },
      { label: "পূর্ণমান", value: "৫০" },
      { label: "সময়", value: "৫০ মিনিট" },
    ],
    subjects: [
      { name: "বাংলা", detail: "সাহিত্য ও ব্যাকরণ", marks: 8 },
      { name: "ইংরেজি", detail: "Grammar & Vocabulary", marks: 10 },
      { name: "গণিত ও মানসিক দক্ষতা", detail: "সাধারণ গণিত ১০ + মানসিক দক্ষতা ৫", marks: 15 },
      { name: "বিজ্ঞান", detail: "পদার্থ, রসায়ন ও জীববিজ্ঞান", marks: 10 },
      { name: "সাধারণ জ্ঞান", detail: "বাংলাদেশ, স্থানীয় ও আন্তর্জাতিক", marks: 7 },
    ],
  },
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
