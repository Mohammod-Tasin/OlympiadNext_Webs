import { apiFetch } from "./client";
import { getDeviceFingerprint } from "@/lib/utils/fingerprint";
import type { AuthResponse } from "@/types/auth";

/**
 * ega.shikhor.net sign-in. Phone only: a 6-digit SMS code (which also
 * creates the account on first use), then optionally phone + password.
 * These routes use their own refresh cookie, so an EGA session never
 * touches a shikhor.net session in the same browser.
 */
export interface PhoneSessionResponse extends AuthResponse {
  new_account: boolean;
  has_password: boolean;
}

export function sendCode(phone: string) {
  return apiFetch<{ message: string }>("/api/auth/ega/send-otp", { method: "POST", body: { phone }, skipAuth: true });
}

export async function verifyCode(phone: string, otp: string) {
  const device_fingerprint = await getDeviceFingerprint();
  return apiFetch<PhoneSessionResponse>("/api/auth/ega/verify-otp", {
    method: "POST",
    body: { phone, otp, device_fingerprint },
    skipAuth: true,
  });
}

export async function passwordLogin(phone: string, password: string) {
  const device_fingerprint = await getDeviceFingerprint();
  return apiFetch<AuthResponse>("/api/auth/ega/login", {
    method: "POST",
    body: { phone, password, device_fingerprint },
    skipAuth: true,
  });
}

export function refresh() {
  return apiFetch<AuthResponse>("/api/auth/ega/refresh", { method: "POST", skipAuth: true });
}

export function logout() {
  return apiFetch<void>("/api/auth/ega/logout", { method: "POST", skipAuth: true });
}

/** First password needs nothing else; changing one needs the current
 * password or a fresh sign-in code. */
export function setPassword(body: { password: string; current_password?: string; otp?: string }) {
  return apiFetch<{ message: string }>("/api/user/password", { method: "PUT", body });
}
