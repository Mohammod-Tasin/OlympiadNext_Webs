import Image from "next/image";
import Link from "next/link";
import { EGA } from "@/config/ega";
import { SyllabusDownloadButton } from "@/components/ega/SyllabusDownloadButton";

/**
 * Featured homepage banner for the Education Grower Association scholarship
 * exam — the first thing on the page while its registration runs. Static on
 * purpose (src/config/ega.ts); whether registration is open, the fee and the
 * payment numbers are checked live on /register/ega.
 */
export function EgaScholarshipSection() {
  return (
    <section
      aria-labelledby="ega-heading"
      className="relative overflow-hidden bg-olympiad-900 text-white"
    >
      {/* Faint grid + gold glow: academic texture without an image download. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:32px_32px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-medal-500/20 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="text-center lg:text-left">
          <div className="flex flex-col items-center gap-4 lg:flex-row">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white p-1.5 shadow-lg ring-4 ring-medal-500/40">
              <Image src={EGA.logo} alt={`${EGA.name} logo`} width={72} height={72} className="h-full w-full object-contain" />
            </span>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-medal-500">{EGA.name}</p>
              <p className="text-sm italic text-olympiad-100/80">{EGA.tagline}</p>
            </div>
          </div>

          <h2 id="ega-heading" className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl">
            {EGA.examTitle}
          </h2>
          <p className="mt-2 text-xl text-olympiad-100">{EGA.examTitleBn} · শ্রেণি ৯ ও ১০</p>

          <ul className="mt-6 flex flex-wrap justify-center gap-2 text-sm lg:justify-start">
            <li className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15"><span className="text-medal-500">কেন্দ্র:</span> {EGA.venue}</li>
            <li className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15"><span className="text-medal-500">পরীক্ষা:</span> {EGA.examDateBn}</li>
            <li className="rounded-full bg-medal-500 px-3 py-1.5 font-semibold text-olympiad-900 shadow-sm">রেজিস্ট্রেশনের শেষ তারিখ: {EGA.registrationDeadlineBn}</li>
            <li className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15"><span className="text-medal-500">পেমেন্ট:</span> bKash · Nagad · Rocket · অফলাইন</li>
          </ul>
          <p className="mt-5 text-sm text-olympiad-100/80">
            অনলাইনে রেজিস্ট্রেশন করুন, সাথে সাথে রোল নম্বর পান, পেমেন্ট যাচাইয়ের পর এখান থেকেই অ্যাডমিট কার্ড ডাউনলোড করুন।
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 lg:justify-start">
            <SyllabusDownloadButton />
            <a
              href="#ega-syllabus"
              className="inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/10"
            >
              মানবন্টন দেখুন ↓
            </a>
          </div>
        </div>

        <div className="grid gap-4">
          {EGA.classes.map((c) => (
            <Link
              key={c.key}
              href={`/register/ega?class=${c.key}`}
              className="group flex items-center justify-between rounded-2xl bg-white p-5 text-olympiad-900 shadow-xl ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-2xl sm:p-6"
            >
              <span>
                <span className="block text-xs font-semibold uppercase tracking-widest text-medal-700">Registration</span>
                <span className="mt-1 block text-2xl font-bold">{c.label}</span>
                <span className="block text-sm text-olympiad-700">{c.labelBn}</span>
              </span>
              <span className="rounded-full bg-olympiad-800 px-5 py-2.5 text-sm font-semibold text-white transition group-hover:bg-medal-700">
                Register →
              </span>
            </Link>
          ))}
          <p className="text-center text-xs text-olympiad-100/70">Registered &amp; managed via Shikhor</p>
        </div>
      </div>
    </section>
  );
}
