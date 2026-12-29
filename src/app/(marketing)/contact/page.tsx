import type { Metadata } from "next";
import { RelatedLinks } from "@/components/ui/RelatedLinks";
import { siteLinks } from "@/lib/related";
import { pageMetadata, absoluteUrl, orgId, branchTravelAgencyJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { FAQAccordion } from "@/components/ui/FAQAccordion";
import { VisaAssessmentForm } from "@/components/forms/VisaAssessmentForm";
import { siteConfig as bizConfig } from "@/data/site";
import { locationExtras } from "@/data/locationExtras";
import { getOffices, getSiteSettings, getFaqs, telHref, whatsappHref } from "@/lib/content";

export const metadata: Metadata = pageMetadata({
  title: "Contact Us – Call 0311-1666076",
  description: "Call or WhatsApp 0311-1666076 for a free consultation. Visit our Lahore, Islamabad, Wazirabad or Karachi offices, or email us. Same-day response.",
  path: "/contact",
});

export default async function ContactPage() {
  const [offices, siteConfig, generalFaqs] = await Promise.all([getOffices(), getSiteSettings(), getFaqs()]);

  // The HQ-level organisation (opening hours, social profiles) is described once in the site-wide TravelAgency
  // schema (@id orgId). This page exists so a visitor can reach any of the 4 offices, so its own mainEntity is
  // each office's own branch node — same shape and @id as that office's /locations page — not just the HQ.
  const branchNodes = offices.map((office) =>
    branchTravelAgencyJsonLd(office, {
      email: siteConfig.email,
      areaServed: locationExtras[office.slug]?.areasServed,
      geo: office.slug === "lahore" ? bizConfig.geo : undefined,
    })
  );
  const contactJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...branchNodes,
      {
        "@type": "ContactPage",
        "@id": `${absoluteUrl("/contact")}#contactpage`,
        url: absoluteUrl("/contact"),
        name: "Contact Ali Baba Travel Advisor",
        about: { "@id": orgId },
        mainEntity: branchNodes.map((node) => ({ "@id": node["@id"] })),
      },
    ],
  };

  return (
    <>
      <JsonLd data={contactJsonLd} />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />
      <PageHero
        eyebrow="Get in Touch"
        title="Contact Ali Baba Travel Advisor"
        description="Reach us by phone, WhatsApp, email, or visit any of our offices for a face-to-face consultation."
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href={telHref(siteConfig.phone)} variant="outline" icon={<Phone size={16} />}>{siteConfig.phone}</Button>
          <Button href={whatsappHref("Hello I want details.", siteConfig.whatsappNumber)} external variant="whatsapp">WhatsApp Us</Button>
          <Button href={`mailto:${siteConfig.email}`} variant="outline" icon={<Mail size={16} />}>Email Us</Button>
        </div>
      </PageHero>

      <Container className="grid grid-cols-1 gap-12 py-14 lg:grid-cols-[1fr_1fr]">
        <div>
          <h2 className="font-heading text-xl font-bold text-charcoal">Booking &amp; Enquiry Lines</h2>
          <ul className="mt-4 flex flex-wrap gap-2.5">
            {[siteConfig.phone, ...(siteConfig.phoneSecondary ? [siteConfig.phoneSecondary] : []), ...bizConfig.otherPhones]
              .filter((p, i, a) => a.findIndex((x) => x.replace(/\D/g, "") === p.replace(/\D/g, "")) === i)
              .map((p) => (
                <li key={p}>
                  <a href={telHref(p)} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-charcoal hover:border-primary hover:text-primary" translate="no">
                    <Phone size={14} /> {p}
                  </a>
                </li>
              ))}
          </ul>

          <h2 className="mt-10 font-heading text-xl font-bold text-charcoal">Our Offices</h2>
          <div className="mt-5 space-y-4">
            {offices.map((o) => (
              <div key={o.slug} className="rounded-[var(--radius-md)] border border-border bg-surface p-5">
                <p className="font-heading text-base font-bold text-charcoal">{o.city}</p>
                <div className="mt-2.5 space-y-1.5 text-sm text-text-muted">
                  <p className="flex items-start gap-2">
                    <MapPin size={15} className="mt-0.5 shrink-0" /> {o.address}
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock size={15} className="shrink-0" /> {o.hours}
                  </p>
                  <a href={telHref(o.phone)} className="flex items-center gap-2 hover:text-primary">
                    <Phone size={15} className="shrink-0" /> {o.phone}
                  </a>
                </div>
              </div>
            ))}
          </div>

          <h2 className="mt-10 font-heading text-xl font-bold text-charcoal">Contact FAQs</h2>
          <div className="mt-4">
            <FAQAccordion items={generalFaqs.slice(4, 8)} />
          </div>
        </div>

        <div className="h-fit rounded-[var(--radius-lg)] border border-border bg-surface p-6">
          <h2 className="font-heading text-lg font-bold text-charcoal">Send a General Enquiry</h2>
          <p className="mt-1.5 text-sm text-text-muted">Tell us how we can help and we&rsquo;ll get back to you.</p>
          <div className="mt-5">
            <VisaAssessmentForm whatsappNumber={siteConfig.whatsappNumber} />
          </div>
        </div>
      </Container>
      <RelatedLinks title="Before You Visit" links={siteLinks(["consultation", "visas", "consultancy", "about", "faqs", "urdu"])} />
    </>
  );
}
