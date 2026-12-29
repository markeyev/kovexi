import React from "react";

/**
 * Safely renders inline `code` and **bold** spans without dangerouslySetInnerHTML.
 * Use `inverted` when rendering inside a dark Carbon Obsidian code/trace panel.
 */
export function RichText({
  text,
  inverted = false,
}: {
  text: string;
  inverted?: boolean;
}) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
          return (
            <code
              key={idx}
              className={
                inverted
                  ? "rounded bg-[#232329] px-1.5 py-0.5 font-mono text-[0.88em] text-[#9EB0FF] border border-[#34343D]"
                  : "rounded bg-[#F2F0E8] px-1.5 py-0.5 font-mono text-[0.88em] text-[#3F56BA] border border-[#DCD8CC]"
              }
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
          return (
            <strong
              key={idx}
              className={
                inverted
                  ? "font-semibold text-[#F4F4F6]"
                  : "font-semibold text-[#1A1A1D]"
              }
            >
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}
