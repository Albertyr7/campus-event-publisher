"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Archive, ArrowLeft, CalendarDays, Edit3, LoaderCircle, MapPin, Rocket } from "lucide-react";
import type { StoredEvent } from "../lib/types";

export default function DraftsPage() {
  const [drafts, setDrafts] = useState<StoredEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/events?status=draft")
      .then(async (response) => {
        const data = await response.json() as { events?: StoredEvent[]; error?: string };
        if (!response.ok) throw new Error(data.error || "草稿读取失败");
        setDrafts(data.events || []);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "草稿读取失败"))
      .finally(() => setLoading(false));
  }, []);

  async function publishDraft(id: string) {
    setPublishingId(id);
    setError("");
    try {
      const response = await fetch(`/api/events/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "published" }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "发布失败");
      setDrafts((current) => current.filter((draft) => draft.id !== id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "发布失败");
    } finally {
      setPublishingId(null);
    }
  }

  return (
    <main className="drafts-main">
      <section className="drafts-hero shell">
        <Link href="/" className="back-link"><ArrowLeft size={16} />返回工作台</Link>
        <div className="eyebrow"><span><Archive size={14} /></span> DRAFT WORKSPACE</div>
        <div className="drafts-title-row"><div><h1>活动草稿箱</h1><p>未发布的活动会保存在这里，可继续编辑或确认后发布。</p></div><strong>{drafts.length}<small>份草稿</small></strong></div>
      </section>
      <section className="drafts-list shell">
        {loading && <div className="empty-state"><LoaderCircle className="spin" /><p>正在读取草稿…</p></div>}
        {error && <div className="draft-error">{error}</div>}
        {!loading && drafts.length === 0 && <div className="empty-state"><Archive size={38} /><strong>草稿箱是空的</strong><p>在工作台选择“存入草稿箱”，生成后的活动会出现在这里。</p><Link href="/#studio" className="primary-button">创建活动</Link></div>}
        <div className="draft-cards">
          {drafts.map((draft) => (
            <article className={`draft-card draft-${draft.input.posterStyle}`} key={draft.id}>
              <div className="draft-art" aria-hidden="true"><span /><i /><b>✦</b></div>
              <div className="draft-body">
                <div className="draft-topline"><span>{draft.category}</span><small>上次更新 {new Date(draft.updatedAt).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</small></div>
                <h2>{draft.title}</h2>
                <p>{draft.summary}</p>
                <div className="draft-meta"><span><CalendarDays size={15} />{draft.input.date} {draft.input.startTime}</span><span><MapPin size={15} />{draft.location}</span></div>
                <div className="draft-actions"><Link href={`/?draft=${draft.id}#studio`}><Edit3 size={16} />继续编辑</Link><button onClick={() => publishDraft(draft.id)} disabled={publishingId === draft.id}>{publishingId === draft.id ? <LoaderCircle className="spin" size={16} /> : <Rocket size={16} />}{publishingId === draft.id ? "发布中…" : "发布到活动广场"}</button></div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
