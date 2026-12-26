import Image from "next/image";
import { ABOUT_BN, ABOUT_EN } from "@/components/home/AboutShikhor";

const SHIKHOR_URL = "https://shikhor.net";

const ROLE = [
  { title: "অনলাইন রেজিস্ট্রেশন", body: "ফোন নম্বর দিয়ে অ্যাকাউন্ট, ছবি-স্বাক্ষর-জন্মনিবন্ধনসহ পুরো ফর্ম অনলাইনে।" },
  { title: "সাথে সাথে রোল নম্বর", body: "জমা দেওয়ার মুহূর্তেই প্রতিটি শিক্ষার্থীর জন্য আলাদা রোল নম্বর তৈরি হয়।" },
  { title: "পেমেন্ট যাচাই", body: "বিকাশ, নগদ, রকেট বা অফলাইন পেমেন্ট শিখরের টিম যাচাই করে।" },
  { title: "অ্যাডমিট কার্ড ও SMS", body: "যাচাই শেষে অ্যাডমিট কার্ড তৈরি হয়, শিক্ষার্থীর নম্বরে SMS যায়।" },
  { title: "তথ্যের নিরাপত্তা", body: "সব তথ্য শিখরের সার্ভারে সুরক্ষিত থাকে, প্রতিদিন ব্যাকআপ নেওয়া হয়।" },
];

const MORE = [
  { title: "একাডেমিক অলিম্পিয়াড", body: "শিখরের নিজস্ব অলিম্পিয়াড — আসছে Math Academic Olympiad 2027।" },
  { title: "অনলাইন পরীক্ষা ও রাউন্ড", body: "ধাপে ধাপে রাউন্ড, যোগ্যরা যায় পরের ধাপে।" },
  { title: "ফলাফল ও পুরস্কার", body: "র‍্যাঙ্ক, পুরস্কার আর চ্যাম্পিয়নদের সম্মাননা।" },
];

/**
 * Who runs this site and why: EGA's exam is presented by Shikhor. Uses
 * Shikhor's own About text verbatim (shared with shikhor.net) and leads
 * back to shikhor.net.
 */
export function PresentedByShikhor() {
  return (
    <section id="shikhor" aria-labelledby="shikhor-heading" className="scroll-mt-20 bg-white py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-medal-700">Presented by Shikhor</p>
            <h2 id="shikhor-heading" className="mt-2 text-3xl font-extrabold tracking-tight text-olympiad-900">
              এই আয়োজনের পেছনে শিখর
            </h2>
          </div>
          <a
            href={SHIKHOR_URL}
            className="flex items-center gap-3 rounded-2xl bg-olympiad-50 px-4 py-3 ring-1 ring-olympiad-100 transition hover:bg-olympiad-100"
          >
            <Image src="/logo-transparent.png" alt="" width={36} height={36} className="h-9 w-9 object-contain" />
            <Image src="/logotext.png" alt="শিখর" width={96} height={36} className="h-8 w-auto object-contain" />
          </a>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h3 className="text-lg font-semibold text-olympiad-900">শিখর কী?</h3>
            <p lang="bn" className="mt-3 leading-relaxed text-olympiad-800">{ABOUT_BN}</p>
            <p className="mt-3 text-sm leading-relaxed text-olympiad-600">{ABOUT_EN}</p>

            <h3 className="mt-8 text-lg font-semibold text-olympiad-900">শিখর আর কী করে</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              {MORE.map((m) => (
                <li key={m.title} className="rounded-2xl bg-olympiad-50 p-4">
                  <p className="font-semibold text-olympiad-900">{m.title}</p>
                  <p className="mt-1 text-sm text-olympiad-700">{m.body}</p>
                </li>
              ))}
            </ul>
            <a
              href={SHIKHOR_URL}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-olympiad-800 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-olympiad-900"
            >
              shikhor.net দেখুন →
            </a>
          </div>

          <div className="rounded-3xl bg-olympiad-900 p-6 text-white shadow-xl sm:p-8">
            <h3 className="text-lg font-semibold">এই বৃত্তি পরীক্ষায় শিখরের ভূমিকা</h3>
            <p className="mt-1 text-sm text-olympiad-100/80">
              পরীক্ষা আয়োজন করছে Education Grower Association। রেজিস্ট্রেশন থেকে অ্যাডমিট কার্ড পর্যন্ত পুরো ডিজিটাল ব্যবস্থাপনা শিখরের।
            </p>
            <ol className="mt-6 space-y-4">
              {ROLE.map((r, i) => (
                <li key={r.title} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-medal-500 text-sm font-bold text-olympiad-900">
                    {"১২৩৪৫"[i]}
                  </span>
                  <span>
                    <span className="block font-semibold">{r.title}</span>
                    <span className="block text-sm text-olympiad-100/80">{r.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
