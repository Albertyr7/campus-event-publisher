# 校宣通 Xiaoxuantong

校园活动海报、宣传文案与通知一体化智能生成平台。用户只需填写一次活动事实，系统即可生成海报、正式通知、班群速发、朋友圈和公众号文案，并完成发布前检查、站内发布、撤回、日历与发布包导出。

![校宣通首页](docs/screenshots/home-hero.png)

## 项目亮点

- 一次输入，生成 1 张可导出的高清海报和 4 种渠道文案。
- AI 增强 + 本地规则双通道：未配置 API Key 时仍可完整演示。
- 基于校园通知规则进行字段完整性、时段、报名截止、事实边界和安全提示检查。
- Cloudflare D1 保存活动事实、生成结果和发布状态，形成“草稿—继续编辑—发布—撤回”闭环。
- 独立草稿箱集中管理未发布活动，可重新载入工作台或一键发布。
- 自动生成报名二维码、ICS 日历和结构化 JSON 发布包。
- 外部平台保留人工确认，避免误发和未经审核的信息扩散。

## 工作流程

```mermaid
flowchart LR
  A[填写活动事实] --> B[规则校验]
  B --> C{API Key 可用?}
  C -- 是 --> D[OpenAI Responses API 润色]
  C -- 否 --> E[本地模板生成]
  D --> F[海报与四渠道文案]
  E --> F
  F --> G[人工审核]
  G --> H[站内发布 / 导出发布包]
  H --> I[活动广场与详情页]
  I --> J[撤回与状态留痕]
```

## 技术栈

- Next.js 16、React 19、TypeScript、Vinext
- Cloudflare Workers、Cloudflare D1、Drizzle ORM
- OpenAI Responses API（可选，默认模型 `gpt-5.6-terra`）
- Canvas、QRCode、ICS

OpenAI 官方将 GPT-5.6 系列列为当前模型家族，并推荐 `gpt-5.6-terra` 用于平衡质量和成本；本项目因此将其作为可选 AI 增强模型。参考：[最新模型指南](https://developers.openai.com/api/docs/guides/latest-model)、[GPT-5.6 Terra](https://developers.openai.com/api/docs/models/gpt-5.6-terra)。

## 本地运行

要求 Node.js 22.13 或更高版本。

```bash
npm install
npm run db:generate
npm run dev
```

打开 `http://localhost:3000`。本地 D1 表会在首次 API 请求时自动初始化；正式部署同时使用 `drizzle/` 下的迁移。

如需启用 AI 增强，在本地环境中设置变量，不要把密钥提交到仓库：

```bash
OPENAI_API_KEY=your_key
OPENAI_MODEL=gpt-5.6-terra
```

未设置 `OPENAI_API_KEY` 时，系统自动使用可复现的本地规则引擎。

## 页面与接口

| 路径 | 作用 |
| --- | --- |
| `/` | 创作工作台：输入、生成、审核、海报和导出 |
| `/drafts` | 草稿箱：查看、继续编辑和发布未发布活动 |
| `/events` | 仅展示已发布活动的校园活动广场 |
| `/events/:id` | 活动公开详情页 |
| `POST /api/generate` | AI / 本地双通道文案生成 |
| `GET/POST /api/events` | 活动列表与保存 |
| `GET/PATCH /api/events/:id` | 活动详情与状态更新 |

## 验证

```bash
npm run lint
npm test
```

测试覆盖首页与活动广场服务端渲染、D1 迁移字段和本地生成器的关键安全规则。项目另通过浏览器完整走查“生成—发布—活动广场—详情页”路径。

## 目录

```text
app/
  api/                 生成与活动状态 API
  components/          工作台与海报预览
  events/              活动广场与详情页
  lib/                 类型、规则与本地生成器
db/                    D1 / Drizzle 数据层
drizzle/               数据库迁移
docs/screenshots/      验收截图
tests/                 自动化测试
```

## 说明

本项目用于小学期人工智能综合实践。AI 输出是宣传初稿，发布前必须由活动负责人核对时间、地点、参与对象、报名方式与安全提示。
