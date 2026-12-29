import { ImageResponse } from "next/og";

export function renderKovexiOgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF9F5",
          padding: "56px 64px",
          borderTop: "10px solid #627EEA",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Top Row: Brand & Domain */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <svg width="52" height="52" viewBox="0 0 32 32">
              <rect x="1" y="1" width="30" height="30" rx="6" fill="#1A1A1D" />
              <polygon points="16,5 25,16 16,19.5" fill="#627EEA" />
              <polygon points="16,5 7,16 16,19.5" fill="#8EA4FF" />
              <polygon points="16,21.5 25,18 16,27" fill="#4A63C9" />
              <polygon points="16,21.5 7,18 16,27" fill="#FAF9F5" />
            </svg>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
              }}
            >
              <span
                style={{
                  fontSize: "34px",
                  fontWeight: 700,
                  color: "#1A1A1D",
                  letterSpacing: "-0.02em",
                }}
              >
                Kovexi
              </span>
              <span
                style={{
                  fontSize: "14px",
                  color: "#76767E",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Smart Contract Academy
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 18px",
              borderRadius: "6px",
              border: "1px solid #DCD8CC",
              backgroundColor: "#FFFFFF",
              color: "#3F56BA",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            kovexi.xyz
          </div>
        </div>

        {/* Middle Hero Copy + Carbon Obsidian Snippet */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "44px",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              flex: 1,
            }}
          >
            <div
              style={{
                fontSize: "54px",
                fontWeight: 700,
                lineHeight: 1.08,
                color: "#1A1A1D",
                letterSpacing: "-0.03em",
              }}
            >
              Smart contract engineering, from first principles to mainnet.
            </div>
            <div
              style={{
                fontSize: "22px",
                lineHeight: 1.45,
                color: "#48484F",
              }}
            >
              In-browser Solidity 0.8.28 compiler, local Cancun EVM, interactive
              security labs &amp; Uniswap V2 / Aave V3 X-Rays.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "390px",
              borderRadius: "10px",
              backgroundColor: "#141416",
              border: "1px solid #2C2C32",
              padding: "24px 26px",
              gap: "10px",
              color: "#E4E4E7",
              fontSize: "17px",
              fontFamily: "ui-monospace, Menlo, monospace",
            }}
          >
            <div style={{ display: "flex", color: "#7E7E89", fontSize: "14px" }}>
              {"// Zero setup · Cancun EVM"}
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <span style={{ color: "#8EA4FF" }}>contract</span>
              <span style={{ color: "#FAF9F5" }}>Vault</span>
              <span style={{ color: "#9E9EA8" }}>{"{"}</span>
            </div>
            <div style={{ display: "flex", paddingLeft: "18px", gap: "8px" }}>
              <span style={{ color: "#4FD1C5" }}>mapping</span>
              <span style={{ color: "#9E9EA8" }}>(</span>
              <span style={{ color: "#4FD1C5" }}>address</span>
              <span style={{ color: "#9E9EA8" }}>=&gt;</span>
              <span style={{ color: "#4FD1C5" }}>uint256</span>
              <span style={{ color: "#9E9EA8" }}>) bal;</span>
            </div>
            <div style={{ display: "flex", paddingLeft: "18px", gap: "8px" }}>
              <span style={{ color: "#8EA4FF" }}>function</span>
              <span style={{ color: "#F6C343" }}>withdraw</span>
              <span style={{ color: "#9E9EA8" }}>()</span>
              <span style={{ color: "#8EA4FF" }}>external</span>
            </div>
            <div style={{ display: "flex", paddingLeft: "36px", color: "#6EE7B7" }}>
              {"// CEI verified"}
            </div>
            <div style={{ display: "flex", color: "#9E9EA8" }}>{"}"}</div>
          </div>
        </div>

        {/* Bottom Stream Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #DCD8CC",
            paddingTop: "24px",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", gap: "18px", fontSize: "18px", fontWeight: 600 }}>
            <span style={{ color: "#3F56BA" }}>§ 01 Theory</span>
            <span style={{ color: "#DCD8CC" }}>·</span>
            <span style={{ color: "#17827C" }}>§ 02 EVM-Graded Builder</span>
            <span style={{ color: "#DCD8CC" }}>·</span>
            <span style={{ color: "#A86D10" }}>§ 03 Protocol X-Ray</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 20px",
              borderRadius: "6px",
              backgroundColor: "#1A1A1D",
              color: "#FAF9F5",
              fontSize: "17px",
              fontWeight: 600,
            }}
          >
            Start Building Free →
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
