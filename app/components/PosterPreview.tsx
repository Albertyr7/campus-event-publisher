"use client";

import { CalendarDays, MapPin, Sparkles, Users } from "lucide-react";
import type { EventInput, GeneratedContent } from "../lib/types";

const styleNames = { aurora: "极光蓝", sunset: "落日橙", paper: "纸感绿" } as const;

export function PosterPreview({ input, generated }: { input: EventInput; generated: GeneratedContent }) {
  const highlights = input.highlights.split(/[、，,；;]/).map((item) => item.trim()).filter(Boolean).slice(0, 3);
  return (
    <div className={`poster poster-${input.posterStyle}`} id="poster-preview">
      <div className="poster-grid" />
      <div className="poster-orb poster-orb-one" />
      <div className="poster-orb poster-orb-two" />
      <div className="poster-star poster-star-one">✦</div>
      <div className="poster-star poster-star-two">✦</div>
      <div className="poster-visual" aria-hidden="true">
        <div className="poster-disc"><span /><i /></div>
        <div className="poster-equalizer">{[18, 34, 52, 27, 43, 22, 58, 36, 20].map((height, index) => <span style={{ height: `${height}%` }} key={index} />)}</div>
      </div>
      <div className="poster-topline">
        <span className="poster-category">{input.category || "校园活动"}</span>
        <span>NO. 2026 / {styleNames[input.posterStyle]}</span>
      </div>
      <div className="poster-main">
        <div className="poster-kicker"><Sparkles size={15} /> CAMPUS MOMENT</div>
        <h2>{generated.posterTitle}</h2>
        <p className="poster-slogan">{generated.slogan}</p>
        {highlights.length > 0 && <div className="poster-highlights">{highlights.map((item) => <span key={item}>{item}</span>)}</div>}
      </div>
      <div className="poster-meta">
        <div><CalendarDays size={18} /><span>日期 / 时间<strong>{input.date} · {input.startTime}{input.endTime ? `—${input.endTime}` : ""}</strong></span></div>
        <div><MapPin size={18} /><span>活动地点<strong>{input.location}</strong></span></div>
        <div><Users size={18} /><span>参与对象<strong>{input.audience}</strong></span></div>
      </div>
      <div className="poster-bottom">
        <div><small>主办单位</small><strong>{input.organizer}</strong></div>
        <div className="poster-code-wrap"><span>扫码参与</span><div className="poster-code" aria-label="报名二维码示意"><span /><span /><span /></div></div>
      </div>
    </div>
  );
}
