import Link from "next/link";
import { BrandLogo } from "@/components/common/BrandLogo";
import { ABOUT_LINKS } from "@/data/navLinks";
import { SHIKHOR_SUPPORT, whatsappLink } from "@/config/support";
import { PhoneIcon, WhatsAppIcon } from "@/components/support/icons";

/** Mirrors Navbar.tsx's link order. The footer has no dropdown, so About's
 * three sub-links are appended flat rather than nested under one item. */
const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/champions", label: "Champions" },
  { href: "/rules", label: "Guidelines" },
  ...ABOUT_LINKS,
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-olympiad-900 text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          {/* Assets are dark navy, so sit them on a light chip against the dark footer. */}
          <BrandLogo className="w-fit rounded-xl bg-white p-2 shadow-sm" label="Shikhor home" />
          <p className="mt-3 text-sm text-olympiad-50">
            Empowering students through competitive academic olympiads.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-olympiad-50">Quick Links</h4>
          <ul className="mt-3 flex flex-col gap-2">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-white/80 transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wide text-olympiad-50">Customer Service</h4>
          <p className="mt-3 text-sm text-white/70">যেকোনো প্রশ্নে কল বা WhatsApp করুন</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`tel:${SHIKHOR_SUPPORT.tel}`}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-olympiad-900 transition hover:bg-medal-50"
            >
              <PhoneIcon className="h-4 w-4" />
              {SHIKHOR_SUPPORT.display}
            </a>
            <a
              href={whatsappLink(SHIKHOR_SUPPORT) ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1fbe5a]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
          <ul className="mt-4 flex flex-col gap-1.5 text-sm text-white/80">
            <li>
              <a href="mailto:admins.shikhor@gmail.com" className="transition-colors hover:text-white">
                admins.shikhor@gmail.com
              </a>
            </li>
            <li>RUET, Rajshahi 6204</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/60 sm:px-6">
        <span>&copy; {year} Shikhor. All rights reserved.</span>
      </div>
    </footer>
  );
}
