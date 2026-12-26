import { Saira, Anek_Bangla } from "next/font/google";
import "./globals.css";

/**
 * Root shell shared by both sites this app serves: shikhor.net (the
 * `(shikhor)` route group, with its own header, footer and email/Google
 * login) and ega.shikhor.net (`/ega`, reached through src/proxy.ts, with its
 * own chrome and phone login). Only the fonts live here, so neither site
 * inherits the other's navigation or session.
 *
 * Automated dual-font system. Both families are exposed as CSS variables on
 * `<html>`; `globals.css` chains them into one `font-family` stack so the
 * browser picks Anek Bangla for Bengali codepoints and Saira for everything
 * else — per glyph, no class switching, no script-detection JS.
 */
// Both are variable fonts: the `wght` axis is loaded whole (covers the
// 300–700 range the UI uses) without pinning discrete weight files.
const saira = Saira({
  subsets: ["latin"],
  variable: "--font-saira",
  display: "swap",
});

const anekBangla = Anek_Bangla({
  subsets: ["bengali", "latin"],
  variable: "--font-anek-bangla",
  display: "swap",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${saira.variable} ${anekBangla.variable}`}>
      <body>{children}</body>
    </html>
  );
}
