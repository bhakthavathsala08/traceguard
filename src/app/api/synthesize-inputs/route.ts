import { NextRequest, NextResponse } from "next/server";
import { InputCategory, TestInput } from "@/types/traceguard";

function deterministicFallback(code: string): TestInput[] {
  const match = code.match(/def\s+[a-zA-Z0-9_]+\s*\(([^)]*)\)/);
  const rawParams = match?.[1]
    ? match[1]
        .split(",")
        .map((p) => p.split(":")[0].split("=")[0].trim())
        .filter(Boolean)
    : ["arr", "target"];

  const buildArgs = (mode: InputCategory): unknown[] =>
    rawParams.map((param) => {
      const lower = param.toLowerCase();
      const isListLike =
        lower.includes("arr") ||
        lower.includes("list") ||
        lower.includes("nums") ||
        lower.includes("items");
      const isStrLike =
        lower.includes("str") ||
        lower.includes("text") ||
        lower === "s" ||
        lower === "word";

      if (isListLike) {
        if (mode === "normal") return [1, 3, 5, 7, 9];
        if (mode === "boundary") return [1, 3, 5, 7, 9];
        if (mode === "edge") return [42];
        return [];
      }
      if (isStrLike) {
        if (mode === "normal") return "traceguard";
        if (mode === "boundary") return "aba";
        if (mode === "edge") return "a";
        return "";
      }
      // Numeric / target default
      if (mode === "normal") return 5;
      if (mode === "boundary") return 9;
      if (mode === "edge") return 42;
      return 0;
    });

  const categories: InputCategory[] = ["normal", "boundary", "edge", "min"];
  return categories.map((category) => {
    const args = buildArgs(category);
    const label = rawParams
      .map((p, idx) => `${p}=${JSON.stringify(args[idx])}`)
      .join(", ");
    return {
      id: `in_${category}`,
      category,
      args,
      label,
    };
  });
}

async function callGeminiWithTimeout(code: string, apiKey: string): Promise<TestInput[]> {
  const prompt = `Analyze this Python function and generate exactly 4 concrete test inputs covering categories: "normal", "boundary", "edge", and "min".
Return ONLY a valid JSON array of 4 objects with keys: "id" ("in_normal", "in_boundary", "in_edge", "in_min"), "category", "args" (JSON array of positional arguments matching the function parameters), and "label" (human-readable string like "arr=[1,2,3], target=2").

Python function:
\`\`\`python
${code.slice(0, 2500)}
\`\`\``;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  };

  // Supports both AI Studio and Vertex Express AQ. keys
  const endpoints = [
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
  ];

  for (const url of endpoints) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2000),
    });

    if (!res.ok) continue;

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) continue;

    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed) && parsed.length === 4) {
      return parsed.map((item, i) => ({
        id: String(item.id || `in_${i}`),
        category: (["normal", "boundary", "edge", "min"].includes(item.category)
          ? item.category
          : ["normal", "boundary", "edge", "min"][i]) as InputCategory,
        args: Array.isArray(item.args) ? item.args : [item.args],
        label: String(item.label || JSON.stringify(item.args)),
      }));
    }
  }

  throw new Error("Gemini synthesis failed or timed out");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = typeof body?.code === "string" ? body.code : "";

    if (!code.trim()) {
      return NextResponse.json({ error: "Missing Python code" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        inputs: deterministicFallback(code),
        source: "fallback_no_key",
      });
    }

    try {
      const inputs = await callGeminiWithTimeout(code, apiKey);
      return NextResponse.json({ inputs, source: "gemini" });
    } catch {
      return NextResponse.json({
        inputs: deterministicFallback(code),
        source: "fallback_timeout_or_error",
      });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}