import { SHIKHOR_SUPPORT, whatsappLink, type SupportLine } from "@/config/support";
import { PhoneIcon, WhatsAppIcon } from "./icons";

/**
 * Friendly "talk to us" band for the home page: the number large and
 * readable, with one-tap call and WhatsApp buttons.
 */
export function SupportSection({
  line = SHIKHOR_SUPPORT,
  title = "যেকোনো প্রশ্নে সরাসরি কথা বলুন",
  subtitle = "রেজিস্ট্রেশন, পেমেন্ট, অ্যাডমিট কার্ড বা পরীক্ষা নিয়ে কিছু জানতে চাইলে নির্দ্বিধায় কল করুন বা WhatsApp-এ মেসেজ দিন। একজন মানুষ উত্তর দেবেন।",
  waText = "আসসালামু আলাইকুম, শিখর সম্পর্কে জানতে চাই।",
  id = "support",
}: {
  line?: SupportLine;
  title?: string;
  subtitle?: string;
  waText?: string;
  id?: string;
}) {
  const wa = whatsappLink(line, waText);
  return (
    <section id={id} aria-labelledby="support-heading" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-olympiad-800 to-olympiad-900 px-6 py-10 text-white shadow-xl sm:px-10 md:flex md:items-center md:justify-between md:gap-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-medal-500/20 blur-3xl" />
        <div className="relative max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-medal-500">Customer Service</p>
          <h2 id="support-heading" className="mt-2 text-2xl font-bold sm:text-3xl">{title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-olympiad-100/90 sm:text-base">{subtitle}</p>
        </div>
        <div className="relative mt-8 flex flex-col gap-3 md:mt-0 md:min-w-[300px]">
          <a
            href={`tel:${line.tel}`}
            className="group flex items-center gap-4 rounded-2xl bg-white px-5 py-4 text-olympiad-900 shadow-lg transition hover:-translate-y-0.5"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-olympiad-800 text-white transition group-hover:bg-medal-700">
              <PhoneIcon />
            </span>
            <span>
              <span className="block text-xs font-medium text-gray-500">কল করুন</span>
              <span className="block text-xl font-bold tracking-wide">{line.display}</span>
            </span>
          </a>
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-2xl bg-[#25D366] px-5 py-4 text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#1fbe5a]"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                <WhatsAppIcon className="h-6 w-6" />
              </span>
              <span>
                <span className="block text-xs font-medium text-white/85">WhatsApp-এ মেসেজ দিন</span>
                <span className="block text-xl font-bold tracking-wide">{line.display}</span>
              </span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
