/**
 * Help lines. Each site has its own and never shows the other's:
 * shikhor.net uses Shikhor's number (also its bKash/Nagad number); ega.shikhor.net
 * uses the EGA help line. Both are on WhatsApp.
 */
export interface SupportLine {
  /** As people read it: 01516-568915 */
  display: string;
  /** For tel: links */
  tel: string;
  /** wa.me number (no +), or null when the line is not on WhatsApp */
  whatsapp: string | null;
}

export const SHIKHOR_SUPPORT: SupportLine = {
  display: "01516-568915",
  tel: "+8801516568915",
  whatsapp: "8801516568915",
};

export const EGA_SUPPORT: SupportLine = {
  display: "01518-961553",
  tel: "+8801518961553",
  whatsapp: "8801518961553",
};

export function whatsappLink(line: SupportLine, text?: string): string | null {
  if (!line.whatsapp) return null;
  return `https://wa.me/${line.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
