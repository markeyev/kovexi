"use client";

import React, { useEffect, useRef, useState } from "react";
import Editor, { DiffEditor, type Monaco, type OnMount } from "@monaco-editor/react";
import type { editor as MonacoEditorNS } from "monaco-editor";
import type { SolidityDiagnostic } from "@/lib/sandbox/types";

interface HighlightRange {
  startLine: number;
  endLine: number;
}

interface SolidityEditorProps {
  value: string;
  fileName: string;
  onChange?: (next: string) => void;
  diagnostics?: SolidityDiagnostic[];
  readOnly?: boolean;
  highlightRange?: HighlightRange | null;
  height?: string;
  diffOriginal?: string;
  onSaveShortcut?: () => void;
  onLineClick?: (lineNumber: number) => void;
}

let languageRegistered = false;

function registerSolidity(monaco: Monaco) {
  if (languageRegistered) return;
  languageRegistered = true;

  monaco.languages.register({ id: "solidity" });

  monaco.languages.setMonarchTokensProvider("solidity", {
    keywords: [
      "pragma",
      "solidity",
      "import",
      "from",
      "as",
      "contract",
      "interface",
      "library",
      "abstract",
      "is",
      "struct",
      "enum",
      "event",
      "error",
      "modifier",
      "function",
      "constructor",
      "fallback",
      "receive",
      "returns",
      "return",
      "public",
      "external",
      "internal",
      "private",
      "view",
      "pure",
      "payable",
      "virtual",
      "override",
      "constant",
      "immutable",
      "memory",
      "calldata",
      "storage",
      "indexed",
      "anonymous",
      "if",
      "else",
      "for",
      "while",
      "do",
      "break",
      "continue",
      "try",
      "catch",
      "revert",
      "require",
      "assert",
      "emit",
      "new",
      "delete",
      "using",
      "unchecked",
      "assembly",
      "mapping",
      "true",
      "false",
    ],
    typeKeywords: [
      "address",
      "bool",
      "string",
      "bytes",
      "uint",
      "uint8",
      "uint16",
      "uint32",
      "uint64",
      "uint96",
      "uint112",
      "uint128",
      "uint160",
      "uint256",
      "int",
      "int256",
      "bytes1",
      "bytes4",
      "bytes20",
      "bytes32",
    ],
    builtins: ["msg", "block", "tx", "abi", "type", "this", "super", "ether", "wei", "gwei", "seconds", "minutes", "hours", "days"],
    tokenizer: {
      root: [
        [/\/\/.*$/, "comment"],
        [/\/\*/, "comment", "@comment"],
        [/"([^"\\]|\\.)*"/, "string"],
        [/'([^'\\]|\\.)*'/, "string"],
        [/0x[0-9a-fA-F_]+/, "number.hex"],
        [/\d[\d_]*(?:e\d+)?/, "number"],
        [
          /[a-zA-Z_$][\w$]*/,
          {
            cases: {
              "@keywords": "keyword",
              "@typeKeywords": "type",
              "@builtins": "variable.predefined",
              "@default": "identifier",
            },
          },
        ],
        [/[{}()\[\]]/, "@brackets"],
        [/[;,.]/, "delimiter"],
      ],
      comment: [
        [/[^\/*]+/, "comment"],
        [/\*\//, "comment", "@pop"],
        [/[\/*]/, "comment"],
      ],
    },
  });

  monaco.editor.defineTheme("forge-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "keyword", foreground: "8EA4FF", fontStyle: "bold" },
      { token: "type", foreground: "4FD1C5" },
      { token: "variable.predefined", foreground: "F6C343" },
      { token: "string", foreground: "6EE7B7" },
      { token: "number", foreground: "F6C343" },
      { token: "number.hex", foreground: "F6C343" },
      { token: "comment", foreground: "7E7E89", fontStyle: "italic" },
    ],
    colors: {
      "editor.background": "#141416",
      "editor.lineHighlightBackground": "#1B1B1F",
      "editorLineNumber.foreground": "#5C5C66",
      "editorLineNumber.activeForeground": "#E4E4E7",
      "editor.selectionBackground": "#2E3A66",
      "editorCursor.foreground": "#8EA4FF",
    },
  });
}

const TOUCH_SNIPPETS: Array<{ label: string; insert: string; cursorOffset?: number }> = [
  { label: "{ }", insert: "{}", cursorOffset: -1 },
  { label: "( )", insert: "()", cursorOffset: -1 },
  { label: ";", insert: ";" },
  { label: "=>", insert: " => " },
  { label: "uint256", insert: "uint256" },
  { label: "address", insert: "address" },
  { label: "msg.sender", insert: "msg.sender" },
  { label: "revert", insert: "revert " },
  { label: "emit", insert: "emit " },
  { label: "Tab", insert: "    " },
];

export function SolidityEditor({
  value,
  fileName,
  onChange,
  diagnostics = [],
  readOnly = false,
  highlightRange = null,
  height = "100%",
  diffOriginal,
  onSaveShortcut,
  onLineClick,
}: SolidityEditorProps) {
  const editorRef = useRef<MonacoEditorNS.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decorationsRef = useRef<MonacoEditorNS.IEditorDecorationsCollection | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const [isCompact, setIsCompact] = useState(false);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const [editorOverride, setEditorOverride] = useState<"auto" | "touch" | "monaco">("auto");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const coarseMq = window.matchMedia("(pointer: coarse)");
    const checkViewport = () => {
      setIsCompact(window.innerWidth < 768);
      setIsCoarsePointer(coarseMq.matches);
    };
    checkViewport();
    window.addEventListener("resize", checkViewport);
    coarseMq.addEventListener("change", checkViewport);
    return () => {
      window.removeEventListener("resize", checkViewport);
      coarseMq.removeEventListener("change", checkViewport);
    };
  }, []);

  const effectiveTouchMode =
    editorOverride === "touch" ||
    (editorOverride === "auto" && (isCompact || isCoarsePointer));

  const insertAtCursor = (insertText: string, cursorOffset = 0) => {
    if (readOnly || !onChange) return;
    const el = textareaRef.current;
    if (!el) {
      onChange(value + insertText);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const nextValue = value.slice(0, start) + insertText + value.slice(end);
    onChange(nextValue);
    const nextCursor = Math.max(0, start + insertText.length + cursorOffset);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    decorationsRef.current = editor.createDecorationsCollection([]);

    if (onSaveShortcut) {
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        onSaveShortcut();
      });
    }

    if (onLineClick) {
      editor.onMouseDown((e) => {
        if (e.target.position?.lineNumber) {
          onLineClick(e.target.position.lineNumber);
        }
      });
    }
  };

  // Sync compiler markers
  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor) return;
    const model = editor.getModel();
    if (!model) return;

    const markers: MonacoEditorNS.IMarkerData[] = diagnostics
      .filter((d) => d.file === fileName)
      .map((d) => ({
        severity:
          d.severity === "error"
            ? monaco.MarkerSeverity.Error
            : d.severity === "warning"
            ? monaco.MarkerSeverity.Warning
            : monaco.MarkerSeverity.Info,
        message: d.message,
        startLineNumber: Math.max(1, d.line),
        startColumn: Math.max(1, d.column),
        endLineNumber: Math.max(1, d.endLine ?? d.line),
        endColumn: Math.max(2, d.endColumn ?? d.column + 10),
      }));

    monaco.editor.setModelMarkers(model, "solc", markers);
  }, [diagnostics, fileName]);

  // Sync X-Ray highlight range
  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    const collection = decorationsRef.current;
    if (!monaco || !editor || !collection) return;

    if (!highlightRange) {
      collection.clear();
      return;
    }

    collection.set([
      {
        range: new monaco.Range(
          highlightRange.startLine,
          1,
          highlightRange.endLine,
          1
        ),
        options: {
          isWholeLine: true,
          className: "bg-[#627EEA]/20 border-l-2 border-[#8EA4FF]",
          linesDecorationsClassName: "bg-[#627EEA]/70",
        },
      },
    ]);
    editor.revealLineInCenter(highlightRange.startLine);
  }, [highlightRange]);

  if (diffOriginal !== undefined) {
    return (
      <div className="h-full w-full overflow-hidden" data-testid="solidity-diff-editor">
        <DiffEditor
          height={height}
          language="solidity"
          theme="forge-dark"
          original={diffOriginal}
          modified={value}
          beforeMount={registerSolidity}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: isCompact ? 11 : 13,
            scrollBeyondLastLine: false,
            renderSideBySide: !isCompact,
          }}
        />
      </div>
    );
  }

  if (effectiveTouchMode && !readOnly) {
    const lineCount = Math.max(1, value.split("\n").length);
    return (
      <div
        className="flex h-full w-full flex-col overflow-hidden bg-[#141416]"
        data-testid="solidity-editor"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#2C2C32] bg-[#1B1B1F] px-2.5 py-1.5 text-[10px]">
          <span className="font-mono text-[#9E9EA8] truncate">
            Touch Editor · {fileName}
          </span>
          <button
            type="button"
            onClick={() => setEditorOverride("monaco")}
            className="shrink-0 rounded-md border border-[#2C2C32] bg-[#141416] px-2 py-0.5 font-medium text-[#8EA4FF] hover:border-[#627EEA]"
          >
            Switch to Monaco
          </button>
        </div>

        <div className="relative flex flex-1 min-h-[220px] overflow-hidden">
          <div
            ref={gutterRef}
            aria-hidden="true"
            className="select-none overflow-hidden border-r border-[#2C2C32] bg-[#111113] px-2 py-2.5 text-right font-mono text-[12px] leading-5 text-[#666670]"
          >
            {Array.from({ length: lineCount }).map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
          <textarea
            ref={textareaRef}
            data-testid="touch-solidity-textarea"
            value={value}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            onScroll={(e) => {
              if (gutterRef.current) {
                gutterRef.current.scrollTop = e.currentTarget.scrollTop;
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Tab") {
                e.preventDefault();
                insertAtCursor("    ");
              } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                onSaveShortcut?.();
              }
            }}
            onChange={(e) => onChange?.(e.target.value)}
            className="workbench-scroll h-full w-full flex-1 resize-none overflow-auto bg-[#141416] px-3 py-2.5 font-mono text-[13px] leading-5 text-[#E4E4E7] focus:outline-none whitespace-pre"
          />
        </div>

        {/* Sticky Solidity Symbol Accessory Bar */}
        <div
          data-testid="solidity-symbol-bar"
          className="workbench-scroll flex items-center gap-1.5 overflow-x-auto border-t border-[#2C2C32] bg-[#1B1B1F] px-2 py-2"
        >
          {TOUCH_SNIPPETS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertAtCursor(chip.insert, chip.cursorOffset ?? 0)}
              className="shrink-0 min-h-[34px] rounded-md border border-[#2C2C32] bg-[#141416] px-2.5 py-1 font-mono text-xs font-medium text-[#8EA4FF] active:bg-[#627EEA]/20"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#141416]" data-testid="solidity-editor">
      {!readOnly && (isCompact || isCoarsePointer) && (
        <button
          type="button"
          onClick={() => setEditorOverride("touch")}
          className="absolute right-2 top-2 z-10 rounded-md border border-[#2C2C32] bg-[#1B1B1F]/95 px-2 py-0.5 text-[10px] font-medium text-[#8EA4FF] hover:border-[#627EEA]"
        >
          Touch Editor
        </button>
      )}
      <Editor
        height={height}
        path={fileName}
        language="solidity"
        theme="forge-dark"
        value={value}
        onChange={(next) => onChange?.(next ?? "")}
        beforeMount={registerSolidity}
        onMount={handleMount}
        loading={
          <div className="flex h-full items-center justify-center bg-[#141416] text-xs text-[#9E9EA8]">
            Loading Solidity Editor...
          </div>
        }
        options={{
          readOnly,
          minimap: { enabled: false },
          fontSize: 13,
          lineHeight: 20,
          tabSize: 4,
          scrollBeyondLastLine: false,
          automaticLayout: true,
          padding: { top: 10, bottom: 10 },
          fontFamily:
            "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
        }}
      />
    </div>
  );
}
