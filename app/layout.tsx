import type { Metadata } from "next";
import Link from "next/link";
import { Archive, BookOpenCheck, LayoutGrid, PenTool, Sparkles } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://campus-event-publisher.sites.openai.com"),
  title: { default: "校宣通｜校园活动宣传一体化助手", template: "%s｜校宣通" },
  description: "输入一次活动信息，智能生成海报、正式通知、班群与朋友圈文案，并完成审核、发布和导出。",
  openGraph: { title: "校宣通｜让校园宣传一次完成", description: "海报、文案、审核与发布的一体化校园活动工作台。", images: ["/og.png"] },
  icons: { icon: "/icon" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <header className="site-header">
          <div className="shell nav-wrap">
            <Link className="brand" href="/"><span className="brand-mark"><Sparkles size={20} /></span><span><strong>校宣通</strong><small>XIAOXUANTONG</small></span></Link>
            <nav aria-label="主导航"><Link href="/#studio"><PenTool size={16} />创作工作台</Link><Link href="/drafts"><Archive size={16} />草稿箱</Link><Link href="/events"><LayoutGrid size={16} />活动广场</Link><Link href="/#method"><BookOpenCheck size={16} />项目说明</Link></nav>
            <Link className="nav-cta" href="/#studio">开始创作 <span>↗</span></Link>
          </div>
        </header>
        {children}
        <footer className="site-footer" id="method"><div className="shell footer-grid"><div><div className="brand footer-brand"><span className="brand-mark"><Sparkles size={20} /></span><span><strong>校宣通</strong><small>XIAOXUANTONG</small></span></div><p>校园活动宣传的一体化智能整理助手。</p></div><div><strong>工作原则</strong><p>事实先行 · AI 辅助 · 人工审核 · 状态留痕</p></div><div><strong>技术路线</strong><p>Next.js · Cloudflare D1 · OpenAI Responses API</p></div></div><div className="shell footer-bottom"><span>小学期人工智能综合实践项目</span><span>© 2026 校宣通</span></div></footer>
      </body>
    </html>
  );
}
