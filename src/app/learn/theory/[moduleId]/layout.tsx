import type { Metadata } from "next";
import { THEORY_MODULES } from "@/data/theory/modules";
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
  params: Promise<{ moduleId: string }>;
}): Promise<Metadata> {
  const { moduleId } = await params;
  const mod = THEORY_MODULES.find((m) => m.id === moduleId);
  if (!mod) {
    return buildPageMetadata({
      title: "Theory Module Not Found",
      description: "Explore Ethereum and Solidity theory modules on Kovexi.",
      path: `/learn/theory/${moduleId}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `Module ${mod.number}: ${mod.title}`,
    description: mod.subtitle,
    path: `/learn/theory/${mod.id}`,
    keywords: [mod.title, "Ethereum", "Solidity", "EVM"],
    type: "article",
  });
}

export default async function TheoryModuleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ moduleId: string }>;
}) {
  const { moduleId } = await params;
  const mod = THEORY_MODULES.find((m) => m.id === moduleId);
  const jsonLd = mod
    ? {
        "@context": "https://schema.org",
        "@type": "Course",
        name: `Module ${mod.number}: ${mod.title}`,
        description: mod.subtitle,
        url: canonicalUrl(`/learn/theory/${mod.id}`),
        provider: {
          "@type": "EducationalOrganization",
          name: SITE_NAME,
          url: `${SITE_URL}/`,
        },
        educationalLevel: mod.difficulty,
        isAccessibleForFree: true,
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
      )}
      {children}
    </>
  );
}
