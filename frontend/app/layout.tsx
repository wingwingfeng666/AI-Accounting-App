import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 自动记账 App",
  description: "AI Accounting MVP",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <nav
          style={{
            background: "white",
            borderBottom: "1px solid #ddd",
            padding: "16px 40px",
            display: "flex",
            gap: "24px",
            alignItems: "center",
          }}
        >
          <strong>AI 自动记账 App</strong>

          <Link href="/">首页</Link>
          <Link href="/vouchers/upload">上传凭证</Link>
          <Link href="/vouchers">凭证列表</Link>
          <Link href="/ledger">账簿</Link>
          <Link href="/accounts">会计科目</Link>
          <Link href="/settings/company">公司设置</Link>
        </nav>

        {children}
      </body>
    </html>
  );
}