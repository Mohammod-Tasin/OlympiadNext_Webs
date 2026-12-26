"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { OtpInput } from "@/components/auth/OtpInput";
import { SetPasswordForm } from "@/components/ega/SetPasswordForm";
import { safeNext } from "@/components/ega/EgaGuard";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/useAuth";
import { useEgaAuth } from "@/lib/auth/EgaAuthProvider";
import { cn } from "@/lib/utils/cn";

type Step = "phone" | "code" | "password-offer";
type Mode = "code" | "password";

const PHONE_RE = /^01[3-9]\d{8}$/;
function normalize(raw: string): string {
  let n = raw.replace(/[\s-]/g, "").replace(/^\+/, "");
  if (n.startsWith("880")) n = "0" + n.slice(3);
  return n;
}
const RESEND_SECONDS = 60;

export function EgaLoginClient() {
  const router = useRouter();
  const params = useSearchParams();
  const { status } = useAuth();
  const { sendCode, verifyCode, passwordLogin } = useEgaAuth();

  const [mode, setMode] = useState<Mode>("code");
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [newAccount, setNewAccount] = useState(false);

  const next = safeNext(params.get("next"), "");
  const goOn = (isNew: boolean) => router.replace(next || (isNew ? "/register" : "/dashboard"));

  // Already signed in (e.g. opened /login from a bookmark): move on.
  useEffect(() => {
    if (status === "authenticated" && step === "phone") router.replace(next || "/dashboard");
  }, [status, step, next, router]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const phoneOk = PHONE_RE.test(normalize(phone));

  async function requestCode(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!phoneOk) return setError("সঠিক মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)।");
    setBusy(true);
    try {
      await sendCode(normalize(phone));
      setStep("code");
      setCode("");
      setWait(RESEND_SECONDS);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setError(err.message.includes("too many") ? "এই নম্বরে অনেকবার কোড পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" : "এক মিনিট পর আবার কোড চাইতে পারবেন।");
        if (step === "phone") setStep("code");
      } else {
        setError("কোড পাঠানো যায়নি। নম্বরটি দেখে আবার চেষ্টা করুন।");
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(e?: FormEvent) {
    e?.preventDefault();
    if (code.length !== 6) return setError("৬ সংখ্যার কোডটি দিন।");
    setError(null);
    setBusy(true);
    try {
      const res = await verifyCode(normalize(phone), code);
      setNewAccount(res.newAccount);
      if (!res.hasPassword) setStep("password-offer");
      else goOn(false);
    } catch {
      setError("কোডটি সঠিক নয় বা মেয়াদ শেষ। আবার চেষ্টা করুন বা নতুন কোড নিন।");
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!phoneOk) return setError("সঠিক মোবাইল নম্বর দিন।");
    if (!password) return setError("পাসওয়ার্ড দিন।");
    setBusy(true);
    try {
      await passwordLogin(normalize(phone), password);
      goOn(false);
    } catch (err) {
      setError(
        err instanceof ApiError && err.message.includes("no password")
          ? "এই নম্বরে এখনো পাসওয়ার্ড সেট করা হয়নি। SMS কোড দিয়ে লগ ইন করুন।"
          : "নম্বর বা পাসওয়ার্ড সঠিক নয়।",
      );
    } finally {
      setBusy(false);
    }
  }

  // Auto-submit once all six digits are in.
  useEffect(() => {
    if (step === "code" && code.length === 6 && !busy) void submitCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl bg-white p-6 shadow-xl ring-1 ring-black/5 sm:p-8">
        {step === "password-offer" ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">✓ লগ ইন সফল</p>
            <h1 className="mt-2 text-2xl font-bold text-olympiad-900">একটি পাসওয়ার্ড সেট করবেন?</h1>
            <p className="mt-2 text-sm text-olympiad-700">
              পরের বার SMS কোড ছাড়াই নম্বর আর পাসওয়ার্ড দিয়ে লগ ইন করতে পারবেন। চাইলে পরে অ্যাকাউন্ট পেজ থেকেও সেট করা যাবে।
            </p>
            <div className="mt-6">
              <SetPasswordForm hasPassword={false} onDone={() => goOn(newAccount)} submitLabel="সেভ করে এগিয়ে যান" />
            </div>
            <button
              type="button"
              onClick={() => goOn(newAccount)}
              className="mt-4 w-full rounded-full py-2 text-sm font-medium text-olympiad-700 hover:bg-olympiad-50"
            >
              এখন না, পরে করব →
            </button>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-olympiad-900">লগ ইন</h1>
            <p className="mt-1 text-sm text-olympiad-700">নতুন হলে কোড দিলেই অ্যাকাউন্ট তৈরি হয়ে যাবে।</p>

            <div className="mt-6 grid grid-cols-2 rounded-full bg-olympiad-50 p-1 text-sm font-medium" role="tablist">
              {(["code", "password"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => {
                    setMode(m);
                    setStep("phone");
                    setError(null);
                  }}
                  className={cn("rounded-full py-2 transition", mode === m ? "bg-white text-olympiad-900 shadow-sm" : "text-olympiad-600")}
                >
                  {m === "code" ? "SMS কোড" : "পাসওয়ার্ড"}
                </button>
              ))}
            </div>

            {mode === "code" && step === "phone" && (
              <form onSubmit={requestCode} className="mt-6 space-y-4" noValidate>
                <Input
                  label="মোবাইল নম্বর"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="017XXXXXXXX"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setError(null);
                  }}
                />
                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
                <Button type="submit" size="lg" className="w-full" loading={busy} disabled={busy}>
                  কোড পাঠান
                </Button>
              </form>
            )}

            {mode === "code" && step === "code" && (
              <form onSubmit={submitCode} className="mt-6 space-y-4" noValidate>
                <p className="text-sm text-olympiad-700">
                  <span className="font-semibold text-olympiad-900">{normalize(phone)}</span> নম্বরে পাঠানো ৬ সংখ্যার কোডটি দিন।{" "}
                  <button type="button" onClick={() => setStep("phone")} className="font-medium text-olympiad-600 underline underline-offset-2">
                    নম্বর বদলান
                  </button>
                </p>
                <OtpInput value={code} onChange={(v) => { setCode(v); setError(null); }} disabled={busy} />
                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
                <Button type="submit" size="lg" className="w-full" loading={busy} disabled={busy || code.length !== 6}>
                  লগ ইন করুন
                </Button>
                <p className="text-center text-sm text-olympiad-700">
                  কোড আসেনি?{" "}
                  {wait > 0 ? (
                    <span className="text-olympiad-500">{wait} সেকেন্ড পর আবার পাঠানো যাবে</span>
                  ) : (
                    <button type="button" onClick={() => void requestCode()} className="font-semibold text-olympiad-800 underline underline-offset-2" disabled={busy}>
                      আবার পাঠান
                    </button>
                  )}
                </p>
              </form>
            )}

            {mode === "password" && (
              <form onSubmit={submitPassword} className="mt-6 space-y-4" noValidate>
                <Input
                  label="মোবাইল নম্বর"
                  type="tel"
                  inputMode="tel"
                  autoComplete="username"
                  placeholder="017XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Input
                  label="পাসওয়ার্ড"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
                <Button type="submit" size="lg" className="w-full" loading={busy} disabled={busy}>
                  লগ ইন করুন
                </Button>
                <p className="text-center text-xs text-olympiad-500">পাসওয়ার্ড ভুলে গেলে SMS কোড দিয়ে লগ ইন করুন।</p>
              </form>
            )}
          </>
        )}
      </div>
      <p className="mt-6 text-center text-xs text-olympiad-500">
        লগ ইন করলে আপনি আমাদের শর্তাবলি মেনে নিচ্ছেন। আপনার নম্বর শুধু এই পরীক্ষার কাজে ব্যবহার হবে।
      </p>
    </div>
  );
}
