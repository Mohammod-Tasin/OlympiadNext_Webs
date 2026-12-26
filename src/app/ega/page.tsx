import { EgaHero } from "@/components/ega/EgaHero";
import { EgaSyllabusSection } from "@/components/ega/EgaSyllabusSection";
import { SupportSection } from "@/components/support/SupportSection";
import { EGA_SUPPORT } from "@/config/support";
import { PresentedByShikhor } from "@/components/ega/PresentedByShikhor";

const STEPS = [
  { n: "১", title: "ফোন নম্বর দিয়ে লগ ইন", body: "নম্বর দিলে SMS-এ ৬ সংখ্যার কোড যাবে। কোড দিলেই অ্যাকাউন্ট তৈরি, কোনো ইমেইল বা পাসওয়ার্ড লাগবে না।" },
  { n: "২", title: "ফর্ম পূরণ ও পেমেন্ট", body: "শ্রেণি বেছে তথ্য, ছবি, স্বাক্ষর ও জন্মনিবন্ধন দিন। বিকাশ, নগদ, রকেট বা অফলাইনে ফি দিন।" },
  { n: "৩", title: "সাথে সাথে রোল নম্বর", body: "জমা দেওয়ার সাথে সাথেই আপনার রোল নম্বর তৈরি হয়ে যাবে।" },
  { n: "৪", title: "অ্যাডমিট কার্ড ডাউনলোড", body: "পেমেন্ট যাচাই হলে SMS পাবেন। এই সাইট থেকেই অ্যাডমিট কার্ড ডাউনলোড করুন।" },
];

export default function EgaHome() {
  return (
    <div className="flex flex-col">
      <EgaHero />
      <section aria-labelledby="steps-heading" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-medal-700">How it works</p>
        <h2 id="steps-heading" className="mt-2 text-3xl font-extrabold tracking-tight text-olympiad-900">রেজিস্ট্রেশন মাত্র ৪ ধাপে</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-medal-500 text-lg font-bold text-olympiad-900">{s.n}</span>
              <h3 className="mt-4 font-semibold text-olympiad-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-olympiad-700">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
      <EgaSyllabusSection />
      <PresentedByShikhor />
      <div className="py-14 md:py-20">
        <SupportSection
          line={EGA_SUPPORT}
          title="রেজিস্ট্রেশন নিয়ে কোনো প্রশ্ন?"
          subtitle="ফর্ম পূরণ, পেমেন্ট, রোল নম্বর বা অ্যাডমিট কার্ড নিয়ে কিছু জানতে চাইলে নির্দ্বিধায় কল করুন বা WhatsApp-এ মেসেজ দিন।"
          waText="আসসালামু আলাইকুম, EGA বৃত্তি পরীক্ষা সম্পর্কে জানতে চাই।"
        />
      </div>
    </div>
  );
}
