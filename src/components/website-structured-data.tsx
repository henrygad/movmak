import { MOVMAK_CONTACT_EMAIL } from "@/lib/public-contact";
import { MOVMAK_SITE_URL } from "@/lib/seo";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${MOVMAK_SITE_URL}/#organization`,
      name: "Movmak",
      url: `${MOVMAK_SITE_URL}/`,
      description: "Visitor management software for estates and organizations.",
      logo: `${MOVMAK_SITE_URL}/brand/movmak-mark.svg`,
      email: MOVMAK_CONTACT_EMAIL,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales and support",
        email: MOVMAK_CONTACT_EMAIL,
        url: `${MOVMAK_SITE_URL}/contact`,
        availableLanguage: ["English"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${MOVMAK_SITE_URL}/#website`,
      name: "Movmak",
      url: `${MOVMAK_SITE_URL}/`,
      inLanguage: "en-NG",
      publisher: { "@id": `${MOVMAK_SITE_URL}/#organization` },
    },
  ],
};

export function WebsiteStructuredData() {
  const data = JSON.stringify(structuredData).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />;
}
