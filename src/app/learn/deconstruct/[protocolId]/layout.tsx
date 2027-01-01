import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";

export function generateStaticParams() {
  return PROTOCOL_DECONSTRUCTIONS.map((p) => ({ protocolId: p.id }));
}
import {
  buildPageMetadata,
  canonicalUrl,
  safeJsonLd,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ protocolId: string }>;
}): Promise<Metadata> {
  const { protocolId } = await params;
  const proto = PROTOCOL_DECONSTRUCTIONS.find((p) => p.id === protocolId);
  if (!proto) {
    return buildPageMetadata({
      title: "Protocol Not Found",
      description: "Deconstruct production Ethereum smart contracts on Kovexi.",
      path: `/learn/deconstruct/${protocolId}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${proto.name} — Code X-Ray`,
    description: proto.summary,
    path: `/learn/deconstruct/${proto.id}`,
    keywords: [proto.protocol, proto.name, "smart contract audit", "DeFi internals"],
    type: "article",
  });
}

export default async function DeconstructProtocolLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ protocolId: string }>;
}) {
  const { protocolId } = await params;
  const proto = PROTOCOL_DECONSTRUCTIONS.find((p) => p.id === protocolId);
  if (!proto) notFound();
  const jsonLd = {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: `${proto.name} — Code X-Ray`,
        description: proto.summary,
        url: canonicalUrl(`/learn/deconstruct/${proto.id}`),
        isAccessibleForFree: true,
        publisher: {
          "@type": "EducationalOrganization",
          name: SITE_NAME,
          url: `${SITE_URL}/`,
        },
      };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      {children}
    </>
  );
}
