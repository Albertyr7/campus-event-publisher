import { eq } from "drizzle-orm";
import { ensureSchema, getDb } from "../../../../db";
import { events } from "../../../../db/schema";
import type { EventInput, EventStatus, GeneratedContent, StoredEvent } from "../../../lib/types";

export const runtime = "edge";

function parseRow(row: typeof events.$inferSelect): StoredEvent {
  return {
    id: row.id, title: row.title, organizer: row.organizer, category: row.category,
    startsAt: row.startsAt, location: row.location, status: row.status, summary: row.summary,
    input: JSON.parse(row.inputJson) as EventInput,
    generated: JSON.parse(row.generatedJson) as GeneratedContent,
    createdAt: row.createdAt, updatedAt: row.updatedAt,
  };
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await ensureSchema();
    const { id } = await params;
    const [row] = await getDb().select().from(events).where(eq(events.id, id)).limit(1);
    if (!row) return Response.json({ error: "活动不存在" }, { status: 404 });
    if (row.status === "retracted") return Response.json({ error: "活动已撤回" }, { status: 410 });
    return Response.json({ event: parseRow(row) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "活动读取失败" }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const payload = (await request.json()) as { status?: EventStatus; input?: EventInput; generated?: GeneratedContent };
    if (payload.status && !["draft", "published", "retracted"].includes(payload.status)) {
      return Response.json({ error: "发布状态不合法" }, { status: 400 });
    }
    if (!payload.status && (!payload.input || !payload.generated)) {
      return Response.json({ error: "没有可更新的活动内容" }, { status: 400 });
    }
    await ensureSchema();
    const { id } = await params;
    const updates: Partial<typeof events.$inferInsert> = { updatedAt: new Date().toISOString() };
    if (payload.status) updates.status = payload.status;
    if (payload.input && payload.generated) {
      updates.title = payload.input.title;
      updates.organizer = payload.input.organizer;
      updates.category = payload.input.category;
      updates.startsAt = `${payload.input.date}T${payload.input.startTime}`;
      updates.location = payload.input.location;
      updates.summary = payload.input.description;
      updates.inputJson = JSON.stringify(payload.input);
      updates.generatedJson = JSON.stringify(payload.generated);
    }
    const [row] = await getDb().update(events).set(updates).where(eq(events.id, id)).returning();
    if (!row) return Response.json({ error: "活动不存在" }, { status: 404 });
    return Response.json({ event: parseRow(row) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "状态更新失败" }, { status: 500 });
  }
}
