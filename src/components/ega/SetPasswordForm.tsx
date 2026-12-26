"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError } from "@/lib/api/client";
import { setPassword } from "@/lib/api/egaAuthApi";

/**
 * Set a first password, or change one (needs the current password). Used
 * right after a first sign-in and on the account page.
 */
export function SetPasswordForm({
  hasPassword,
  onDone,
  submitLabel,
}: {
  hasPassword: boolean;
  onDone: () => void;
  submitLabel?: string;
}) {
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
    if (pw !== pw2) return setError("দুইবার একই পাসওয়ার্ড লিখুন।");
    setBusy(true);
    try {
      await setPassword({ password: pw, ...(hasPassword ? { current_password: current } : {}) });
      onDone();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 400 && hasPassword
          ? "বর্তমান পাসওয়ার্ড সঠিক নয়।"
          : "পাসওয়ার্ড সেভ করা যায়নি। আবার চেষ্টা করুন।",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {hasPassword && (
        <Input
          label="বর্তমান পাসওয়ার্ড"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      )}
      <Input
        label={hasPassword ? "নতুন পাসওয়ার্ড" : "পাসওয়ার্ড"}
        type="password"
        autoComplete="new-password"
        placeholder="কমপক্ষে ৮ অক্ষর"
        value={pw}
        onChange={(e) => setPw(e.target.value)}
      />
      <Input
        label="আবার লিখুন"
        type="password"
        autoComplete="new-password"
        value={pw2}
        onChange={(e) => setPw2(e.target.value)}
      />
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <Button type="submit" size="lg" className="w-full" loading={busy} disabled={busy}>
        {submitLabel ?? (hasPassword ? "পাসওয়ার্ড পরিবর্তন করুন" : "পাসওয়ার্ড সেভ করুন")}
      </Button>
    </form>
  );
}
