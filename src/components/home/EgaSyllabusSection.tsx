import { EGA } from "@/config/ega";
import { SyllabusDownloadButton } from "@/components/ega/SyllabusDownloadButton";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const bn = (n: number) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

/**
 * EGA syllabus at a glance, right under the EGA banner: exam format, marks
 * per subject as bars, and a one-click download of the full syllabus PDF.
 */
export function EgaSyllabusSection() {
  const { syllabus } = EGA;
  const total = syllabus.subjects.reduce((sum, s) => sum + s.marks, 0);
  const max = Math.max(...syllabus.subjects.map((s) => s.marks));

  return (
    <section id="ega-syllabus" aria-labelledby="ega-syllabus-heading" className="relative overflow-hidden bg-olympiad-50">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-medal-500/10 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-16 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <div className="text-center lg:text-left">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-medal-700">সিলেবাস ও মানবন্টন</p>
          <h2 id="ega-syllabus-heading" className="mt-2 text-3xl font-extrabold tracking-tight text-olympiad-900 sm:text-4xl">
            {EGA.examTitleBn}
          </h2>
          <p className="mt-2 text-lg text-olympiad-700">নবম ও দশম শ্রেণি · বিজ্ঞান, মানবিক ও ব্যবসায় শিক্ষা</p>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {syllabus.format.map((f) => (
              <div key={f.label} className="rounded-2xl bg-white px-3 py-3 text-center shadow-sm ring-1 ring-olympiad-100">
                <dt className="text-xs font-medium text-olympiad-600">{f.label}</dt>
                <dd className="mt-0.5 text-lg font-bold text-olympiad-900">{f.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-7 flex flex-col items-center gap-2 lg:items-start">
            <SyllabusDownloadButton className="w-full sm:w-auto" label="পূর্ণাঙ্গ সিলেবাস ডাউনলোড" />
            <p className="text-xs text-olympiad-600">৩ পৃষ্ঠা · নবম ও দশম শ্রেণির বিষয়ভিত্তিক বিস্তারিত পাঠ্যসূচি</p>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 shadow-xl ring-1 ring-olympiad-100 sm:p-7">
          <div className="flex items-baseline justify-between">
            <h3 className="text-base font-bold text-olympiad-900">বিষয়ভিত্তিক নম্বর</h3>
            <span className="text-sm font-semibold text-medal-700">মোট {bn(total)}</span>
          </div>
          <ul className="mt-5 space-y-4">
            {syllabus.subjects.map((s) => (
              <li key={s.name}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0">
                    <span className="font-semibold text-olympiad-900">{s.name}</span>
                    <span className="ml-2 text-xs text-olympiad-600">{s.detail}</span>
                  </span>
                  <span className="shrink-0 text-sm font-bold text-olympiad-800">{bn(s.marks)}</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-olympiad-50">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-olympiad-700 to-medal-500"
                    style={{ width: `${(s.marks / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
