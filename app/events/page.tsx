"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, LoaderCircle, MapPin, PartyPopper } from "lucide-react";
import type { StoredEvent } from "../lib/types";

export default function EventsPage() {
  const [events, setEvents] = useState<StoredEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/events?public=1").then(async (response) => {
      const data = await response.json() as { events?: StoredEvent[]; error?: string };
      if (!response.ok) throw new Error(data.error || "读取失败");
      setEvents(data.events || []);
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "读取失败")).finally(() => setLoading(false));
  }, []);

  return <main className="events-main"><section className="events-hero shell"><Link href="/" className="back-link"><ArrowLeft size={16} />返回工作台</Link><div className="eyebrow"><span><PartyPopper size={14} /></span> CAMPUS EVENTS</div><h1>校园活动广场</h1><p>每一条已发布活动都保留清晰的时间、地点、主办方和参与方式。</p></section><section className="events-list shell">{loading && <div className="empty-state"><LoaderCircle className="spin" /><p>正在读取已发布活动…</p></div>}{error && <div className="empty-state"><strong>暂时无法读取活动</strong><p>{error}</p></div>}{!loading && !error && events.length === 0 && <div className="empty-state"><PartyPopper size={38} /><strong>活动广场还是空的</strong><p>回到工作台生成一份活动，并点击“发布到活动广场”。</p><Link href="/#studio" className="primary-button">去创建活动 <ArrowRight size={17} /></Link></div>}<div className="event-cards">{events.map((event) => <Link href={`/events/${event.id}`} className={`event-card event-${event.input.posterStyle}`} key={event.id}><span className="event-tag">{event.category}</span><h2>{event.title}</h2><p>{event.summary}</p><div className="event-meta"><span><CalendarDays size={16} />{event.input.date} {event.input.startTime}</span><span><MapPin size={16} />{event.location}</span></div><div className="event-card-foot"><strong>{event.organizer}</strong><span>查看详情 <ArrowRight size={15} /></span></div></Link>)}</div></section></main>;
}
