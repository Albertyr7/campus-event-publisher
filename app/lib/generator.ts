import type { CopyTone, EventInput, GeneratedContent } from "./types";

const toneWords: Record<CopyTone, { opening: string; call: string; emoji: string }> = {
  energetic: { opening: "这个夏夜，把耳朵交给音乐", call: "带上朋友，一起来现场！", emoji: "🎵" },
  formal: { opening: "为丰富校园文化生活", call: "诚邀广大师生参加。", emoji: "📢" },
  warm: { opening: "把忙碌放一放，来赴一场校园之约", call: "期待与你在现场相见。", emoji: "✨" },
};

function zhDate(input: EventInput) {
  const [year, month, day] = input.date.split("-").map(Number);
  if (!year || !month || !day) return input.date;
  return `${year}年${month}月${day}日`;
}

function deadlineText(value: string) {
  if (!value) return "无须报名，现场参加";
  const [date, time = ""] = value.split("T");
  return `${date} ${time}`.trim();
}

export function validateEvent(input: EventInput) {
  const missing: string[] = [];
  const required: Array<[keyof EventInput, string]> = [
    ["title", "活动名称"], ["organizer", "主办方"], ["description", "活动简介"],
    ["date", "活动日期"], ["startTime", "开始时间"], ["location", "活动地点"],
    ["audience", "参与对象"],
  ];
  for (const [key, label] of required) if (!input[key]?.trim()) missing.push(label);

  const starts = input.date && input.startTime ? new Date(`${input.date}T${input.startTime}:00`) : null;
  const ends = input.date && input.endTime ? new Date(`${input.date}T${input.endTime}:00`) : null;
  const deadline = input.registrationDeadline ? new Date(input.registrationDeadline) : null;
  const timeValid = !starts || !ends || ends > starts;
  const deadlineValid = !deadline || !starts || deadline < starts;

  return { missing, timeValid, deadlineValid };
}

export function generateLocal(input: EventInput): GeneratedContent {
  const tone = toneWords[input.tone] ?? toneWords.energetic;
  const date = zhDate(input);
  const duration = `${input.startTime}${input.endTime ? `—${input.endTime}` : ""}`;
  const highlights = input.highlights.split(/[、，,；;]/).map((item) => item.trim()).filter(Boolean);
  const { missing, timeValid, deadlineValid } = validateEvent(input);
  const capacity = input.capacity ? `限额 ${input.capacity} 人` : "名额不限";
  const registerLine = input.registrationLink
    ? `报名截止：${deadlineText(input.registrationDeadline)}\n报名入口：${input.registrationLink}`
    : "参与方式：无需报名，直接到场";
  const safety = input.notes || "请服从现场工作人员引导，文明有序参与。";

  return {
    posterTitle: input.title,
    posterSubtitle: `${date} · ${input.location}`,
    slogan: tone.opening,
    formalNotice: `关于举办“${input.title}”活动的通知\n\n为丰富校园文化生活，${input.organizer}将举办“${input.title}”活动。现将有关事项通知如下：\n\n一、活动时间\n${date} ${duration}\n\n二、活动地点\n${input.location}\n\n三、参与对象\n${input.audience}（${capacity}）\n\n四、活动内容\n${input.description}${highlights.length ? `\n活动亮点：${highlights.join("、")}。` : ""}\n\n五、报名方式\n${registerLine}\n\n六、注意事项\n${safety}\n\n${input.organizer}\n${date}`,
    groupMessage: `${tone.emoji} ${input.title}\n${tone.opening}！\n⏰ ${date} ${duration}\n📍 ${input.location}\n👥 ${input.audience}｜${capacity}${highlights.length ? `\n🌟 ${highlights.slice(0, 3).join("｜")}` : ""}\n${input.registrationLink ? `🔗 ${input.registrationLink}` : "✅ 无需报名，直接到场"}\n${tone.call}`,
    momentsCopy: `${tone.opening}。\n\n${input.description}\n\n${highlights.length ? highlights.map((item) => `✦ ${item}`).join("\n") + "\n\n" : ""}${date} ${duration}\n${input.location}\n${input.organizer}\n\n#${input.title.replace(/\s/g, "")} #校园活动 #${input.category.replace(/\s/g, "")}`,
    officialCopy: `导语｜${tone.opening}\n\n${input.description}\n\n【活动信息】\n时间：${date} ${duration}\n地点：${input.location}\n对象：${input.audience}\n主办：${input.organizer}\n规模：${capacity}\n\n【活动亮点】\n${highlights.length ? highlights.map((item, index) => `${index + 1}. ${item}`).join("\n") : "现场参与、共同体验"}\n\n【参与方式】\n${registerLine}\n\n【温馨提示】\n${safety}\n\n${tone.call}`,
    keywords: [input.category, input.audience, input.organizer, ...highlights].filter(Boolean).slice(0, 6),
    checks: [
      { label: "核心信息完整", passed: missing.length === 0, detail: missing.length ? `待补充：${missing.join("、")}` : "时间、地点、对象和主办方均已填写" },
      { label: "活动时段合理", passed: timeValid, detail: timeValid ? "结束时间晚于开始时间" : "结束时间须晚于开始时间" },
      { label: "报名截止有效", passed: deadlineValid, detail: deadlineValid ? "报名截止早于活动开始" : "报名截止须早于活动开始" },
      { label: "事实边界明确", passed: true, detail: "文案只使用表单已提供信息，不自动编造嘉宾、奖项与联系方式" },
      { label: "隐私与安全提示", passed: Boolean(input.notes), detail: input.notes ? "已包含活动注意事项" : "建议补充安全、天气或入场提示" },
    ],
    source: "local",
  };
}

export const CAMPUS_RULES = `
校园活动通知写作规则：
1. 必须明确活动名称、时间、地点、参与对象与主办方。
2. 报名截止时间不得晚于活动开始时间。
3. 不得编造嘉宾、奖项、联系方式或承诺。
4. 面向群聊的文案简短直接；正式通知使用规范分项；朋友圈文案具备传播感。
5. 涉及天气、人群或场地时，应保留安全与变更说明。
6. 输出简体中文，不输出 Markdown 代码块。
`;
