import { renderKovexiOgImage } from "@/lib/og-card";

export const alt = "Kovexi — Ethereum & Solidity Smart Contract Academy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderKovexiOgImage();
}
