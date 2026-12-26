"use client";

import { useEffect, useRef, useState } from "react";
import { SHIKHOR_SUPPORT, whatsappLink, type SupportLine } from "@/config/support";
import { PhoneIcon, WhatsAppIcon } from "./icons";

/**
 * Always-visible help button, bottom-right. One tap opens a small card with
 * "Call" and "WhatsApp", so a student or parent can reach a person from any
 * page without hunting for the number.
 */
export function SupportFab({
  line = SHIKHOR_SUPPORT,
  label = "সাহায্য লাগবে?",
  waText = "আসসালামু আলাইকুম, শিখর সম্পর্কে জানতে চাই।",
}: {
  line?: SupportLine;
  label?: string;
  waText?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const wa = whatsappLink(line, waText);
  const text = wa ? "কল করুন বা WhatsApp-এ মেসেজ দিন" : "যেকোনো তথ্যের জন্য কল করুন";

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 print:hidden sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="যোগাযোগ"
          className="w-72 origin-bottom-right animate-[fadeUp_.18s_ease-out] rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/10"
        >
          <p className="text-sm font-semibold text-olympiad-900">আমরা আছি আপনার পাশে</p>
          <p className="mt-0.5 text-xs text-gray-500">{text}</p>
          <a
            href={`tel:${line.tel}`}
            className="mt-3 flex items-center gap-3 rounded-xl bg-olympiad-50 px-3 py-2.5 text-olympiad-900 transition hover:bg-olympiad-100"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-olympiad-800 text-white">
              <PhoneIcon className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-xs text-gray-500">কল করুন</span>
              <span className="block font-semibold tracking-wide">{line.display}</span>
            </span>
          </a>
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center gap-3 rounded-xl bg-[#e9f9ef] px-3 py-2.5 text-[#0b5c33] transition hover:bg-[#d5f3e0]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] text-white">
                <WhatsAppIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xs opacity-80">WhatsApp-এ মেসেজ দিন</span>
                <span className="block font-semibold tracking-wide">{line.display}</span>
              </span>
            </a>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex items-center gap-2 rounded-full ${wa ? "bg-[#25D366]" : "bg-olympiad-800"} py-3 pl-3 pr-4 text-sm font-semibold text-white shadow-lg shadow-black/20 ring-4 ring-white transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus-visible:ring-medal-500`}
      >
        {wa ? <WhatsAppIcon className="h-6 w-6" /> : <PhoneIcon className="h-5 w-5" />}
        <span>{open ? "বন্ধ করুন" : label}</span>
      </button>
    </div>
  );
}
