"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadSalesVoucher } from "@/lib/api";

export default function UploadSalesVoucherPage() {
  const router = useRouter();

  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleUpload() {
    if (!file) {
      alert("请选择文件");
      return;
    }

    try {
      setLoading(true);

    const result = await uploadSalesVoucher(file);

      alert("销售发票上传成功");

      router.push(`/vouchers/${result.id}`);
    } catch (error) {
      console.error(error);
      alert("上传失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>上传销售发票</h1>

      <input
        type="file"
        accept="image/*,.pdf"
        onChange={(e) => {
          const selectedFile = e.target.files?.[0];

          if (selectedFile) {
            setFile(selectedFile);
          }
        }}
      />

      <br />
      <br />

      <button onClick={handleUpload} disabled={loading}>
        {loading ? "上传中..." : "上传销售发票"}
      </button>
    </main>
  );
}