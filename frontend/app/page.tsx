import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <h1>AI 自动记账 App MVP</h1>

      <p>欢迎使用 AI 自动记账系统。</p>

      <hr style={{ margin: "30px 0" }} />

      <h2>功能菜单</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
          marginTop: "30px",
        }}
      >
        <Link href="/vouchers/upload">
          <div className="card">
            <h3>上传凭证</h3>
            <p>上传发票、收据、银行回单。</p>
          </div>
        </Link>

        <Link href="/vouchers">
          <div className="card">
            <h3>凭证列表</h3>
            <p>查看所有凭证状态。</p>
          </div>
        </Link>

        <Link href="/ledger">
          <div className="card">
            <h3>查看账簿</h3>
            <p>查看 AI 自动生成的会计分录。</p>
          </div>
        </Link>

        <Link href="/accounts">
          <div className="card">
            <h3>会计科目</h3>
            <p>查看系统支持的会计科目。</p>
          </div>
        </Link>
        <Link href="/fund-vouchers/upload">
           <button>上传资金流水 / 无票收支</button>
        </Link>

        <Link href="/fund-vouchers">
            <button>资金流水列表</button>
        </Link>
      </div>
    </main>
  );
}