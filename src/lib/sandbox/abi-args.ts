export interface AbiParam {
  name?: string;
  type: string;
  components?: AbiParam[];
}

export interface AbiFunctionItem {
  type: "function" | "constructor" | "event" | "error" | "fallback" | "receive";
  name?: string;
  inputs?: AbiParam[];
  outputs?: AbiParam[];
  stateMutability?: "pure" | "view" | "nonpayable" | "payable";
}

export function parseAbiInputValue(raw: string, type: string): unknown {
  const trimmed = raw.trim();

  if (type.endsWith("[]") || /\[\d+\]$/.test(type)) {
    if (trimmed === "") return [];
    const parsed = JSON.parse(trimmed) as unknown[];
    const baseType = type.replace(/\[\d*\]$/, "");
    return parsed.map((item) =>
      parseAbiInputValue(
        typeof item === "string" ? item : JSON.stringify(item),
        baseType
      )
    );
  }

  if (type === "bool") {
    return trimmed.toLowerCase() === "true" || trimmed === "1";
  }

  if (type.startsWith("uint") || type.startsWith("int")) {
    if (trimmed === "") return 0n;
    return BigInt(trimmed);
  }

  if (type === "tuple") {
    return JSON.parse(trimmed);
  }

  return trimmed;
}

export function formatAbiValue(val: unknown): string {
  if (val === undefined || val === null) return "void";
  if (typeof val === "bigint") return val.toString();
  if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
    return String(val);
  }
  if (Array.isArray(val)) {
    return `[${val.map(formatAbiValue).join(", ")}]`;
  }
  if (typeof val === "object") {
    return JSON.stringify(
      val,
      (_, v) => (typeof v === "bigint" ? v.toString() : v),
      2
    );
  }
  return String(val);
}

export function placeholderForType(type: string): string {
  if (type === "address") return "0x70997970...";
  if (type.startsWith("uint") || type.startsWith("int")) return "100";
  if (type === "bool") return "true / false";
  if (type.startsWith("bytes")) return "0x...";
  if (type.endsWith("[]")) return '["val1", "val2"]';
  return "value";
}
