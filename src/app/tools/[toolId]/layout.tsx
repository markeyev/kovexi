import type { Metadata } from "next";
import React from "react";
import { getEvmToolById } from "@/data/tools/catalog";
import {
  buildPageMetadata,
  canonicalUrl,
  safeJsonLd,
  SITE_NAME,
} from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ toolId: string }>;
}): Promise<Metadata> {
  const { toolId } = await params;
  const tool = getEvmToolById(toolId);
  if (!tool) {
    return buildPageMetadata({
      title: "Tool Not Found",
      description: "The requested EVM tool could not be found.",
      path: "/tools",
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: tool.title,
    description: tool.description,
    path: `/tools/${tool.id}`,
    keywords: tool.keywords,
  });
}

export default async function ToolDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ toolId: string }>;
}) {
  const { toolId } = await params;
  const tool = getEvmToolById(toolId);

  const jsonLd = tool
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebApplication",
            name: tool.title,
            applicationCategory: "DeveloperApplication",
            operatingSystem: "Any (browser-based)",
            isAccessibleForFree: true,
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
            },
            url: canonicalUrl(`/tools/${tool.id}`),
            description: tool.description,
            provider: {
              "@type": "Organization",
              name: SITE_NAME,
              url: canonicalUrl("/"),
            },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: canonicalUrl("/"),
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "EVM Tools",
                item: canonicalUrl("/tools"),
              },
              {
                "@type": "ListItem",
                position: 3,
                name: tool.title,
                item: canonicalUrl(`/tools/${tool.id}`),
              },
            ],
          },
        ],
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
