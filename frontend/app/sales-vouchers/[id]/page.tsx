"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import {
  getSalesVoucher,
  extractSalesVoucher,
  analyzeSalesVoucher,
  postSalesVoucher,
  getSalesVoucherJournalEntry,
} from "@/lib/api";


export default function SalesVoucherDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [voucher, setVoucher] = useState<any>(null);
  const [journalEntry, setJournalEntry] = useState<any>(null);

  const [loading, setLoading] = useState(false);

  async function loadData() {
    try {
      const data = await getSalesVoucher(id);
      setVoucher(data);

      try {
        const entry = await getSalesVoucherJournalEntry(id);
        setJournalEntry(entry);
      } catch {
        setJournalEntry(null);
      }
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    loadData();
  }, [id]);

  async function handleExtract() {
    try {
      setLoading(true);

      await extractSalesVoucher(id);

      await loadData();

      alert("AI识别成功");
    } catch (error) {
      console.error(error);
      alert("AI识别失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyze() {
    try {
      setLoading(true);

      await analyzeSalesVoucher(id, {
        is_received: false,
        fully_received: false,
        company_received: true,
        vat_output: true,
});

      await loadData();

      alert("生成会计分录成功");
    } catch (error) {
  console.error(error);

  const errorMessage =
    error instanceof Error ? error.message : String(error);

  if (
    errorMessage.includes("Wrong voucher endpoint") ||
    errorMessage.includes("buyer_name") ||
    errorMessage.includes("采购")
  ) {
    alert("这张票据看起来是采购发票，请切换到【上传采购发票】入口重新上传或处理。");
    return;
  }

  alert("生成会计分录失败");
} finally {
      setLoading(false);
    }
  }

  async function handlePost() {
    try {
      setLoading(true);

      await postSalesVoucher(id);

      await loadData();

      alert("确认入账成功");
    } catch (error) {
      console.error(error);
      alert("确认入账失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: 24 }}>
      <h1>销售发票详情</h1>

      <p>
        <strong>ID：</strong>
        {id}
      </p>

      <p>
        <strong>状态：</strong>
        {voucher?.status}
      </p>

      <div style={{ marginTop: 20 }}>
        <button onClick={handleExtract} disabled={loading}>
          AI识别票据
        </button>

        <button
          onClick={handleAnalyze}
          disabled={loading}
          style={{ marginLeft: 12 }}
        >
          生成会计分录
        </button>

        <button
          onClick={handlePost}
          disabled={loading}
          style={{ marginLeft: 12 }}
        >
          确认入账
        </button>
      </div>

      <div style={{ marginTop: 30 }}>
        <h2>票据信息</h2>

        <pre
          style={{
            background: "#f5f5f5",
            padding: 16,
            borderRadius: 8,
            overflow: "auto",
          }}
        >
          {JSON.stringify(voucher, null, 2)}
        </pre>
      </div>

      <div style={{ marginTop: 30 }}>
        <h2>会计分录</h2>

        {journalEntry?.lines?.length ? (
          <table border={1} cellPadding={8}>
            <thead>
              <tr>
                <th>方向</th>
                <th>科目编码</th>
                <th>科目名称</th>
                <th>金额</th>
              </tr>
            </thead>

            <tbody>
              {journalEntry.lines.map((line: any, index: number) => (
                <tr key={index}>
                  <td>{line.direction}</td>
                  <td>{line.account_code}</td>
                  <td>{line.account_name}</td>
                  <td>{line.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>暂无分录</p>
        )}
      </div>
    </main>
  );
}