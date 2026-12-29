import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kovexi — Smart Contract Academy",
    short_name: "Kovexi",
    description:
      "Learn Solidity & EVM engineering interactively across Theory, Step-by-Step Builder, Protocol Deconstruction, and an in-browser Sandbox.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF9F5",
    theme_color: "#FAF9F5",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
