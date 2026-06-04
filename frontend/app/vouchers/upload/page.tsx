"use client";

import Link from "next/link";

export default function UploadPage() {
  return (
    <main style={{ padding: 40 }}>
      <h1>上传凭证</h1>

      <div
        style={{
          display: "flex",
          gap: 20,
          marginTop: 30,
          flexWrap: "wrap",
        }}
      >
        <Link href="/vouchers/upload/purchase">
          <button>上传采购发票</button>
        </Link>

        <Link href="/sales-vouchers/upload">
          <button>上传销售发票</button>
        </Link>

        <Link href="/fund-vouchers/upload">
          <button>上传资金流水 / 无票收支</button>
        </Link>
      </div>
    </main>
  );
}