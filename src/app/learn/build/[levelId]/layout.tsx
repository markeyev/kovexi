import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BUILD_LEVELS } from "@/data/build/levels";

export function generateStaticParams() {
  return BUILD_LEVELS.map((l) => ({ levelId: l.id }));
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
  params: Promise<{ levelId: string }>;
}): Promise<Metadata> {
  const { levelId } = await params;
  const lvl = BUILD_LEVELS.find((l) => l.id === levelId);
  if (!lvl) {
    return buildPageMetadata({
      title: "Builder Level Not Found",
      description: "Interactive EVM-graded Solidity challenges on Kovexi.",
      path: `/learn/build/${levelId}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `Level ${lvl.number}: ${lvl.title}`,
    description: lvl.summary,
    path: `/learn/build/${lvl.id}`,
    keywords: [lvl.title, "Solidity challenge", "EVM grader"],
    type: "article",
  });
}

export default async function BuildLevelLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ levelId: string }>;
}) {
  const { levelId } = await params;
  const lvl = BUILD_LEVELS.find((l) => l.id === levelId);
  if (levelId !== "deployment-playbook" && !lvl) notFound();
  const jsonLd = lvl
    ? {
        "@context": "https://schema.org",
        "@type": "LearningResource",
        name: `Level ${lvl.number}: ${lvl.title}`,
        description: lvl.summary,
        url: canonicalUrl(`/learn/build/${lvl.id}`),
        learningResourceType: "Interactive Coding Lab",
        isAccessibleForFree: true,
        provider: {
          "@type": "EducationalOrganization",
          name: SITE_NAME,
          url: `${SITE_URL}/`,
        },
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
