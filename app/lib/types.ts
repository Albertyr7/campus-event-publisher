export type EventStatus = "draft" | "published" | "retracted";

export type PosterStyle = "aurora" | "sunset" | "paper";
export type CopyTone = "energetic" | "formal" | "warm";

export interface EventInput {
  title: string;
  organizer: string;
  category: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  audience: string;
  capacity: string;
  registrationDeadline: string;
  registrationLink: string;
  highlights: string;
  notes: string;
  posterStyle: PosterStyle;
  tone: CopyTone;
}

export interface GeneratedContent {
  posterTitle: string;
  posterSubtitle: string;
  slogan: string;
  formalNotice: string;
  groupMessage: string;
  momentsCopy: string;
  officialCopy: string;
  keywords: string[];
  checks: Array<{ label: string; passed: boolean; detail: string }>;
  source: "ai" | "local";
}

export interface StoredEvent {
  id: string;
  title: string;
  organizer: string;
  category: string;
  startsAt: string;
  location: string;
  status: EventStatus;
  summary: string;
  input: EventInput;
  generated: GeneratedContent;
  createdAt: string;
  updatedAt: string;
}

export const sampleEvent: EventInput = {
  title: "夏夜星光音乐会",
  organizer: "校学生会文艺部",
  category: "文艺演出",
  description: "面向全校师生的草坪音乐会，邀请校园乐队和十佳歌手带来现场演出。",
  date: "2026-07-28",
  startTime: "19:00",
  endTime: "21:00",
  location: "东区操场中央草坪",
  audience: "全校师生",
  capacity: "500",
  registrationDeadline: "2026-07-27T18:00",
  registrationLink: "https://example.edu.cn/register/summer-night",
  highlights: "校园乐队现场、荧光互动、夏日限定纪念票根",
  notes: "请提前15分钟入场；如遇降雨将转至大学生活动中心。",
  posterStyle: "aurora",
  tone: "energetic",
};
