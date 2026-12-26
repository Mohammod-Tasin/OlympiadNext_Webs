"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth/useAuth";
import { EgaBrand } from "./EgaBrand";

const LINKS = [
  { href: "/", label: "হোম" },
  { href: "/#syllabus", label: "সিলেবাস" },
  { href: "/register", label: "রেজিস্ট্রেশন" },
  { href: "/admit-card", label: "অ্যাডমিট কার্ড" },
  { href: "/#shikhor", label: "শিখর সম্পর্কে" },
];

export function EgaHeader() {
  const { status, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const signedIn = status === "authenticated";

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <EgaBrand />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3 py-2 text-sm font-medium text-olympiad-800 transition hover:bg-olympiad-50">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <a
            href="https://shikhor.net"
            className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-olympiad-700 ring-1 ring-olympiad-200 transition hover:bg-olympiad-50 lg:flex"
            title="shikhor.net"
          >
            Presented by
            <Image src="/logotext.png" alt="শিখর" width={44} height={16} className="h-4 w-auto object-contain" />
          </a>
          {signedIn ? (
            <>
              <Link href="/dashboard" className="rounded-full bg-olympiad-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-olympiad-900">
                আমার অ্যাকাউন্ট
              </Link>
              <button type="button" onClick={() => void logout()} className="rounded-full px-3 py-2 text-sm text-olympiad-700 hover:bg-olympiad-50">
                লগ আউট
              </button>
            </>
          ) : (
            <Link href="/login" className="rounded-full bg-olympiad-800 px-5 py-2 text-sm font-semibold text-white transition hover:bg-olympiad-900">
              লগ ইন
            </Link>
          )}
        </div>
        <button
          type="button"
          className="rounded-lg p-2 text-olympiad-800 md:hidden"
          aria-label="মেনু"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
          </svg>
        </button>
      </div>
      {open && (
        <div className="border-t border-black/5 bg-white px-4 pb-4 md:hidden">
          <nav className="flex flex-col py-2" aria-label="Mobile">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-base font-medium text-olympiad-800 hover:bg-olympiad-50">
                {l.label}
              </Link>
            ))}
          </nav>
          {signedIn ? (
            <div className="flex gap-2">
              <Link href="/dashboard" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-olympiad-800 px-4 py-3 text-center text-sm font-semibold text-white">
                আমার অ্যাকাউন্ট {user?.phone ? `· ${user.phone}` : ""}
              </Link>
              <button type="button" onClick={() => void logout()} className="rounded-full px-4 py-3 text-sm text-olympiad-700 ring-1 ring-olympiad-200">
                লগ আউট
              </button>
            </div>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="block rounded-full bg-olympiad-800 px-4 py-3 text-center text-sm font-semibold text-white">
              ফোন নম্বর দিয়ে লগ ইন
            </Link>
          )}
          <a href="https://shikhor.net" className="mt-3 flex items-center justify-center gap-1.5 py-2 text-xs text-olympiad-600">
            Presented by <Image src="/logotext.png" alt="শিখর" width={44} height={16} className="h-4 w-auto object-contain" /> · shikhor.net
          </a>
        </div>
      )}
    </header>
  );
}
