import type { Metadata } from "next";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SupportFab } from "@/components/support/SupportFab";

export const metadata: Metadata = {
  title: "Shikhor",
  description: "Bangladesh's online olympiad platform for school and college students.",
};

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

/** shikhor.net: email/Google sessions, the Shikhor header and footer. */
export default function ShikhorLayout({ children }: { children: React.ReactNode }) {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
        <SupportFab />
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}
