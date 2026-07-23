import { desc, eq, ne } from "drizzle-orm";
import { ensureSchema, getDb } from "../../../db";
import { events } from "../../../db/schema";
import type { EventInput, EventStatus, GeneratedContent, StoredEvent } from "../../lib/types";

export const runtime = "edge";

function parseRow(row: typeof events.$inferSelect): StoredEvent {
  return {
    id: row.id,
    title: row.title,
    organizer: row.organizer,
    category: row.category,
    startsAt: row.startsAt,
    location: row.location,
    status: row.status,
    summary: row.summary,
    input: JSON.parse(row.inputJson) as EventInput,
    generated: JSON.parse(row.generatedJson) as GeneratedContent,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function GET(request: Request) {
  try {
    await ensureSchema();
    const searchParams = new URL(request.url).searchParams;
    const publicOnly = searchParams.get("public") === "1";
    const status = searchParams.get("status");
    const db = getDb();
    const filter = status === "draft"
      ? eq(events.status, "draft")
      : status === "published" || publicOnly
        ? eq(events.status, "published")
        : ne(events.status, "retracted");
    const rows = await db
      .select()
      .from(events)
      .where(filter)
      .orderBy(desc(events.updatedAt))
      .limit(50);
    return Response.json({ events: rows.map(parseRow) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "活动读取失败" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { input: EventInput; generated: GeneratedContent; status?: EventStatus };
    if (!payload.input?.title || !payload.generated?.formalNotice) {
      return Response.json({ error: "活动信息或生成内容不完整" }, { status: 400 });
    }
    await ensureSchema();
    const db = getDb();
    const id = crypto.randomUUID();
    const status = payload.status ?? "draft";
    const [row] = await db.insert(events).values({
      id,
      title: payload.input.title,
      organizer: payload.input.organizer,
      category: payload.input.category,
      startsAt: `${payload.input.date}T${payload.input.startTime}`,
      location: payload.input.location,
      status,
      summary: payload.input.description,
      inputJson: JSON.stringify(payload.input),
      generatedJson: JSON.stringify(payload.generated),
    }).returning();
    return Response.json({ event: parseRow(row) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "活动保存失败" }, { status: 500 });
  }
}
