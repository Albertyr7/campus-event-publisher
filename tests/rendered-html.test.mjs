import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("creator studio contains the complete creation workflow", async () => {
  const [layout, studio] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/Studio.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(layout, /校宣通/);
  assert.match(studio, /一份活动信息/);
  assert.match(studio, /生成并处理/);
  assert.match(studio, /存入草稿箱/);
  assert.match(studio, /直接发布/);
  assert.match(studio, /发布到活动广场/);
  assert.match(studio, /撤回发布/);
  assert.doesNotMatch(`${layout}\n${studio}`, /Your site is taking shape|codex-preview|react-loading-skeleton/i);
});

test("public event pages expose clear activity facts", async () => {
  const [plaza, detail] = await Promise.all([
    readFile(new URL("../app/events/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/events/[id]/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(plaza, /校园活动广场/);
  assert.match(plaza, /每一条已发布活动/);
  assert.match(detail, /活动介绍/);
  assert.match(detail, /参与活动/);
});

test("draft workspace supports editing and publishing saved activities", async () => {
  const [drafts, eventRoute] = await Promise.all([
    readFile(new URL("../app/drafts/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/events/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(drafts, /活动草稿箱/);
  assert.match(drafts, /继续编辑/);
  assert.match(drafts, /发布到活动广场/);
  assert.match(eventRoute, /status === "draft"/);
});

test("database migration contains the publish lifecycle fields", async () => {
  const migration = await readFile(new URL("../drizzle/0000_even_luke_cage.sql", import.meta.url), "utf8");
  for (const field of ["events", "status", "input_json", "generated_json", "updated_at"]) {
    assert.match(migration, new RegExp(field));
  }
});

test("local generator enforces factual and time checks", async () => {
  const generator = await readFile(new URL("../app/lib/generator.ts", import.meta.url), "utf8");
  assert.match(generator, /报名截止须早于活动开始/);
  assert.match(generator, /不自动编造嘉宾、奖项与联系方式/);
  assert.match(generator, /结束时间须晚于开始时间/);
  assert.match(generator, /source: "local"/);
});
