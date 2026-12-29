"use client";

import React, { use } from "react";
import Link from "next/link";
import { DeconstructViewer } from "@/components/deconstruct/DeconstructViewer";
import { PROTOCOL_DECONSTRUCTIONS } from "@/data/deconstruct/protocols";

export default function DeconstructProtocolPage({
  params,
}: {
  params: Promise<{ protocolId: string }>;
}) {
  const { protocolId } = use(params);
  const protocol = PROTOCOL_DECONSTRUCTIONS.find((p) => p.id === protocolId);

  if (!protocol) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <h1 className="font-editorial text-2xl font-medium text-[#1A1A1D]">Protocol Not Found</h1>
        <Link
          href="/learn/deconstruct"
          className="text-sm font-medium text-[#3F56BA] hover:underline"
        >
          Back to Stream 3 Protocols
        </Link>
      </div>
    );
  }

  return <DeconstructViewer protocol={protocol} />;
}
