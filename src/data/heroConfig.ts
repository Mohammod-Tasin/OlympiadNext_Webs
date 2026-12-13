export interface HeroEventConfig {
  /** Name of the featured olympiad/exam, e.g. "National Physics Olympiad 2026". */
  title: string;
  /** Pre-formatted date/time to display, e.g. "Sep 15, 2026 • 10:00 AM". */
  eventDate: string;
  /** The same date/time as `eventDate`, as an ISO 8601 string with an explicit
   * offset, so the countdown timer computes against an unambiguous instant. */
  eventDateISO: string;
  /** Short tagline shown under the title. */
  description: string;
  /** Path (local under /public, or a full URL) to the hero illustration. */
  image: string;
  /** Alt text for the hero illustration. */
  imageAlt: string;
  registerButtonText: string;
  detailsButtonText: string;
  /** Primary button label shown once the signed-in student is already
   * registered for this event (replaces `registerButtonText`). */
  enterButtonText: string;
  /** Where the primary/secondary buttons route to. */
  registerHref: string;
  detailsHref: string;
  /** Live event id from the events API, used to look up the caller's
   * registrations. Absent in the static fallback — there is no event to
   * enter, so the registered state never shows. */
  eventId?: string;
  /** The date is only approximate: show `eventDate` text, no countdown. */
  dateTentative?: boolean;
}

// Fallback used when the backend has no active event (or the request fails).
// The homepage prefers live data from `GET /api/client/events`; this object
// only fills the copy, date, image, and button links that the API does not
// provide (button text/hrefs), and stands in wholesale when there is no event.
export const heroConfig: HeroEventConfig = {
  title: "Math Academic Olympiad 2027",
  eventDate: "First week of February 2027 (tentative)",
  eventDateISO: "2027-02-04T10:00:00+06:00",
  dateTentative: true,
  description:
    "Shikhor's own academic olympiad. Take on challenging, curriculum-aligned math problems designed to sharpen real olympiad instincts. Registration details coming soon.",
  image: "/assets/landing_bg.svg",
  imageAlt: "Illustration of a student preparing for the National Math Olympiad",
  registerButtonText: "Register Now",
  detailsButtonText: "See Details",
  enterButtonText: "Enter Event",
  registerHref: "/register/terms",
  detailsHref: "/rules",
};
