// Pure formatting helpers with no server-only dependencies (safe to import
// from Client Components). Do not import Prisma or anything from
// "@/lib/content" here — this file must stay bundleable in the browser.

export function whatsappHref(message: string, whatsappNumber: string) {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/** First number when a phone field holds more than one, comma-separated (e.g. a main + secondary number stored together). */
export function primaryPhone(phone: string): string {
  return phone.split(",")[0].trim();
}

export function telHref(phone: string) {
  return `tel:${primaryPhone(phone).replace(/\s/g, "")}`;
}
