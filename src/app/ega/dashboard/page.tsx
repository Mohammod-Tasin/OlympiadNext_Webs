"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EgaGuard } from "@/components/ega/EgaGuard";
import { SetPasswordForm } from "@/components/ega/SetPasswordForm";
import { Button } from "@/components/ui/Button";
import { EGA } from "@/config/ega";
import { admitCardFileName, downloadProtectedFile } from "@/lib/api/client";
import { getMyRegistrations } from "@/lib/api/registrationsApi";
import { useAuth } from "@/lib/auth/useAuth";
import { cn } from "@/lib/utils/cn";
import type { Registration } from "@/types/registration";

const STATUS: Record<string, { label: string; className: string; help: string }> = {
  pending: { label: "যাচাই চলছে", className: "bg-amber-50 text-amber-800 ring-amber-600/20", help: "পেমেন্ট যাচাই হলে SMS পাবেন।" },
  approved: { label: "অনুমোদিত", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", help: "অ্যাডমিট কার্ড ডাউনলোড করে রঙিন প্রিন্ট করুন।" },
  rejected: { label: "বাতিল", className: "bg-red-50 text-red-700 ring-red-600/20", help: "বিস্তারিত জানতে কল করুন।" },
};

function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [regs, setRegs] = useState<Registration[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwSaved, setPwSaved] = useState(false);

  useEffect(() => {
    getMyRegistrations()
      .then((all) => setRegs(all.filter((r) => EGA.classes.some((c) => c.eventId === r.event_id))))
      .catch(() => setFailed(true));
  }, []);

  const registeredClasses = new Set((regs ?? []).map((r) => r.event_id));
  const open = EGA.classes.filter((c) => !registeredClasses.has(c.eventId));
  const hasPassword = !!user?.has_password;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-medal-700">আমার অ্যাকাউন্ট</p>
      <h1 className="mt-2 text-3xl font-bold text-olympiad-900">স্বাগতম</h1>
      <p className="mt-1 text-olympiad-700">
        লগ ইন নম্বর: <span className="font-semibold text-olympiad-900">{user?.phone}</span>
      </p>

      <section className="mt-8 space-y-4" aria-labelledby="regs-heading">
        <h2 id="regs-heading" className="text-lg font-semibold text-olympiad-900">আমার রেজিস্ট্রেশন</h2>
        {regs === null && !failed && (
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5" role="status">লোড হচ্ছে…</div>
        )}
        {failed && <div className="rounded-2xl bg-red-50 p-6 text-red-700 ring-1 ring-red-200">তথ্য লোড করা যায়নি। পেজটি আবার খুলুন।</div>}
        {regs?.map((r) => {
          const st = STATUS[r.status] ?? STATUS.pending;
          const cls = EGA.classes.find((c) => c.eventId === r.event_id);
          return (
            <div key={r.id} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-olympiad-900">{cls ? `${cls.label} · ${cls.labelBn}` : r.event_title}</p>
                  <p className="mt-1 text-sm text-olympiad-700">
                    {r.applicant_name}
                    {r.roll_number && (
                      <>
                        {" · "}রোল: <span className="font-mono font-semibold tracking-wider text-olympiad-900">{r.roll_number}</span>
                      </>
                    )}
                  </p>
                </div>
                <span className={cn("rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset", st.className)}>{st.label}</span>
              </div>
              <p className="mt-3 text-sm text-olympiad-700">{st.help}</p>
              {r.admit_card_url && (
                <Button
                  className="mt-4"
                  onClick={() =>
                    void downloadProtectedFile(r.admit_card_url!, admitCardFileName(r.roll_number, r.event_title)).catch(() =>
                      window.alert("ডাউনলোড হয়নি। আবার চেষ্টা করুন।"),
                    )
                  }
                >
                  অ্যাডমিট কার্ড ডাউনলোড (PDF)
                </Button>
              )}
            </div>
          );
        })}
        {regs !== null && open.length > 0 && (
          <div className="rounded-2xl border-2 border-dashed border-olympiad-200 p-6">
            <p className="font-semibold text-olympiad-900">{regs.length === 0 ? "এখনো রেজিস্ট্রেশন করা হয়নি" : "আরেকটি শ্রেণিতে রেজিস্ট্রেশন"}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {open.map((c) => (
                <Link key={c.key} href={`/register?class=${c.key}`}>
                  <Button size="lg">{c.label} · {c.labelBn} →</Button>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5" aria-labelledby="pw-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="pw-heading" className="text-lg font-semibold text-olympiad-900">পাসওয়ার্ড</h2>
            <p className="mt-1 text-sm text-olympiad-700">
              {hasPassword
                ? "নম্বর আর পাসওয়ার্ড দিয়ে লগ ইন করতে পারবেন। SMS কোড দিয়েও সবসময় লগ ইন করা যাবে।"
                : "পাসওয়ার্ড সেট করলে SMS কোড ছাড়াই লগ ইন করতে পারবেন।"}
            </p>
          </div>
          {!pwOpen && (
            <Button variant="outline" onClick={() => { setPwOpen(true); setPwSaved(false); }}>
              {hasPassword ? "পরিবর্তন করুন" : "পাসওয়ার্ড সেট করুন"}
            </Button>
          )}
        </div>
        {pwSaved && <p className="mt-3 text-sm text-emerald-700">✓ পাসওয়ার্ড সেভ হয়েছে।</p>}
        {pwOpen && (
          <div className="mt-5 max-w-sm">
            <SetPasswordForm
              hasPassword={hasPassword}
              onDone={() => {
                setPwOpen(false);
                setPwSaved(true);
                void refreshUser();
              }}
            />
          </div>
        )}
      </section>
    </div>
  );
}

export default function EgaDashboardPage() {
  return (
    <EgaGuard>
      <Dashboard />
    </EgaGuard>
  );
}
