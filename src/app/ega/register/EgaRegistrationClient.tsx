"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { EgaGuard } from "@/components/ega/EgaGuard";
import { useAuth } from "@/lib/auth/useAuth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FileInput } from "@/components/ui/FileInput";
import { admitCardFileName, ApiError, downloadProtectedFile } from "@/lib/api/client";
import { uploadUserFile } from "@/lib/api/userApi";
import { cn } from "@/lib/utils/cn";
import {
  getMyRegistrations,
  getRegistrationEventById,
  submitScholarshipRegistration,
} from "@/lib/api/registrationsApi";
import { SyllabusDownloadButton } from "@/components/ega/SyllabusDownloadButton";
import { EGA, egaClass } from "@/config/ega";
import type {
  Gender,
  Registration,
  RegistrationEvent,
  ScholarshipPaymentMethod,
} from "@/types/registration";

const SIGNATURE_TYPES = ["image/jpeg", "image/png"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_BIRTH_CERT_BYTES = 10 * 1024 * 1024;
const BIRTH_CERT_TYPES = ["image/jpeg", "image/png", "application/pdf"];
// Printed on the PDF admit card with standard fonts (no Bangla glyphs).
const LATIN_TEXT = /^[A-Za-z0-9 .,'()&/-]+$/;
// Matches the backend column width; there is no format rule beyond that.
const MAX_TRX_LEN = 64;

const METHOD_LABEL: Record<ScholarshipPaymentMethod, string> = {
  bkash: "bKash",
  nagad: "Nagad",
  rocket: "Rocket",
  offline: "Offline (নগদ টাকা)",
};

/** USSD fallback for students without the app. */
const METHOD_USSD: Partial<Record<ScholarshipPaymentMethod, string>> = {
  bkash: "*247#",
  nagad: "*167#",
  rocket: "*322#",
};

/** "a, b" → ["a", "b"]: wallets may list several receiving numbers, in order. */
function walletNumbers(raw?: string | null): string[] {
  return (raw ?? "").split(/[\s,;/]+/).filter(Boolean);
}

/** Brand colours for the wallet panels, so students recognise them at a glance. */
const METHOD_STYLE: Record<
  ScholarshipPaymentMethod,
  { dot: string; selected: string; panel: string; accent: string; sub: string }
> = {
  bkash: {
    dot: "bg-[#E2136E]",
    selected: "border-[#E2136E] bg-[#E2136E]/5 ring-2 ring-[#E2136E]/20",
    panel: "bg-gradient-to-br from-[#E2136E] to-[#B80F59]",
    accent: "text-[#E2136E]",
    sub: "text-pink-100",
  },
  rocket: {
    dot: "bg-[#8C3494]",
    selected: "border-[#8C3494] bg-[#8C3494]/5 ring-2 ring-[#8C3494]/20",
    panel: "bg-gradient-to-br from-[#8C3494] to-[#5E2263]",
    accent: "text-[#8C3494]",
    sub: "text-purple-100",
  },
  nagad: {
    dot: "bg-[#F6921E]",
    selected: "border-[#F6921E] bg-[#F6921E]/5 ring-2 ring-[#F6921E]/25",
    panel: "bg-gradient-to-br from-[#F6921E] to-[#E5501E]",
    accent: "text-[#E5501E]",
    sub: "text-orange-100",
  },
  offline: {
    dot: "bg-olympiad-800",
    selected: "border-olympiad-700 bg-olympiad-50 ring-2 ring-olympiad-300/40",
    panel: "bg-gradient-to-br from-olympiad-800 to-olympiad-900",
    accent: "text-olympiad-800",
    sub: "text-olympiad-100",
  },
};

function normalizeMobile(raw: string, allowRocketAccount = false): string | null {
  let n = raw.replace(/[\s-]/g, "").replace(/^\+/, "");
  if (n.startsWith("880")) n = "0" + n.slice(3);
  // A Rocket account number is the mobile number plus one check digit.
  return (allowRocketAccount ? /^01[3-9]\d{8}\d?$/ : /^01[3-9]\d{8}$/).test(n) ? n : null;
}

type FieldErrors = Partial<
  Record<"name" | "gender" | "school" | "guardian" | "guardianMobile" | "photo" | "signature" | "birthCert" | "sender" | "trx", string>
>;

type FieldKey = keyof FieldErrors;

// One rule per field, shared by blur checks and the final submit check so
// the two can never disagree about what is valid.
function nameError(v: string): string | undefined {
  const t = v.trim().replace(/\s+/g, " ");
  if (!t) return "শিক্ষার্থীর নাম লিখুন।";
  if (!LATIN_TEXT.test(t)) return "নাম ইংরেজি অক্ষরে লিখুন (অ্যাডমিট কার্ডে ছাপা হবে)।";
}
function schoolError(v: string): string | undefined {
  const t = v.trim();
  if (!t) return "স্কুলের নাম লিখুন।";
  if (!LATIN_TEXT.test(t)) return "স্কুলের নাম ইংরেজি অক্ষরে লিখুন।";
}
function guardianError(v: string): string | undefined {
  if (!v.trim()) return "অভিভাবকের নাম লিখুন।";
}
function mobileError(v: string): string | undefined {
  if (!normalizeMobile(v)) return "সঠিক মোবাইল নম্বর দিন, যেমন 01712345678।";
}
function senderError(v: string, rocket: boolean): string | undefined {
  if (!normalizeMobile(v, rocket)) return "যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি দিন।";
}
function trxError(v: string): string | undefined {
  const t = v.replace(/\s+/g, "").toUpperCase();
  if (!t) return "Transaction ID লিখুন।";
  if (t.length > MAX_TRX_LEN) return "Transaction ID অনেক বড় হয়ে গেছে।";
}
function imageError(f: File | null, missing: string): string | undefined {
  if (!f) return missing;
  if (!SIGNATURE_TYPES.includes(f.type)) return "শুধু JPG বা PNG ছবি।";
  if (f.size > MAX_PHOTO_BYTES) return "ছবি ৫ MB এর কম হতে হবে।";
}
function birthCertError(f: File | null): string | undefined {
  if (!f) return "জন্মনিবন্ধন সনদ আপলোড করুন।";
  if (!BIRTH_CERT_TYPES.includes(f.type)) return "শুধু JPG, PNG বা PDF ফাইল।";
  if (f.size > MAX_BIRTH_CERT_BYTES) return "ফাইল ১০ MB এর কম হতে হবে।";
}

const STATUS_COPY: Record<Registration["status"], { label: string; className: string; help: string }> = {
  pending: {
    label: "পেমেন্ট যাচাই চলছে · Pending",
    className: "bg-amber-50 text-amber-800 ring-amber-600/20",
    help: "আপনার পেমেন্ট যাচাই হলে অ্যাডমিট কার্ড এখানে পাওয়া যাবে।",
  },
  approved: {
    label: "অনুমোদিত · Approved",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    help: "আপনার অ্যাডমিট কার্ড প্রস্তুত। নিচের বোতাম থেকে ডাউনলোড করে রঙিন প্রিন্ট করুন।",
  },
  rejected: {
    label: "বাতিল · Rejected",
    className: "bg-red-50 text-red-700 ring-red-600/20",
    help: "পেমেন্ট মেলানো যায়নি। সহায়তার জন্য আয়োজকদের সাথে যোগাযোগ করুন এবং আপনার রোল নম্বর জানান।",
  },
};

function eventDateText(event: RegistrationEvent): string {
  if (event.date_tbd) return event.event_date_text?.trim() || "শীঘ্রই ঘোষণা হবে";
  return new Date(event.event_date).toLocaleDateString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* ───────────────────────── Shared pieces ───────────────────────── */

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-gray-100 bg-white shadow-[0_1px_2px_rgb(2,16,36,0.06),0_16px_40px_rgb(2,16,36,0.08)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function StepHeading({ step, title, subtitle }: { step: string; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-olympiad-800 text-sm font-semibold text-white">
        {step}
      </span>
      <div>
        <h2 className="text-lg font-semibold text-olympiad-900">{title}</h2>
        {subtitle && <p className="text-sm text-text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}

function InfoChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-medal-500">{label}</p>
      <p className="mt-0.5 font-medium text-white">{value}</p>
    </div>
  );
}

function CopyButton({ value, light }: { value: string; light?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard
          ?.writeText(value)
          .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          })
          .catch(() => undefined);
      }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition",
        light ? "bg-white text-olympiad-900 hover:bg-white/90" : "bg-olympiad-800 text-white hover:bg-olympiad-900",
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
        {copied ? (
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M15.5 8.5V6a1.5 1.5 0 00-1.5-1.5H6A1.5 1.5 0 004.5 6v8A1.5 1.5 0 006 15.5h2.5" stroke="currentColor" strokeWidth="1.8" />
          </>
        )}
      </svg>
      {copied ? "কপি হয়েছে" : "কপি করুন"}
    </button>
  );
}

/* ───────────────────────── Registered state ───────────────────────── */

function RegisteredCard({ reg, classLabel }: { reg: Registration; classLabel: string }) {
  const status = STATUS_COPY[reg.status];
  return (
    <Panel className="overflow-hidden">
      <div className="relative bg-olympiad-900 px-6 py-8 text-center text-white sm:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-medal-500/20 blur-3xl"
        />
        <p className="relative text-sm text-olympiad-100">{EGA.examTitle} · {classLabel}</p>
        <h1 className="relative mt-1 text-2xl font-bold">রেজিস্ট্রেশন সম্পন্ন হয়েছে 🎉</h1>
        <div className="relative mx-auto mt-6 max-w-xs rounded-2xl border-2 border-dashed border-medal-500/70 bg-white/5 px-6 py-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-medal-500">Roll No</p>
          <p className="mt-1 font-mono text-5xl font-bold tracking-[0.2em]">{reg.roll_number ?? "—"}</p>
        </div>
        <p className="relative mt-4 text-sm text-olympiad-100/90">
          রোল নম্বরটি লিখে রাখুন। অফলাইনে টাকা দিলে এই রোল নম্বর বলুন।
        </p>
      </div>

      <div className="space-y-6 px-6 py-6 sm:px-10">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Detail label="Name" value={reg.applicant_name ?? "—"} />
          <Detail label="Class" value={classLabel} />
          <Detail label="School" value={reg.school_name ?? "—"} />
          <Detail
            label="Payment"
            value={METHOD_LABEL[reg.payment_method] + (reg.transaction_id ? ` · ${reg.transaction_id}` : "")}
          />
        </dl>
        <div className="rounded-2xl bg-gray-50 p-4">
          <span className={cn("inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ring-inset", status.className)}>
            {status.label}
          </span>
          <p className="mt-2 text-sm text-olympiad-700">{status.help}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {reg.admit_card_url && (
            <Button size="lg" onClick={() =>
                void downloadProtectedFile(reg.admit_card_url!, admitCardFileName(reg.roll_number, reg.event_title)).catch(() =>
                  window.alert("Could not download the admit card. Please sign in again and retry."),
                )
              }>
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Download admit card
            </Button>
          )}
          <Link href="/dashboard">
            <Button size="lg" variant="outline">Go to dashboard</Button>
          </Link>
          <SyllabusDownloadButton />
        </div>
      </div>
    </Panel>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 px-4 py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">{label}</dt>
      <dd className="mt-0.5 break-words font-medium text-olympiad-900">{value}</dd>
    </div>
  );
}

/* ───────────────────────── Page ───────────────────────── */

function EgaContent() {
  const router = useRouter();
  const params = useSearchParams();
  const cls = egaClass(params.get("class"));

  const [event, setEvent] = useState<RegistrationEvent | null>(null);
  const [existing, setExisting] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [school, setSchool] = useState("");
  const [guardian, setGuardian] = useState("");
  const [guardianMobile, setGuardianMobile] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [signature, setSignature] = useState<File | null>(null);
  const [birthCert, setBirthCert] = useState<File | null>(null);
  const [method, setMethod] = useState<ScholarshipPaymentMethod>("offline");
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [offlineNote, setOfflineNote] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const { user } = useAuth();
  const profileDoc = user?.verification_doc || "";
  // A document already given during profile verification stands in for
  // the birth certificate unless the student chooses to upload another.
  const [useProfileDoc, setUseProfileDoc] = useState(true);
  const reuseProfileDoc = !!profileDoc && useProfileDoc;

  // Typing in a field clears its error at once; leaving a filled field
  // re-checks it, so a stale red message never sits under a valid value.
  const setFieldError = (k: FieldKey, msg: string | undefined) =>
    setErrors((p) => {
      if (p[k] === msg) return p;
      const n = { ...p };
      if (msg) n[k] = msg;
      else delete n[k];
      return n;
    });
  const clearError = (k: FieldKey) => setFieldError(k, undefined);
  const checkOnBlur = (k: FieldKey, value: string, rule: (v: string) => string | undefined) =>
    setFieldError(k, value.trim() ? rule(value) : undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!cls) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [ev, mine] = await Promise.all([getRegistrationEventById(cls.eventId, "scholarship"), getMyRegistrations()]);
      setEvent(ev);
      setExisting(mine.find((r) => r.event_id === cls.eventId) ?? null);
    } catch {
      setLoadError("রেজিস্ট্রেশনের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }, [cls]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!cls) {
    return (
      <Shell>
        <Panel className="p-6 sm:p-10">
          <h1 className="text-2xl font-bold text-olympiad-900">শ্রেণি নির্বাচন করুন</h1>
          <p className="mt-1 text-olympiad-700">{EGA.name} · {EGA.examTitle}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {EGA.classes.map((c) => (
              <Button key={c.key} size="lg" onClick={() => router.replace(`/register?class=${c.key}`)}>
                {c.label} · {c.labelBn}
              </Button>
            ))}
          </div>
        </Panel>
      </Shell>
    );
  }

  const classLabel = `${cls.label} (${cls.labelBn})`;
  const methods: ScholarshipPaymentMethod[] = event
    ? ([
        event.allow_offline_payment ? "offline" : null,
        event.bkash_number ? "bkash" : null,
        event.nagad_number ? "nagad" : null,
        event.rocket_number ? "rocket" : null,
      ].filter(Boolean) as ScholarshipPaymentMethod[])
    : [];
  const feeAmount = event && event.registration_fee > 0 ? `৳${event.registration_fee}` : null;
  const fee = feeAmount ?? "শীঘ্রই জানানো হবে";
  const payNumbers = walletNumbers(
    method === "bkash" ? event?.bkash_number : method === "nagad" ? event?.nagad_number : method === "rocket" ? event?.rocket_number : "",
  );
  const style = METHOD_STYLE[method];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event || !cls) return;
    setFormError(null);

    const next: FieldErrors = {};
    const cleanName = name.trim().replace(/\s+/g, " ");
    next.name = nameError(name);
    if (!gender) next.gender = "ছেলে না মেয়ে নির্বাচন করুন।";
    next.school = schoolError(school);
    next.guardian = guardianError(guardian);
    const mobile = normalizeMobile(guardianMobile);
    next.guardianMobile = mobileError(guardianMobile);
    next.photo = imageError(photo, "পরীক্ষার্থীর ছবি আপলোড করুন।");
    next.signature = imageError(signature, "স্বাক্ষরের ছবি আপলোড করুন।");
    if (!reuseProfileDoc) next.birthCert = birthCertError(birthCert);

    let sender = "";
    let trx = "";
    if (method !== "offline") {
      sender = normalizeMobile(senderNumber, method === "rocket") ?? "";
      next.sender = senderError(senderNumber, method === "rocket");
      trx = transactionId.replace(/\s+/g, "").toUpperCase();
      next.trx = trxError(transactionId);
    }
    for (const k of Object.keys(next) as FieldKey[]) if (!next[k]) delete next[k];

    setErrors(next);
    if (Object.keys(next).length > 0 || !photo || !signature || (!reuseProfileDoc && !birthCert) || !gender || !mobile) {
      // Bring the first problem into view on small screens.
      requestAnimationFrame(() =>
        document.querySelector("[aria-invalid='true'], [data-field-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
      return;
    }

    setSubmitting(true);
    try {
      const photoUploaded = await uploadUserFile(photo);
      const uploaded = await uploadUserFile(signature);
      const birthCertUrl = reuseProfileDoc ? profileDoc : (await uploadUserFile(birthCert!)).url;
      const reg = await submitScholarshipRegistration({
        event_id: cls.eventId,
        payment_method: method,
        ...(method === "offline"
          ? { offline_note: offlineNote.trim() || undefined }
          : { sender_number: sender, transaction_id: trx }),
        applicant_name: cleanName,
        gender,
        school_name: school.trim(),
        guardian_name: guardian.trim(),
        guardian_mobile: mobile,
        signature_url: uploaded.url,
        birth_certificate_url: birthCertUrl,
        photo_url: photoUploaded.url,
      });
      setExisting(reg);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 && /already registered/i.test(err.message)) {
          await load();
          return;
        }
        if (err.status === 409 && /transaction id/i.test(err.message)) {
          setErrors((p) => ({ ...p, trx: "এই Transaction ID আগেই ব্যবহার হয়েছে।" }));
        } else if (err.status === 409 && /capacity/i.test(err.message)) {
          setFormError("এই গ্রুপের আসন পূর্ণ হয়ে গেছে। আয়োজকদের সাথে যোগাযোগ করুন।");
        } else if (err.status === 409) {
          setFormError("এই পরীক্ষার রেজিস্ট্রেশন এখন বন্ধ আছে।");
        } else {
          setFormError(err.message || "রেজিস্ট্রেশন জমা দেওয়া যায়নি।");
        }
      } else {
        setFormError("রেজিস্ট্রেশন জমা দেওয়া যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Shell>
        <Panel className="py-16 text-center text-olympiad-700">লোড হচ্ছে…</Panel>
      </Shell>
    );
  }
  if (loadError) {
    return (
      <Shell>
        <Panel className="space-y-4 py-12 text-center">
          <p className="text-red-600">{loadError}</p>
          <Button onClick={() => void load()}>আবার চেষ্টা করুন</Button>
        </Panel>
      </Shell>
    );
  }
  if (existing) {
    return (
      <Shell>
        <RegisteredCard reg={existing} classLabel={classLabel} />
      </Shell>
    );
  }
  if (!event || !event.is_active) {
    return (
      <Shell>
        <Panel className="space-y-2 px-6 py-14 text-center">
          <p className="text-4xl" aria-hidden="true">⏳</p>
          <p className="text-lg font-semibold text-olympiad-900">{classLabel} রেজিস্ট্রেশন এখনও শুরু হয়নি।</p>
          <p className="text-olympiad-700">শীঘ্রই শুরু হবে। পরে আবার দেখুন।</p>
        </Panel>
      </Shell>
    );
  }

  return (
    <Shell
      hero={
        <>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-medal-500">
            {EGA.examTitle} · {EGA.examTitleBn}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{classLabel} রেজিস্ট্রেশন</h1>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <InfoChip label="Fee" value={fee} />
            <InfoChip label="Venue" value={event.venue || EGA.venue} />
            <InfoChip label="Date" value={eventDateText(event)} />
          </div>
          <p className="mt-4 inline-flex rounded-full bg-medal-500 px-4 py-1.5 text-sm font-semibold text-olympiad-900">
            রেজিস্ট্রেশনের শেষ তারিখ: {EGA.registrationDeadlineBn}
          </p>
          <div>
            <SyllabusDownloadButton className="mt-4" />
          </div>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* 1 — Student */}
        <Panel className="space-y-5 p-6 sm:p-8">
          <StepHeading step="১" title="শিক্ষার্থীর তথ্য" subtitle="জন্মনিবন্ধন সনদে যেভাবে আছে সেভাবে নাম ইংরেজিতে লিখুন। স্কুলের নামও ইংরেজিতে।" />
          <Input
            label="Student's Full Name in English (নিবন্ধন অনুযায়ী)"
            placeholder="e.g. Most. Zannati Khatun"
            value={name}
            onChange={(e) => { setName(e.target.value); clearError("name"); }}
            onBlur={(e) => checkOnBlur("name", e.target.value, nameError)}
            error={errors.name}
            maxLength={255}
            autoComplete="name"
            className="h-12"
          />
          <fieldset>
            <legend className="text-sm font-medium text-olympiad-900">Gender</legend>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {(["male", "female"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => { setGender(g); clearError("gender"); }}
                  aria-pressed={gender === g}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3.5 text-sm font-semibold transition",
                    gender === g
                      ? "border-olympiad-700 bg-olympiad-50 text-olympiad-900"
                      : "border-gray-200 text-olympiad-700 hover:border-olympiad-300",
                  )}
                >
                  <span
                    className={cn(
                      "h-4 w-4 rounded-full border-2",
                      gender === g ? "border-olympiad-700 bg-olympiad-700 shadow-[inset_0_0_0_2px_white]" : "border-gray-300",
                    )}
                    aria-hidden="true"
                  />
                  {g === "male" ? "Male" : "Female"}
                </button>
              ))}
            </div>
            {errors.gender && <p data-field-error className="mt-1 text-sm text-red-600">{errors.gender}</p>}
          </fieldset>
          <Input
            label="School Name in English"
            placeholder="e.g. Nischintapur Union High School"
            value={school}
            onChange={(e) => { setSchool(e.target.value); clearError("school"); }}
            onBlur={(e) => checkOnBlur("school", e.target.value, schoolError)}
            error={errors.school}
            maxLength={255}
            className="h-12"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Guardian's Name"
              value={guardian}
              onChange={(e) => { setGuardian(e.target.value); clearError("guardian"); }}
              onBlur={(e) => checkOnBlur("guardian", e.target.value, guardianError)}
              error={errors.guardian}
              maxLength={255}
              className="h-12"
            />
            <Input
              label="Guardian's Mobile"
              value={guardianMobile}
              onChange={(e) => { setGuardianMobile(e.target.value); clearError("guardianMobile"); }}
              onBlur={(e) => checkOnBlur("guardianMobile", e.target.value, mobileError)}
              error={errors.guardianMobile}
              inputMode="tel"
              placeholder="01XXXXXXXXX"
              className="h-12"
            />
          </div>
        </Panel>

        {/* 2 — Documents */}
        <Panel className="space-y-5 p-6 sm:p-8">
          <StepHeading step="২" title="ছবি ও কাগজপত্র" subtitle="পরিষ্কার ছবি দিন, যাতে সহজে পড়া যায়।" />
          <FileInput
            label="Examinee's Photo"
            hint="সাম্প্রতিক পাসপোর্ট সাইজের রঙিন ছবি, মুখ পরিষ্কার দেখা যায় এমন (JPG বা PNG, ৫ MB এর কম)। এটি অ্যাডমিট কার্ডে ছাপা হবে।"
            accept="image/jpeg,image/png"
            file={photo}
            onFileChange={(f) => { setPhoto(f); setFieldError("photo", f ? imageError(f, "") : undefined); }}
            error={errors.photo}
            required
          />
          <FileInput
            label="Student's Signature"
            hint="সাদা কাগজে কালো কলমে স্বাক্ষর করে ছবি তুলুন (JPG বা PNG, ৫ MB এর কম)। এটি অ্যাডমিট কার্ডে ছাপা হবে।"
            accept="image/jpeg,image/png"
            file={signature}
            onFileChange={(f) => { setSignature(f); setFieldError("signature", f ? imageError(f, "") : undefined); }}
            error={errors.signature}
            required
          />
          {reuseProfileDoc ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-sm font-medium text-olympiad-900">Birth Registration Certificate</p>
              <p className="mt-1 flex items-start gap-2 text-sm text-emerald-800">
                <span aria-hidden="true">✓</span>
                <span>প্রোফাইল যাচাইয়ের সময় দেওয়া ডকুমেন্টটি ব্যবহার করা হবে। নতুন করে দিতে হবে না।</span>
              </p>
              <button
                type="button"
                onClick={() => setUseProfileDoc(false)}
                className="mt-2 text-sm font-semibold text-olympiad-700 underline underline-offset-4 hover:text-olympiad-900"
              >
                অন্য ফাইল আপলোড করুন
              </button>
            </div>
          ) : (
            <div>
              <FileInput
                label="Birth Registration Certificate"
                hint="জন্মনিবন্ধন সনদের পরিষ্কার ছবি বা স্ক্যান (JPG, PNG বা PDF, ১০ MB এর কম)। শুধু আয়োজকরা যাচাইয়ের জন্য দেখবেন।"
                accept="image/jpeg,image/png,application/pdf"
                file={birthCert}
                onFileChange={(f) => { setBirthCert(f); setFieldError("birthCert", f ? birthCertError(f) : undefined); }}
                error={errors.birthCert}
                required
              />
              {profileDoc && (
                <button
                  type="button"
                  onClick={() => { setUseProfileDoc(true); clearError("birthCert"); }}
                  className="mt-2 text-sm font-semibold text-olympiad-700 underline underline-offset-4 hover:text-olympiad-900"
                >
                  প্রোফাইলের ডকুমেন্টটিই ব্যবহার করুন
                </button>
              )}
            </div>
          )}
        </Panel>

        {/* 3 — Payment */}
        <Panel className="space-y-5 p-6 sm:p-8">
          <StepHeading step="৩" title="পেমেন্ট" subtitle={`রেজিস্ট্রেশন ফি ${fee}। কীভাবে দেবেন বেছে নিন।`} />
          <div className={cn("grid grid-cols-2 gap-3", methods.length === 3 ? "sm:grid-cols-3" : methods.length >= 4 ? "sm:grid-cols-4" : "")}>
            {methods.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                aria-pressed={method === m}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition",
                  method === m ? METHOD_STYLE[m].selected : "border-gray-200 text-olympiad-700 hover:border-olympiad-300",
                )}
              >
                <span className={cn("h-3 w-3 shrink-0 rounded-full", METHOD_STYLE[m].dot)} aria-hidden="true" />
                <span className={method === m ? METHOD_STYLE[m].accent : undefined}>{METHOD_LABEL[m]}</span>
              </button>
            ))}
          </div>

          {method === "offline" ? (
            <div className="space-y-4">
              <div className={cn("rounded-2xl p-5 text-white", style.panel)}>
                <p className={cn("text-sm", style.sub)}>নগদ টাকায় দিন</p>
                <p className="mt-1 text-3xl font-bold">{fee}</p>
                <ol className={cn("mt-4 space-y-1.5 text-sm", style.sub)}>
                  <li>১. এখন ফর্ম জমা দিন, সাথে সাথে রোল নম্বর পাবেন।</li>
                  <li>২. আয়োজকদের কাছে টাকা দেওয়ার সময় রোল নম্বরটি বলুন।</li>
                  <li>৩. টাকা পাওয়ার পর অনুমোদন হবে, তখন এখান থেকে অ্যাডমিট কার্ড নামাতে পারবেন।</li>
                </ol>
              </div>
              <Input
                label="কার কাছে / কোথায় দেবেন (ঐচ্ছিক)"
                value={offlineNote}
                onChange={(e) => setOfflineNote(e.target.value)}
                maxLength={200}
                className="h-12"
              />
            </div>
          ) : (
            <div className="space-y-5">
              <div className={cn("relative overflow-hidden rounded-2xl p-5 text-white sm:p-6", style.panel)}>
                <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
                <p className={cn("relative text-sm font-medium", style.sub)}>
                  {payNumbers.length > 1 ? "নিচের নম্বরে" : "এই নম্বরে"} {METHOD_LABEL[method]}-এ{" "}
                  <span className="font-bold text-white">Send Money</span> করুন
                </p>
                <ul className="relative mt-3 space-y-2.5">
                  {payNumbers.map((n, i) => (
                    <li
                      key={n}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-3 rounded-xl px-3 py-2",
                        i === 0 ? "bg-white/15 ring-1 ring-white/30" : "bg-black/10",
                      )}
                    >
                      <span className="min-w-0">
                        {payNumbers.length > 1 && (
                          <span className={cn("block text-[11px] font-semibold uppercase tracking-wider", style.sub)}>
                            {i === 0 ? "১ম নম্বর" : `বিকল্প নম্বর ${["", "২", "৩", "৪", "৫"][i] ?? i + 1}`}
                          </span>
                        )}
                        <span className={cn("block font-mono font-bold tracking-wider", i === 0 ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl")}>
                          {n}
                        </span>
                      </span>
                      <CopyButton value={n} light />
                    </li>
                  ))}
                </ul>
                {payNumbers.length > 1 && (
                  <p className="relative mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs text-white">
                    প্রথম নম্বরে Send Money লিমিট শেষ হয়ে গেলে পরের নম্বরে পাঠান। যেকোনো একটি নম্বরে একবার পাঠালেই হবে।
                  </p>
                )}
                {feeAmount && (
                  <div className="relative mt-4 inline-flex items-baseline gap-2 rounded-xl bg-white/15 px-4 py-2">
                    <span className={cn("text-sm", style.sub)}>পরিমাণ</span>
                    <span className="text-2xl font-bold">{feeAmount}</span>
                  </div>
                )}
                <ol className={cn("relative mt-4 space-y-1 text-sm", style.sub)}>
                  <li>১. {METHOD_LABEL[method]} অ্যাপ বা {METHOD_USSD[method]} ডায়াল করে Send Money করুন।</li>
                  <li>২. টাকা পাঠানোর পর SMS-এ আসা Transaction ID (TrxID) নিচে লিখুন।</li>
                </ol>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="যে নম্বর থেকে পাঠিয়েছেন"
                  value={senderNumber}
                  onChange={(e) => { setSenderNumber(e.target.value); clearError("sender"); }}
                  onBlur={(e) => checkOnBlur("sender", e.target.value, (v) => senderError(v, method === "rocket"))}
                  error={errors.sender}
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  className="h-12"
                />
                <Input
                  label="Transaction ID (TrxID)"
                  value={transactionId}
                  onChange={(e) => { setTransactionId(e.target.value.toUpperCase()); clearError("trx"); }}
                  onBlur={(e) => checkOnBlur("trx", e.target.value, trxError)}
                  error={errors.trx}
                  autoCapitalize="characters"
                  placeholder="e.g. 9K7X2M4P1Q"
                  maxLength={MAX_TRX_LEN}
                  className="h-12 font-mono tracking-wider"
                />
              </div>
            </div>
          )}
        </Panel>

        {formError && (
          <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
            {formError}
          </p>
        )}

        <Panel className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="text-sm text-olympiad-700">
            <p className="font-semibold text-olympiad-900">{classLabel}</p>
            <p>
              ফি {fee} · {METHOD_LABEL[method]}
            </p>
          </div>
          <Button type="submit" size="lg" loading={submitting} className="w-full px-10 sm:w-auto">
            রেজিস্ট্রেশন জমা দিন →
          </Button>
        </Panel>
      </form>
    </Shell>
  );
}

function Shell({ hero, children }: { hero?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] pb-14">
      <div className="relative overflow-hidden bg-olympiad-900 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:32px_32px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-medal-500/20 blur-3xl"
        />
        <div className={cn("relative mx-auto max-w-3xl px-4 pt-10 sm:px-6", hero ? "pb-24" : "pb-20")}>
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-lg ring-4 ring-medal-500/40">
              <Image src={EGA.logo} alt={`${EGA.name} logo`} width={60} height={60} className="h-full w-full object-contain" />
            </span>
            <div>
              <p className="font-semibold uppercase tracking-[0.15em] text-medal-500">{EGA.name}</p>
              <p className="text-sm text-olympiad-100/80">
                <span className="font-semibold text-white">{EGA.byline}</span> · <span className="italic">{EGA.tagline}</span>
              </p>
            </div>
          </div>
          {hero && <div className="mt-8">{hero}</div>}
        </div>
      </div>
      <div className="relative mx-auto -mt-14 max-w-3xl space-y-6 px-4 sm:px-6">
        {children}
        <p className="text-center text-xs text-olympiad-500">{EGA.name} {EGA.byline}</p>
      </div>
    </div>
  );
}

export function EgaRegistrationClient() {
  return (
    <EgaGuard>
      <EgaContent />
    </EgaGuard>
  );
}
