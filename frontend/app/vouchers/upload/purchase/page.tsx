"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadVoucher } from "@/lib/api";

export default function PurchaseUploadPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      setLoading(true);

      const result = await uploadVoucher(file);

      const id =
        result.id ||
        result.voucher?.id ||
        result.voucher_id;

      router.push(`/vouchers/${id}`);
    } catch (error) {
      console.error(error);
      alert("采购发票上传失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: 40 }}>
      <h1>上传采购发票</h1>

      <input
        type="file"
        accept="image/*,.pdf"
        onChange={handleUpload}
        disabled={loading}
      />

      {loading && <p>上传中...</p>}
    </main>
  );
}