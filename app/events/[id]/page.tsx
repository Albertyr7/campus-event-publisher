"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Clock3, MapPin, Share2, Users } from "lucide-react";
import type { StoredEvent } from "../../lib/types";

export default function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [event, setEvent] = useState<StoredEvent | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { fetch(`/api/events/${id}`).then(async (response) => { const data = await response.json() as { event?: StoredEvent; error?: string }; if (!response.ok || !data.event) throw new Error(data.error || "活动不存在"); setEvent(data.event); }).catch((reason) => setError(reason instanceof Error ? reason.message : "活动不存在")); }, [id]);
  if (error) return <main className="detail-main shell"><div className="empty-state"><strong>{error}</strong><Link href="/events" className="back-link"><ArrowLeft size={16} />返回活动广场</Link></div></main>;
  if (!event) return <main className="detail-main shell"><div className="empty-state"><p>正在加载活动详情…</p></div></main>;
  return <main className={`detail-main detail-${event.input.posterStyle}`}><div className="detail-hero-band"><section className="detail-hero shell"><div className="detail-decor" aria-hidden="true"><span /><i /><b>✦</b></div><Link href="/events" className="back-link"><ArrowLeft size={16} />返回活动广场</Link><span className="event-tag">{event.category}</span><h1>{event.generated.posterTitle}</h1><p className="detail-slogan">{event.generated.slogan}</p><div className="detail-facts"><div><CalendarDays /><span>活动日期<strong>{event.input.date}</strong></span></div><div><Clock3 /><span>活动时间<strong>{event.input.startTime}—{event.input.endTime}</strong></span></div><div><MapPin /><span>活动地点<strong>{event.location}</strong></span></div><div><Users /><span>参与对象<strong>{event.input.audience}</strong></span></div></div></section></div><section className="detail-content shell"><article><span className="article-label">EVENT INTRODUCTION</span><h2>活动介绍</h2><p>{event.input.description}</p><h3>活动亮点</h3><ul>{event.input.highlights.split(/[、，,；;]/).filter(Boolean).map((item) => <li key={item}>{item}</li>)}</ul><h3>温馨提示</h3><p>{event.input.notes || "请服从现场工作人员引导，文明有序参与。"}</p></article><aside><strong>参与活动</strong><p>主办单位：{event.organizer}</p><p>{event.input.capacity ? `活动限额：${event.input.capacity} 人` : "名额不限"}</p>{event.input.registrationDeadline && <p>报名截止：{event.input.registrationDeadline.replace("T", " ")}</p>}{event.input.registrationLink ? <a className="primary-button" href={event.input.registrationLink} target="_blank" rel="noreferrer">立即报名 <Share2 size={16} /></a> : <span className="detail-free">无需报名，直接到场</span>}</aside></section></main>;
}
