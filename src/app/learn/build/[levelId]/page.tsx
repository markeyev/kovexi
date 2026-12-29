"use client";

import React, { use } from "react";
import Link from "next/link";
import { BuilderWorkspace } from "@/components/build/BuilderWorkspace";
import { BUILD_LEVELS } from "@/data/build/levels";
import DeploymentPlaybookPage from "../deployment-playbook/page";

export default function BuildLevelPage({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  const { levelId } = use(params);

  if (levelId === "deployment-playbook") {
    return <DeploymentPlaybookPage />;
  }

  const level = BUILD_LEVELS.find((l) => l.id === levelId);

  if (!level) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <h1 className="font-editorial text-2xl font-medium text-[#1A1A1D]">Builder Level Not Found</h1>
        <Link href="/learn/build" className="text-sm font-medium text-[#11635E] hover:underline">
          Back to Stream 2 Builder
        </Link>
      </div>
    );
  }

  return <BuilderWorkspace level={level} />;
}
