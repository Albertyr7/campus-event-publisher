"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Archive, ArrowRight, CalendarPlus, CheckCircle2, Clipboard, Download, FileText,
  ImageDown, LoaderCircle, Megaphone, PanelTop, RefreshCcw, Rocket, Send,
  ShieldCheck, Sparkles, WandSparkles,
} from "lucide-react";
import { PosterPreview } from "./PosterPreview";
import { generateLocal } from "../lib/generator";
import { sampleEvent, type EventInput, type EventStatus, type GeneratedContent, type StoredEvent } from "../lib/types";

type CopyTab = "formalNotice" | "groupMessage" | "momentsCopy" | "officialCopy";
type AfterGenerateAction = "draft" | "published";

const COPY_TABS: Array<{ key: CopyTab; label: string; hint: string }> = [
  { key: "formalNotice", label: "正式通知", hint: "格式规范" },
  { key: "groupMessage", label: "班群速发", hint: "简短直接" },
  { key: "momentsCopy", label: "朋友圈", hint: "更有氛围" },
  { key: "officialCopy", label: "公众号", hint: "结构完整" },
];

const field = (value: string, update: (value: string) => void, placeholder = "") => ({
  value, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => update(event.target.value), placeholder,
});

function downloadBlob(name: string, blob: Blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function escapeIcs(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function toIcsDate(date: string, time: string) {
  return `${date.replaceAll("-", "")}T${(time || "00:00").replace(":", "")}00`;
}

export default function Studio() {
  const [input, setInput] = useState<EventInput>(sampleEvent);
  const [generated, setGenerated] = useState<GeneratedContent>(() => generateLocal(sampleEvent));
  const [activeTab, setActiveTab] = useState<CopyTab>("formalNotice");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState<EventStatus | null>(null);
  const [notice, setNotice] = useState("已载入演示案例，可直接生成或修改");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedStatus, setSavedStatus] = useState<EventStatus | null>(null);
  const [afterGenerateAction, setAfterGenerateAction] = useState<AfterGenerateAction>("draft");

  useEffect(() => {
    const draftId = new URLSearchParams(window.location.search).get("draft");
    if (!draftId) return;
    fetch(`/api/events/${draftId}`)
      .then(async (response) => {
        const data = await response.json() as { event?: StoredEvent; error?: string };
        if (!response.ok || !data.event) throw new Error(data.error || "草稿读取失败");
        setInput(data.event.input);
        setGenerated(data.event.generated);
        setSavedId(data.event.id);
        setSavedStatus(data.event.status);
        setAfterGenerateAction(data.event.status === "published" ? "published" : "draft");
        setNotice(`已载入草稿“${data.event.title}”，修改后可重新保存或直接发布`);
      })
      .catch((error) => setNotice(error instanceof Error ? error.message : "草稿读取失败"));
  }, []);

  const passedChecks = useMemo(() => generated.checks.filter((item) => item.passed).length, [generated]);
  const set = (key: keyof EventInput, value: string) => setInput((current) => ({ ...current, [key]: value }));

  async function persistEvent(status: EventStatus, content: GeneratedContent, targetId: string | null) {
    setSaving(status);
    try {
      if (targetId) {
        const response = await fetch(`/api/events/${targetId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, input, generated: content }) });
        const data = await response.json() as { error?: string };
        if (!response.ok) throw new Error(data.error || "状态更新失败");
      } else {
        const response = await fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input, generated: content, status }) });
        const data = await response.json() as { event?: { id: string }; error?: string };
        if (!response.ok || !data.event) throw new Error(data.error || "保存失败");
        setSavedId(data.event.id);
      }
      setSavedStatus(status);
    } finally {
      setSaving(null);
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    setNotice(afterGenerateAction === "published" ? "正在生成，并准备自动发布…" : "正在生成，并准备存入草稿箱…");
    try {
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const data = await response.json() as { generated?: GeneratedContent; error?: string; warning?: string };
      if (!response.ok || !data.generated) throw new Error(data.error || "生成失败");
      setGenerated(data.generated);
      try {
        await persistEvent(afterGenerateAction, data.generated, savedId);
        setNotice(afterGenerateAction === "published" ? "生成完成，活动已自动发布到活动广场" : "生成完成，活动已自动存入草稿箱");
      } catch (saveError) {
        setNotice(`内容已生成，但自动保存失败：${saveError instanceof Error ? saveError.message : "请稍后重试"}`);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "生成失败");
    } finally {
      setGenerating(false);
    }
  }

  async function save(status: EventStatus) {
    setNotice(status === "published" ? "正在发布到校园活动广场…" : status === "retracted" ? "正在撤回站内活动…" : "正在保存草稿…");
    try {
      await persistEvent(status, generated, savedId);
      setNotice(status === "published" ? "发布成功！活动已出现在校园活动广场" : status === "retracted" ? "活动已撤回，不再出现在校园活动广场" : "草稿已保存，可前往草稿箱继续发布");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "保存失败");
    }
  }

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text);
    setNotice("文案已复制到剪贴板");
  }

  async function exportPoster() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1440;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const palettes = {
      aurora: { top: "#06192d", middle: "#08736b", accent: "#76f4c3", ink: "#ffffff", soft: "#b9f8e0" },
      sunset: { top: "#2c1425", middle: "#c34a31", accent: "#ffd06b", ink: "#ffffff", soft: "#ffe0b0" },
      paper: { top: "#f4f1df", middle: "#9fbd8e", accent: "#173a30", ink: "#15332a", soft: "#315d4f" },
    } as const;
    const palette = palettes[input.posterStyle];
    const lightPoster = input.posterStyle === "paper";
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1440);
    gradient.addColorStop(0, palette.top); gradient.addColorStop(0.64, palette.middle); gradient.addColorStop(1, lightPoster ? "#dce7c8" : palette.top);
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1440);

    const foreground = palette.ink;
    const gridColor = lightPoster ? "#173a30" : "#ffffff";
    ctx.globalAlpha = 0.12; ctx.strokeStyle = gridColor; ctx.lineWidth = 1;
    for (let x = 0; x < 1080; x += 54) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1440); ctx.stroke(); }
    for (let y = 0; y < 1440; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke(); }
    ctx.globalAlpha = 1;

    const glow = ctx.createRadialGradient(830, 330, 20, 830, 330, 330);
    glow.addColorStop(0, lightPoster ? "rgba(255,255,255,.65)" : `${palette.accent}cc`);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(830, 330, 330, 0, Math.PI * 2); ctx.fill();

    ctx.save(); ctx.translate(850, 330); ctx.rotate(-0.18);
    ctx.globalAlpha = lightPoster ? 0.23 : 0.3; ctx.fillStyle = foreground;
    ctx.beginPath(); ctx.arc(0, 0, 210, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.65; ctx.strokeStyle = palette.accent; ctx.lineWidth = 5;
    [72, 115, 158, 200].forEach((radius) => { ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke(); });
    ctx.globalAlpha = 1; ctx.fillStyle = palette.accent; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save(); ctx.translate(720, 600); ctx.globalAlpha = 0.65; ctx.fillStyle = palette.accent;
    [36, 72, 112, 58, 138, 86, 46, 122, 70].forEach((height, index) => ctx.roundRect(index * 25, -height, 12, height, 8));
    ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;

    for (const [x, y, radius] of [[92, 190, 7], [990, 710, 10], [730, 145, 5], [150, 760, 5]] as const) {
      ctx.fillStyle = palette.accent; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = foreground; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(x, y, radius + 13, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }

    ctx.fillStyle = lightPoster ? "rgba(21,51,42,.11)" : "rgba(255,255,255,.12)";
    ctx.beginPath(); ctx.roundRect(66, 62, 238, 58, 29); ctx.fill();
    ctx.fillStyle = foreground; ctx.font = "700 24px 'Microsoft YaHei UI','Microsoft YaHei',sans-serif"; ctx.fillText(input.category || "校园活动", 94, 99);
    ctx.textAlign = "right"; ctx.globalAlpha = 0.76; ctx.font = "700 21px Arial,sans-serif"; ctx.fillText("CAMPUS MOMENT · 2026", 1000, 98); ctx.textAlign = "left"; ctx.globalAlpha = 1;

    const wrapTitle = (text: string, maxWidth: number) => {
      const lines: string[] = []; let line = "";
      for (const char of [...text]) {
        const test = line + char;
        if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = char; } else line = test;
      }
      if (line) lines.push(line);
      return lines.slice(0, 3);
    };
    ctx.fillStyle = foreground; ctx.font = "900 104px 'Microsoft YaHei UI','Microsoft YaHei',sans-serif";
    ctx.shadowColor = lightPoster ? "rgba(255,255,255,.45)" : "rgba(0,0,0,.35)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    const titleLines = wrapTitle(generated.posterTitle, 780);
    titleLines.forEach((line, index) => ctx.fillText(line, 72, 292 + index * 116));
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    const titleBottom = 292 + (titleLines.length - 1) * 116;
    ctx.fillStyle = palette.accent; ctx.font = "700 36px 'Microsoft YaHei UI','Microsoft YaHei',sans-serif"; ctx.fillText(generated.slogan, 76, Math.min(700, titleBottom + 82));

    const highlights = input.highlights.split(/[、，,；;]/).map((item) => item.trim()).filter(Boolean).slice(0, 3);
    ctx.font = "600 23px 'Microsoft YaHei UI','Microsoft YaHei',sans-serif";
    let pillX = 76; const pillY = 760;
    for (const item of highlights) {
      const width = Math.min(240, ctx.measureText(item).width + 44);
      ctx.fillStyle = lightPoster ? "rgba(21,51,42,.1)" : "rgba(255,255,255,.14)";
      ctx.beginPath(); ctx.roundRect(pillX, pillY, width, 48, 24); ctx.fill();
      ctx.fillStyle = foreground; ctx.globalAlpha = 0.92; ctx.fillText(item.slice(0, 8), pillX + 22, pillY + 32); ctx.globalAlpha = 1;
      pillX += width + 12; if (pillX > 850) break;
    }

    ctx.fillStyle = lightPoster ? "rgba(255,255,255,.66)" : "rgba(4,24,35,.58)";
    ctx.beginPath(); ctx.roundRect(62, 846, 956, 270, 34); ctx.fill();
    ctx.strokeStyle = lightPoster ? "rgba(21,51,42,.18)" : "rgba(255,255,255,.2)"; ctx.lineWidth = 2; ctx.stroke();
    const facts = [
      ["DATE / TIME", `${input.date}\n${input.startTime}${input.endTime ? `—${input.endTime}` : ""}`],
      ["LOCATION", input.location],
      ["FOR", input.audience],
    ];
    facts.forEach(([label, value], index) => {
      const x = 100 + index * 305;
      ctx.fillStyle = palette.accent; ctx.font = "800 18px Arial,sans-serif"; ctx.fillText(label, x, 906);
      ctx.fillStyle = foreground; ctx.font = "800 32px 'Microsoft YaHei UI','Microsoft YaHei',sans-serif";
      const parts = value.split("\n"); parts.forEach((part, lineIndex) => ctx.fillText(part.slice(0, 12), x, 962 + lineIndex * 44));
      if (index < 2) { ctx.strokeStyle = lightPoster ? "rgba(21,51,42,.18)" : "rgba(255,255,255,.18)"; ctx.beginPath(); ctx.moveTo(x + 265, 895); ctx.lineTo(x + 265, 1065); ctx.stroke(); }
    });

    const qr = await QRCode.toDataURL(input.registrationLink || window.location.href, { margin: 1, width: 210, color: { dark: "#102d28", light: "#ffffff" } });
    const image = new Image(); image.src = qr; await image.decode();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(782, 1170, 236, 220, 24); ctx.fill(); ctx.drawImage(image, 797, 1184, 190, 190);
    ctx.fillStyle = foreground; ctx.font = "600 25px 'Microsoft YaHei UI','Microsoft YaHei',sans-serif"; ctx.fillText(`主办单位  ${input.organizer}`.slice(0, 27), 72, 1240);
    ctx.globalAlpha = 0.72; ctx.font = "500 20px 'Microsoft YaHei UI','Microsoft YaHei',sans-serif"; ctx.fillText("扫码报名 · 保存海报 · 分享活动", 72, 1290); ctx.globalAlpha = 1;
    ctx.fillStyle = palette.accent; ctx.fillRect(72, 1352, 600, 8);
    ctx.fillStyle = foreground; ctx.textAlign = "right"; ctx.font = "700 18px Arial,sans-serif"; ctx.fillText("XIAOXUANTONG / CAMPUS PUBLISHER", 756, 1363); ctx.textAlign = "left";
    canvas.toBlob((blob) => blob && downloadBlob(`${input.title}-海报.png`, blob), "image/png");
    setNotice("高清海报 PNG 已导出（1080 × 1440）");
  }

  function exportCalendar() {
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Xiaoxuantong//Campus Event//CN", "BEGIN:VEVENT", `UID:${crypto.randomUUID()}@xiaoxuantong`, `DTSTART:${toIcsDate(input.date, input.startTime)}`, `DTEND:${toIcsDate(input.date, input.endTime || input.startTime)}`, `SUMMARY:${escapeIcs(input.title)}`, `LOCATION:${escapeIcs(input.location)}`, `DESCRIPTION:${escapeIcs(input.description)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    downloadBlob(`${input.title}.ics`, new Blob([body], { type: "text/calendar;charset=utf-8" }));
    setNotice("日历文件已导出，可导入手机或电脑日历");
  }

  function exportPackage() {
    const content = { exportedAt: new Date().toISOString(), input, generated, instruction: "包含多渠道文案与活动结构化信息；海报和日历请使用页面独立按钮导出。" };
    downloadBlob(`${input.title}-发布包.json`, new Blob([JSON.stringify(content, null, 2)], { type: "application/json;charset=utf-8" }));
    setNotice("发布包 JSON 已导出，可供二次编辑或平台对接");
  }

  return (
    <main>
      <section className="hero shell">
        <div className="hero-copy">
          <div className="eyebrow"><span><Sparkles size={14} /></span> AI CAMPUS PUBLISHER</div>
          <h1>一份活动信息，<br /><em>完成整套校园宣传。</em></h1>
          <p>海报、通知、班群文案与发布状态统一管理。把重复排版交给系统，把最终判断留给你。</p>
          <div className="hero-stats">
            <div><strong>4</strong><span>渠道文案</span></div><div><strong>1</strong><span>分钟初稿</span></div><div><strong>5</strong><span>项发布检查</span></div>
          </div>
        </div>
        <div className="workflow-card">
          <span className="workflow-label">宣传工作流</span>
          {["填写活动", "智能生成", "人工审核", "发布导出"].map((item, index) => <div className="workflow-step" key={item}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item}</strong>{index < 3 && <ArrowRight size={17} />}</div>)}
        </div>
      </section>

      <section className="studio shell" id="studio">
        <div className="section-heading"><div><span className="section-index">01</span><h2>活动信息</h2><p>先把事实说清楚，系统不会替你编造内容。</p></div><button className="ghost-button" onClick={() => { setInput(sampleEvent); setGenerated(generateLocal(sampleEvent)); setSavedId(null); setSavedStatus(null); setAfterGenerateAction("draft"); setNotice("演示案例已恢复"); }}><RefreshCcw size={16} />恢复案例</button></div>
        <div className="form-grid">
          <label className="span-2"><span>活动名称 *</span><input {...field(input.title, (v) => set("title", v), "例如：夏夜星光音乐会")} /></label>
          <label><span>主办单位 *</span><input {...field(input.organizer, (v) => set("organizer", v), "校学生会")} /></label>
          <label><span>活动类型</span><select {...field(input.category, (v) => set("category", v))}><option>文艺演出</option><option>学术讲座</option><option>志愿服务</option><option>体育赛事</option><option>社团招新</option><option>创新创业</option></select></label>
          <label className="span-2"><span>活动简介 *</span><textarea rows={3} {...field(input.description, (v) => set("description", v), "用一两句话说明活动做什么")} /></label>
          <label><span>活动日期 *</span><input type="date" {...field(input.date, (v) => set("date", v))} /></label>
          <div className="paired"><label><span>开始时间 *</span><input type="time" {...field(input.startTime, (v) => set("startTime", v))} /></label><label><span>结束时间</span><input type="time" {...field(input.endTime, (v) => set("endTime", v))} /></label></div>
          <label><span>活动地点 *</span><input {...field(input.location, (v) => set("location", v), "具体楼栋或场地")} /></label>
          <div className="paired"><label><span>参与对象 *</span><input {...field(input.audience, (v) => set("audience", v), "全校师生")} /></label><label><span>人数上限</span><input type="number" {...field(input.capacity, (v) => set("capacity", v), "200")} /></label></div>
          <label><span>报名截止</span><input type="datetime-local" {...field(input.registrationDeadline, (v) => set("registrationDeadline", v))} /></label>
          <label><span>报名链接</span><input type="url" {...field(input.registrationLink, (v) => set("registrationLink", v), "https://...")} /></label>
          <label className="span-2"><span>活动亮点</span><input {...field(input.highlights, (v) => set("highlights", v), "用逗号分隔多个亮点")} /></label>
          <label className="span-2"><span>注意事项</span><textarea rows={2} {...field(input.notes, (v) => set("notes", v), "天气预案、入场要求、安全提示等")} /></label>
          <label><span>海报风格</span><select {...field(input.posterStyle, (v) => set("posterStyle", v))}><option value="aurora">极光蓝 · 科技活力</option><option value="sunset">落日橙 · 青春热烈</option><option value="paper">纸感绿 · 自然清新</option></select></label>
          <label><span>文案语气</span><select {...field(input.tone, (v) => set("tone", v))}><option value="energetic">活力号召</option><option value="formal">正式规范</option><option value="warm">温暖亲和</option></select></label>
        </div>
        <div className="generate-bar">
          <div className="generate-intro"><WandSparkles size={22} /><span><strong>选择生成后的去向</strong><small>内容生成完成后，可存草稿或直接发布</small></span></div>
          <div className="generate-destination" role="group" aria-label="生成后去向">
            <button className={afterGenerateAction === "draft" ? "active" : ""} onClick={() => setAfterGenerateAction("draft")}><Archive size={16} /><span><strong>存入草稿箱</strong><small>稍后继续编辑</small></span></button>
            <button className={afterGenerateAction === "published" ? "active" : ""} onClick={() => setAfterGenerateAction("published")}><Rocket size={16} /><span><strong>直接发布</strong><small>进入活动广场</small></span></button>
          </div>
          <button className="primary-button generate-button" onClick={handleGenerate} disabled={generating}>{generating ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}{generating ? "生成中…" : "生成并处理"}</button>
        </div>
      </section>

      <section className="results shell">
        <div className="section-heading"><div><span className="section-index">02</span><h2>生成与审核</h2><p>左侧预览海报，右侧切换不同渠道的发布文案。</p></div><div className={`mode-pill mode-${generated.source}`}><span />{generated.source === "ai" ? "AI 增强模式" : "本地规则模式"}</div></div>
        <div className="result-layout">
          <div className="poster-panel"><PosterPreview input={input} generated={generated} /><button className="secondary-button full" onClick={exportPoster}><ImageDown size={17} />导出高清海报 PNG</button></div>
          <div className="copy-panel">
            <div className="copy-tabs">{COPY_TABS.map((tab) => <button className={activeTab === tab.key ? "active" : ""} onClick={() => setActiveTab(tab.key)} key={tab.key}><strong>{tab.label}</strong><small>{tab.hint}</small></button>)}</div>
            <textarea className="copy-editor" value={generated[activeTab]} onChange={(event) => setGenerated((current) => ({ ...current, [activeTab]: event.target.value }))} aria-label="生成文案编辑区" />
            <div className="copy-actions"><span>{generated[activeTab].length} 字 · 可直接修改</span><button className="ghost-button" onClick={() => copyText(generated[activeTab])}><Clipboard size={15} />复制文案</button></div>
            <div className="check-card">
              <div className="check-head"><span><ShieldCheck size={19} />发布前检查</span><strong>{passedChecks}/{generated.checks.length} 通过</strong></div>
              {generated.checks.map((check) => <div className={`check-row ${check.passed ? "passed" : "warning"}`} key={check.label}>{check.passed ? <CheckCircle2 size={17} /> : <span className="warning-dot">!</span>}<span><strong>{check.label}</strong><small>{check.detail}</small></span></div>)}
            </div>
          </div>
        </div>
      </section>

      <section className="publish shell">
        <div className="section-heading"><div><span className="section-index">03</span><h2>发布与导出</h2><p>站内发布形成可验证闭环，外部渠道保留人工确认。</p></div></div>
        <div className="publish-grid">
          <button className="publish-card" onClick={() => save("draft")} disabled={Boolean(saving)}><span className="card-icon"><FileText size={22} /></span><span><strong>{saving === "draft" ? "保存中…" : "保存草稿"}</strong><small>写入活动库，稍后继续</small></span><ArrowRight size={18} /></button>
          <button className="publish-card featured" onClick={() => save("published")} disabled={Boolean(saving)}><span className="card-icon"><Rocket size={22} /></span><span><strong>{saving === "published" ? "发布中…" : "发布到活动广场"}</strong><small>生成可访问的站内详情页</small></span><ArrowRight size={18} /></button>
          <button className="publish-card" onClick={exportPackage}><span className="card-icon"><Download size={22} /></span><span><strong>导出发布包</strong><small>结构化文案与活动信息</small></span><ArrowRight size={18} /></button>
          <button className="publish-card" onClick={exportCalendar}><span className="card-icon"><CalendarPlus size={22} /></span><span><strong>导出日历</strong><small>生成通用 ICS 日程文件</small></span><ArrowRight size={18} /></button>
        </div>
        <div className="notice-bar"><Megaphone size={17} /><span>{notice}</span>{savedId && savedStatus === "draft" && <a href="/drafts">前往草稿箱 <Archive size={14} /></a>}{savedId && savedStatus === "published" && <a href={`/events/${savedId}`}>查看活动页 <ArrowRight size={14} /></a>}{savedId && savedStatus === "published" && <button className="retract-button" onClick={() => save("retracted")}>撤回发布</button>}</div>
        <div className="human-note"><PanelTop size={21} /><div><strong>为什么外部平台不直接自动发送？</strong><p>公众号、班群和朋友圈涉及账号权限与真实受众。校宣通生成发布包并保留人工确认，既能提高效率，也避免误发和未经审核的信息扩散。</p></div><Send size={20} /></div>
      </section>
    </main>
  );
}
