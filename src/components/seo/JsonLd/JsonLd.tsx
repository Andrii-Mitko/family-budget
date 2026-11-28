import { SITE_NAME, SITE_URL } from "@/lib/site";

type JsonLdProps = {
  description: string;
};

export default function JsonLd({ description }: JsonLdProps) {
  const data = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    description,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "UAH" },
  };

  return (
    <script
      type="application/ld+json"
      // "<" екрануємо, щоб дані не закрили тег script
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
