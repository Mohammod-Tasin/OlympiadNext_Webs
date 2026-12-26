"use client";

import { SHIKHOR_SUPPORT, type SupportLine } from "@/config/support";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Button } from "@/components/ui/Button";
import { admitCardFileName, downloadProtectedFile } from "@/lib/api/client";
import { getMyRegistrations } from "@/lib/api/registrationsApi";
import type { Registration } from "@/types/registration";

type DownloadState = "idle" | "working" | "done" | "failed";

/**
 * Landing page of the "admit card is ready" SMS/email link. The student
 * logs in if needed (ProtectedRoute sends them back here), and when exactly
 * one card is ready its download starts by itself; with several, each has
 * its own button.
 */
export function AdmitCards({ help = SHIKHOR_SUPPORT }: { help?: SupportLine }) {
  const [regs, setRegs] = useState<Registration[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [state, setState] = useState<Record<string, DownloadState>>({});
  const autoStarted = useRef(false);

  const download = useCallback(async (r: Registration) => {
    if (!r.admit_card_url) return;
    setState((s) => ({ ...s, [r.id]: "working" }));
    try {
      await downloadProtectedFile(r.admit_card_url, admitCardFileName(r.roll_number, r.event_title));
      setState((s) => ({ ...s, [r.id]: "done" }));
    } catch {
      setState((s) => ({ ...s, [r.id]: "failed" }));
    }
  }, []);

  useEffect(() => {
    getMyRegistrations()
      .then(setRegs)
      .catch(() => setLoadError(true));
  }, []);

  const ready = (regs ?? []).filter((r) => r.status === "approved" && r.admit_card_url);
  const waiting = (regs ?? []).filter((r) => !(r.status === "approved" && r.admit_card_url) && r.status !== "rejected");

  useEffect(() => {
    if (autoStarted.current || ready.length !== 1) return;
    autoStarted.current = true;
    void download(ready[0]);
  }, [ready, download]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-olympiad-500">Admit card · অ্যাডমিট কার্ড</p>
      <h1 className="mt-2 text-3xl font-bold text-olympiad-900">অ্যাডমিট কার্ড ডাউনলোড</h1>
      <p className="mt-2 text-olympiad-700">
        ডাউনলোড করে রঙিন প্রিন্ট করুন এবং পরীক্ষার দিন সাথে নিয়ে আসুন।
      </p>

      <div className="mt-8 space-y-4">
        {regs === null && !loadError && (
          <div className="flex items-center gap-3 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5" role="status">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-olympiad-500" />
            <span className="text-olympiad-700">লোড হচ্ছে…</span>
          </div>
        )}

        {loadError && (
          <div className="rounded-2xl bg-red-50 p-6 text-red-700 ring-1 ring-red-200">
            তথ্য লোড করা যায়নি। পেজটি আবার খুলুন।
          </div>
        )}

        {ready.map((r) => {
          const st = state[r.id] ?? "idle";
          return (
            <div key={r.id} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-olympiad-900">{r.event_title ?? "Exam"}</p>
                  {r.roll_number && (
                    <p className="mt-1 text-sm text-olympiad-700">
                      রোল: <span className="font-mono font-semibold tracking-wider text-olympiad-900">{r.roll_number}</span>
                      {r.applicant_name ? ` · ${r.applicant_name}` : ""}
                    </p>
                  )}
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                  প্রস্তুত
                </span>
              </div>
              <Button className="mt-5 w-full sm:w-auto" size="lg" onClick={() => void download(r)} disabled={st === "working"}>
                {st === "working" ? "ডাউনলোড হচ্ছে…" : st === "done" ? "আবার ডাউনলোড করুন" : "অ্যাডমিট কার্ড ডাউনলোড (PDF)"}
              </Button>
              {st === "done" && (
                <p className="mt-3 text-sm text-emerald-700">
                  ✓ ডাউনলোড হয়েছে: {admitCardFileName(r.roll_number, r.event_title)} (ফোনের Downloads ফোল্ডারে দেখুন)
                </p>
              )}
              {st === "failed" && (
                <p className="mt-3 text-sm text-red-600">ডাউনলোড হয়নি। আবার চেষ্টা করুন।</p>
              )}
            </div>
          );
        })}

        {regs !== null && ready.length === 0 && (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <p className="font-semibold text-olympiad-900">এখনো কোনো অ্যাডমিট কার্ড প্রস্তুত হয়নি</p>
            <p className="mt-1 text-sm text-olympiad-700">
              {waiting.length > 0
                ? "আপনার পেমেন্ট যাচাই চলছে। অনুমোদন হলে SMS বা ইমেইলে জানানো হবে।"
                : "এই অ্যাকাউন্টে কোনো রেজিস্ট্রেশন পাওয়া যায়নি। অন্য অ্যাকাউন্ট দিয়ে রেজিস্ট্রেশন করে থাকলে সেটি দিয়ে লগ ইন করুন।"}
            </p>
            <Link href="/dashboard" className="mt-4 inline-block text-sm font-semibold text-olympiad-700 underline underline-offset-4">
              ড্যাশবোর্ডে যান
            </Link>
          </div>
        )}
      </div>

      <p className="mt-8 rounded-2xl bg-olympiad-50 p-4 text-sm text-olympiad-800">
        যেকোনো তথ্যের জন্য কল করুন:{" "}
        <a href={`tel:${help.tel}`} className="font-semibold text-olympiad-900 underline underline-offset-4">
          {help.display}
        </a>
      </p>
    </div>
  );
}

export function AdmitCardClient() {
  return (
    <ProtectedRoute>
      <AdmitCards />
    </ProtectedRoute>
  );
}
