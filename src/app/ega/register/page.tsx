import type { Metadata } from "next";
import { Suspense } from "react";
import { EgaRegistrationClient } from "./EgaRegistrationClient";

export const metadata: Metadata = {
  title: "রেজিস্ট্রেশন",
  description: "Register for the Education Grower Association Fifth Scholarship Examination (Class 9 & 10).",
};

export default function EgaRegistrationPage() {
  // useSearchParams (?class=9|10) needs a Suspense boundary for static rendering.
  return (
    <Suspense fallback={null}>
      <EgaRegistrationClient />
    </Suspense>
  );
}
