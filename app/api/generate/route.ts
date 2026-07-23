import { CAMPUS_RULES, generateLocal, validateEvent } from "../../lib/generator";
import type { EventInput, GeneratedContent } from "../../lib/types";

export const runtime = "edge";

function cleanJson(text: string) {
  return text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
}

async function generateWithOpenAI(input: EventInput, fallback: GeneratedContent) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return fallback;

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-5.6-terra",
      input: [
        {
          role: "developer",
          content: `${CAMPUS_RULES}\n你是“校宣通”的校园宣传编辑。请基于用户事实润色文案，严格返回 JSON，不要增加未提供的信息。JSON 字段必须是 posterTitle, posterSubtitle, slogan, formalNotice, groupMessage, momentsCopy, officialCopy, keywords。keywords 为字符串数组。`,
        },
        { role: "user", content: JSON.stringify(input) },
      ],
      max_output_tokens: 2400,
    }),
  });

  if (!response.ok) throw new Error(`OpenAI API returned ${response.status}`);
  const data = (await response.json()) as { output_text?: string };
  if (!data.output_text) throw new Error("OpenAI response has no output_text");
  const parsed = JSON.parse(cleanJson(data.output_text)) as Partial<GeneratedContent>;
  return {
    ...fallback,
    ...parsed,
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 6) : fallback.keywords,
    checks: fallback.checks,
    source: "ai" as const,
  };
}

export async function POST(request: Request) {
  try {
    const input = (await request.json()) as EventInput;
    const validation = validateEvent(input);
    if (validation.missing.length) {
      return Response.json({ error: `请先补充：${validation.missing.join("、")}` }, { status: 400 });
    }

    const fallback = generateLocal(input);
    try {
      const generated = await generateWithOpenAI(input, fallback);
      return Response.json({ generated, mode: generated.source });
    } catch (error) {
      console.error("AI generation failed, using local fallback", error);
      return Response.json({ generated: fallback, mode: "local", warning: "AI 服务暂不可用，已使用本地规则引擎生成。" });
    }
  } catch {
    return Response.json({ error: "请求格式不正确" }, { status: 400 });
  }
}
