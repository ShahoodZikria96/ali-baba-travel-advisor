import type { Metadata } from "next";
import { siteConfig } from "@/data/site";
import { primaryPhone } from "@/lib/whatsapp";
import type { Office } from "@/lib/types";

/** Canonical origin. Override with NEXT_PUBLIC_SITE_URL (no trailing slash). Non-www is canonical. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://alibabatraveladvisor.com").replace(/\/$/, "");

/** Absolute URL matching the static export's trailing-slash routes (files keep their extension). */
export function absoluteUrl(path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  const withSlash = p === "/" || p.endsWith("/") || /\.[a-z0-9]+$/i.test(p) ? p : `${p}/`;
  return `${SITE_URL}${withSlash}`;
}

export const MAX_TITLE_LENGTH = 60;
export const MAX_DESCRIPTION_LENGTH = 158;

/** First candidate that fits `max` characters (falls back to the last, shortest-intended one). */
export function fitTitle(candidates: string[], max = MAX_TITLE_LENGTH): string {
  return candidates.find((c) => c.length <= max) ?? candidates[candidates.length - 1];
}

/** Last ". " in `s` whose following character isn't a digit, so "Office No. 1" doesn't look like a sentence end. */
function lastSentenceEnd(s: string): number {
  let idx = s.length;
  for (;;) {
    idx = s.lastIndexOf(". ", idx - 1);
    if (idx === -1) return -1;
    const after = s.charCodeAt(idx + 2);
    if (after < 48 || after > 57) return idx;
  }
}

/** Cuts a meta description at a word boundary so it is not truncated mid-sentence in search results. */
export function clampDescription(text: string, max = MAX_DESCRIPTION_LENGTH): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const stop = Math.max(lastSentenceEnd(cut), cut.lastIndexOf(" — "), cut.lastIndexOf("; "));
  const base = stop > max * 0.6 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(" "));
  return base.replace(/[\s,;:—-]+$/, "") + (base.endsWith(".") ? "" : "…");
}

/** Appends the brand only when the full title still fits in a search result (≈60 characters). */
function resolveTitle(title: string): Metadata["title"] {
  return `${title} | ${siteConfig.name}`.length <= MAX_TITLE_LENGTH ? title : { absolute: title };
}

interface PageMetaInput {
  title: string;
  description: string;
  /** Path beginning with "/", used for canonical + og:url. */
  path: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
  /** hreflang alternates, e.g. { "en-PK": "/", "ur-PK": "/urdu" }. */
  languages?: Record<string, string>;
}

/**
 * Builds complete per-page metadata. Child `openGraph` replaces the parent's
 * object wholesale in Next.js, so siteName/locale are repeated here on purpose.
 */
export function pageMetadata({ title, description, path, image, type = "website", publishedTime, modifiedTime, noindex, languages }: PageMetaInput): Metadata {
  const url = absoluteUrl(path);
  const images = [{ url: absoluteUrl(image ?? "/og-default.png"), alt: title }];
  const desc = clampDescription(description);
  return {
    title: resolveTitle(title),
    description: desc,
    alternates: {
      canonical: url,
      ...(languages ? { languages: Object.fromEntries(Object.entries(languages).map(([k, v]) => [k, absoluteUrl(v)])) } : {}),
    },
    robots: noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type,
      url,
      title: `${title} | ${siteConfig.name}`,
      description: desc,
      siteName: siteConfig.name,
      locale: "en_PK",
      images,
      ...(type === "article" ? { publishedTime, modifiedTime } : {}),
    },
    twitter: { card: "summary_large_image", title: `${title} | ${siteConfig.name}`, description: desc, images: images.map((i) => i.url) },
  };
}

/** Serialises JSON-LD safely for inline <script> (prevents `</script>` breakouts). */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export const orgId = `${SITE_URL}/#organization`;
export const websiteId = `${SITE_URL}/#website`;

/**
 * The TravelAgency node for one office branch — shared by that office's own
 * location page and /contact, so the same `@id` describes an identical
 * entity wherever it is declared (no address/phone drift between pages).
 */
export function branchTravelAgencyJsonLd(
  office: Office,
  { email, areaServed, geo }: { email: string; areaServed?: string[]; geo?: { latitude: number; longitude: number } }
) {
  return {
    "@type": "TravelAgency",
    "@id": absoluteUrl(`/locations/${office.slug}`) + "#branch",
    name: `${siteConfig.name} — ${office.city}`,
    url: absoluteUrl(`/locations/${office.slug}`),
    parentOrganization: { "@id": orgId },
    telephone: primaryPhone(office.phone),
    email,
    hasMap: office.mapUrl,
    image: absoluteUrl("/brand/logo.webp"),
    address: { "@type": "PostalAddress", streetAddress: office.address, addressLocality: office.city, addressCountry: "PK" },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: siteConfig.openingHours.days,
      opens: siteConfig.openingHours.opens,
      closes: siteConfig.openingHours.closes,
    },
    ...(areaServed ? { areaServed: areaServed.map((name) => ({ "@type": "Place", name })) } : {}),
    ...(geo ? { geo: { "@type": "GeoCoordinates", ...geo } } : {}),
  };
}
