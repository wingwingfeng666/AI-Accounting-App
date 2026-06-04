"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadFundVoucher } from "@/lib/api";

export default function FundVoucherUploadPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      const result = await uploadFundVoucher(file);

      const id = result.fund_voucher_id || result.id || result.voucher?.id;
      router.push(`/fund-vouchers/${id}`);
    } catch (error) {
      console.error(error);
      alert("资金流水上传失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>上传资金流水 / 无票收支</h1>

      <div className="card">
        <input type="file" accept="image/*,.pdf" onChange={handleUpload} />
        {loading && <p>上传中...</p>}
      </div>
    </main>
  );
}