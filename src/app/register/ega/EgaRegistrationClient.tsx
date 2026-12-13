"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FileInput } from "@/components/ui/FileInput";
import { ApiError, openProtectedFile } from "@/lib/api/client";
import { uploadUserFile } from "@/lib/api/userApi";
import { cn } from "@/lib/utils/cn";
import {
  getMyRegistrations,
  getRegistrationEventById,
  submitScholarshipRegistration,
} from "@/lib/api/registrationsApi";
import { EGA, egaClass } from "@/config/ega";
import type {
  Gender,
  Registration,
  RegistrationEvent,
  ScholarshipPaymentMethod,
} from "@/types/registration";

const MAX_SIGNATURE_BYTES = 5 * 1024 * 1024;
const SIGNATURE_TYPES = ["image/jpeg", "image/png"];
const MAX_BIRTH_CERT_BYTES = 10 * 1024 * 1024;
const BIRTH_CERT_TYPES = ["image/jpeg", "image/png", "application/pdf"];
// Printed on the PDF admit card with standard fonts (no Bangla glyphs).
const LATIN_TEXT = /^[A-Za-z0-9 .,'()&/-]+$/;

const METHOD_LABEL: Record<ScholarshipPaymentMethod, string> = {
  bkash: "bKash",
  nagad: "Nagad",
  offline: "Offline (নগদ টাকা)",
};

// Same shape rules as the payment page; the admin still checks every one.
const TRX_PATTERN: Record<"bkash" | "nagad", RegExp> = {
  bkash: /^[A-Z0-9]{10}$/,
  nagad: /^[A-Z0-9]{8,14}$/,
};

function normalizeMobile(raw: string): string | null {
  let n = raw.replace(/[\s-]/g, "").replace(/^\+/, "");
  if (n.startsWith("880")) n = "0" + n.slice(3);
  return /^01[3-9]\d{8}$/.test(n) ? n : null;
}

type FieldErrors = Partial<
  Record<"name" | "gender" | "school" | "guardian" | "guardianMobile" | "signature" | "birthCert" | "sender" | "trx", string>
>;

const STATUS_COPY: Record<Registration["status"], { label: string; className: string; help: string }> = {
  pending: {
    label: "পেমেন্ট যাচাই চলছে · Pending",
    className: "bg-amber-50 text-amber-700 ring-amber-600/20",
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

function RegisteredCard({ reg, classLabel }: { reg: Registration; classLabel: string }) {
  const status = STATUS_COPY[reg.status];
  return (
    <Card>
      <CardHeader>
        <p className="text-sm font-medium text-olympiad-500">{EGA.examTitle} · {classLabel}</p>
        <h1 className="text-2xl font-bold text-olympiad-900">রেজিস্ট্রেশন সম্পন্ন হয়েছে</h1>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-2xl border border-olympiad-100 bg-olympiad-50 p-5 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-olympiad-500">Roll No · রোল নম্বর</p>
          <p className="mt-1 font-mono text-4xl font-bold tracking-[0.3em] text-olympiad-900">{reg.roll_number ?? "—"}</p>
          <p className="mt-2 text-sm text-olympiad-700">রোল নম্বরটি লিখে রাখুন। অফলাইনে টাকা দিলে এই রোল নম্বর বলুন।</p>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label="Name" value={reg.applicant_name ?? "—"} />
          <Detail label="Class" value={classLabel} />
          <Detail label="School" value={reg.school_name ?? "—"} />
          <Detail label="Payment" value={METHOD_LABEL[reg.payment_method] + (reg.transaction_id ? ` · ${reg.transaction_id}` : "")} />
        </dl>
        <div>
          <span className={cn("inline-flex rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset", status.className)}>
            {status.label}
          </span>
          <p className="mt-2 text-sm text-olympiad-700">{status.help}</p>
        </div>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-3">
        {reg.admit_card_url && (
          <Button onClick={() => void openProtectedFile(reg.admit_card_url!).catch(() => undefined)}>
            Download admit card
          </Button>
        )}
        <Link href="/dashboard">
          <Button variant="outline">Go to dashboard</Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-olympiad-900">{value}</dd>
    </div>
  );
}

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
  const [signature, setSignature] = useState<File | null>(null);
  const [birthCert, setBirthCert] = useState<File | null>(null);
  const [method, setMethod] = useState<ScholarshipPaymentMethod>("offline");
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [offlineNote, setOfflineNote] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!cls) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [ev, mine] = await Promise.all([getRegistrationEventById(cls.eventId), getMyRegistrations()]);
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
        <Card>
          <CardHeader>
            <h1 className="text-2xl font-bold text-olympiad-900">শ্রেণি নির্বাচন করুন</h1>
            <p className="text-olympiad-700">{EGA.name} · {EGA.examTitle}</p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {EGA.classes.map((c) => (
              <Button key={c.key} size="lg" onClick={() => router.replace(`/register/ega?class=${c.key}`)}>
                {c.label} · {c.labelBn}
              </Button>
            ))}
          </CardContent>
        </Card>
      </Shell>
    );
  }

  const classLabel = `${cls.label} (${cls.labelBn})`;
  const methods: ScholarshipPaymentMethod[] = event
    ? ([
        event.allow_offline_payment ? "offline" : null,
        event.bkash_number ? "bkash" : null,
        event.nagad_number ? "nagad" : null,
      ].filter(Boolean) as ScholarshipPaymentMethod[])
    : [];
  const fee = event && event.registration_fee > 0 ? `৳ ${event.registration_fee}` : "শীঘ্রই জানানো হবে";
  const payNumber = method === "bkash" ? event?.bkash_number : method === "nagad" ? event?.nagad_number : "";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event || !cls) return;
    setFormError(null);

    const next: FieldErrors = {};
    const cleanName = name.trim().replace(/\s+/g, " ");
    if (!cleanName) next.name = "শিক্ষার্থীর নাম লিখুন।";
    else if (!LATIN_TEXT.test(cleanName)) next.name = "নাম ইংরেজি অক্ষরে লিখুন (অ্যাডমিট কার্ডে ছাপা হবে)।";
    if (!gender) next.gender = "ছেলে না মেয়ে নির্বাচন করুন।";
    if (!school.trim()) next.school = "স্কুলের নাম লিখুন।";
    else if (!LATIN_TEXT.test(school.trim())) next.school = "স্কুলের নাম ইংরেজি অক্ষরে লিখুন।";
    if (!guardian.trim()) next.guardian = "অভিভাবকের নাম লিখুন।";
    const mobile = normalizeMobile(guardianMobile);
    if (!mobile) next.guardianMobile = "সঠিক মোবাইল নম্বর দিন, যেমন 01712345678।";
    if (!signature) next.signature = "স্বাক্ষরের ছবি আপলোড করুন।";
    else if (!SIGNATURE_TYPES.includes(signature.type)) next.signature = "শুধু JPG বা PNG ছবি।";
    else if (signature.size > MAX_SIGNATURE_BYTES) next.signature = "ছবি ৫ MB এর কম হতে হবে।";
    if (!birthCert) next.birthCert = "জন্মনিবন্ধন সনদ আপলোড করুন।";
    else if (!BIRTH_CERT_TYPES.includes(birthCert.type)) next.birthCert = "শুধু JPG, PNG বা PDF ফাইল।";
    else if (birthCert.size > MAX_BIRTH_CERT_BYTES) next.birthCert = "ফাইল ১০ MB এর কম হতে হবে।";

    let sender = "";
    let trx = "";
    if (method !== "offline") {
      sender = normalizeMobile(senderNumber) ?? "";
      if (!sender) next.sender = "যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি দিন।";
      trx = transactionId.trim().toUpperCase();
      if (!TRX_PATTERN[method].test(trx)) next.trx = "Transaction ID সঠিক নয়।";
    }

    setErrors(next);
    if (Object.keys(next).length > 0 || !signature || !birthCert || !gender || !mobile) return;

    setSubmitting(true);
    try {
      const uploaded = await uploadUserFile(signature);
      const birthUploaded = await uploadUserFile(birthCert);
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
        birth_certificate_url: birthUploaded.url,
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

  return (
    <Shell>
      {loading ? (
        <Card><CardContent className="py-12 text-center text-olympiad-700">লোড হচ্ছে…</CardContent></Card>
      ) : loadError ? (
        <Card>
          <CardContent className="space-y-4 py-10 text-center">
            <p className="text-red-600">{loadError}</p>
            <Button onClick={() => void load()}>আবার চেষ্টা করুন</Button>
          </CardContent>
        </Card>
      ) : existing ? (
        <RegisteredCard reg={existing} classLabel={classLabel} />
      ) : !event || !event.is_active ? (
        <Card>
          <CardContent className="space-y-2 py-10 text-center">
            <p className="text-lg font-semibold text-olympiad-900">{classLabel} রেজিস্ট্রেশন এখনও শুরু হয়নি।</p>
            <p className="text-olympiad-700">শীঘ্রই শুরু হবে। পরে আবার দেখুন।</p>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <Card>
            <CardHeader>
              <p className="text-sm font-medium text-olympiad-500">{EGA.examTitle} · {EGA.examTitleBn}</p>
              <h1 className="text-2xl font-bold text-olympiad-900">{classLabel} রেজিস্ট্রেশন</h1>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <Detail label="Fee · ফি" value={fee} />
                <Detail label="Venue · কেন্দ্র" value={event.venue || EGA.venue} />
                <Detail label="Date · তারিখ" value={event.date_tbd ? event.event_date_text || "শীঘ্রই ঘোষণা হবে" : new Date(event.event_date).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" })} />
              </dl>
            </CardHeader>
            <CardContent className="space-y-6">
              <section className="space-y-4">
                <h2 className="font-semibold text-olympiad-900">শিক্ষার্থীর তথ্য</h2>
                <Input label="Student's name in English (অ্যাডমিট কার্ডে যেভাবে ছাপা হবে)" placeholder="e.g. Most. Zannati Khatun" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={255} autoComplete="name" />
                <fieldset>
                  <legend className="text-sm font-medium text-olympiad-900">Gender · লিঙ্গ</legend>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {(["male", "female"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        aria-pressed={gender === g}
                        className={cn(
                          "rounded-xl border px-4 py-3 text-sm font-medium transition",
                          gender === g ? "border-olympiad-500 bg-olympiad-50 text-olympiad-900" : "border-olympiad-100 text-olympiad-700 hover:border-olympiad-300",
                        )}
                      >
                        {g === "male" ? "ছেলে · Male" : "মেয়ে · Female"}
                      </button>
                    ))}
                  </div>
                  {errors.gender && <p className="mt-1 text-sm text-red-600">{errors.gender}</p>}
                </fieldset>
                <Input label="School name in English · স্কুলের নাম (ইংরেজিতে)" value={school} onChange={(e) => setSchool(e.target.value)} error={errors.school} maxLength={255} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Guardian's name · অভিভাবকের নাম" value={guardian} onChange={(e) => setGuardian(e.target.value)} error={errors.guardian} maxLength={255} />
                  <Input label="Guardian's mobile · অভিভাবকের মোবাইল" value={guardianMobile} onChange={(e) => setGuardianMobile(e.target.value)} error={errors.guardianMobile} inputMode="tel" placeholder="01XXXXXXXXX" />
                </div>
                <FileInput
                  label="Student's signature · শিক্ষার্থীর স্বাক্ষর"
                  hint="সাদা কাগজে কালো কলমে স্বাক্ষর করে ছবি তুলুন (JPG বা PNG, ৫ MB এর কম)। এটি অ্যাডমিট কার্ডে ছাপা হবে।"
                  accept="image/jpeg,image/png"
                  file={signature}
                  onFileChange={setSignature}
                  error={errors.signature}
                  required
                />
                <FileInput
                  label="Birth registration certificate · জন্মনিবন্ধন সনদ"
                  hint="জন্মনিবন্ধন সনদের পরিষ্কার ছবি বা স্ক্যান (JPG, PNG বা PDF, ১০ MB এর কম)। শুধু আয়োজকরা যাচাইয়ের জন্য দেখবেন।"
                  accept="image/jpeg,image/png,application/pdf"
                  file={birthCert}
                  onFileChange={setBirthCert}
                  error={errors.birthCert}
                  required
                />
              </section>

              <section className="space-y-4">
                <h2 className="font-semibold text-olympiad-900">পেমেন্ট · Payment</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {methods.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      aria-pressed={method === m}
                      className={cn(
                        "rounded-xl border px-4 py-3 text-sm font-medium transition",
                        method === m ? "border-olympiad-500 bg-olympiad-50 text-olympiad-900" : "border-olympiad-100 text-olympiad-700 hover:border-olympiad-300",
                      )}
                    >
                      {METHOD_LABEL[m]}
                    </button>
                  ))}
                </div>
                {method === "offline" ? (
                  <div className="space-y-3 rounded-xl bg-olympiad-50 p-4 text-sm text-olympiad-800">
                    <p>ফর্ম জমা দিলেই আপনার রোল নম্বর দেখানো হবে। আয়োজকদের কাছে নগদ ফি ({fee}) দেওয়ার সময় রোল নম্বরটি বলুন। টাকা পাওয়ার পর রেজিস্ট্রেশন অনুমোদিত হবে এবং অ্যাডমিট কার্ড পাওয়া যাবে।</p>
                    <Input label="কার কাছে / কোথায় দেবেন (ঐচ্ছিক)" value={offlineNote} onChange={(e) => setOfflineNote(e.target.value)} maxLength={200} />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="rounded-xl bg-olympiad-50 p-4 text-sm text-olympiad-800">
                      {METHOD_LABEL[method]} নম্বর <span className="font-mono font-semibold">{payNumber}</span> এ {fee} Send Money করুন, তারপর নিচের তথ্য দিন।
                    </p>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input label="যে নম্বর থেকে পাঠিয়েছেন" value={senderNumber} onChange={(e) => setSenderNumber(e.target.value)} error={errors.sender} inputMode="tel" placeholder="01XXXXXXXXX" />
                      <Input label="Transaction ID" value={transactionId} onChange={(e) => setTransactionId(e.target.value.toUpperCase())} error={errors.trx} autoCapitalize="characters" />
                    </div>
                  </div>
                )}
              </section>

              {formError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p>}
            </CardContent>
            <CardFooter>
              <Button type="submit" size="lg" loading={submitting} className="w-full sm:w-auto">
                রেজিস্ট্রেশন জমা দিন
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-olympiad-50/40 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Image src={EGA.logo} alt={`${EGA.name} logo`} width={56} height={56} className="h-14 w-14 rounded-full object-contain" />
          <div>
            <p className="font-semibold text-olympiad-900">{EGA.name}</p>
            <p className="text-sm italic text-olympiad-500">{EGA.tagline}</p>
          </div>
        </div>
        {children}
        <p className="text-center text-xs text-olympiad-500">Registered &amp; managed via Shikhor · www.shikhor.net</p>
      </div>
    </div>
  );
}

export function EgaRegistrationClient() {
  return (
    <ProtectedRoute>
      <EgaContent />
    </ProtectedRoute>
  );
}
