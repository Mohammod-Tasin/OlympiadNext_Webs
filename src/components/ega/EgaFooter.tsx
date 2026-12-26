import Link from "next/link";
import { EGA } from "@/config/ega";
import { EGA_SUPPORT } from "@/config/support";
import { PhoneIcon } from "@/components/support/icons";
import { EgaBrand } from "./EgaBrand";

export function EgaFooter() {
  return (
    <footer className="bg-olympiad-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <EgaBrand light />
          <p className="mt-4 text-sm text-olympiad-100/80">
            {EGA.examTitleBn} · {EGA.examTitle}
            <br />
            শ্রেণি ৯ ও ১০ · {EGA.venue}
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-olympiad-50">লিংক</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-white/80">
            <li><Link href="/register" className="hover:text-white">রেজিস্ট্রেশন</Link></li>
            <li><Link href="/admit-card" className="hover:text-white">অ্যাডমিট কার্ড</Link></li>
            <li><Link href="/dashboard" className="hover:text-white">আমার অ্যাকাউন্ট</Link></li>
            <li><a href={EGA.syllabus.href} className="hover:text-white">সিলেবাস (PDF)</a></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-olympiad-50">যোগাযোগ</h2>
          <p className="mt-3 text-sm text-white/70">যেকোনো তথ্যের জন্য কল করুন</p>
          <a
            href={`tel:${EGA_SUPPORT.tel}`}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-olympiad-900 transition hover:bg-medal-50"
          >
            <PhoneIcon className="h-4 w-4" />
            {EGA_SUPPORT.display}
          </a>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/60 sm:px-6">
        © {new Date().getFullYear()} {EGA.name} · Registration &amp; results powered by{" "}
        <a href="https://shikhor.net" className="underline underline-offset-2 hover:text-white">Shikhor</a>
      </div>
    </footer>
  );
}
