"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getFundVouchers } from "@/lib/api";

export default function FundVoucherListPage() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    try {
      const data = await getFundVouchers();
      setVouchers(data);
    } catch (error) {
      console.error(error);
      alert("加载资金流水失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  return (
    <main>
      <h1>资金流水列表</h1>

      <Link href="/fund-vouchers/upload">
        <button>上传资金流水</button>
      </Link>

      <br />
      <br />

      {loading ? (
        <p>加载中...</p>
      ) : vouchers.length === 0 ? (
        <p>暂无资金流水</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>文件名</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>

          <tbody>
            {vouchers.map((voucher) => (
              <tr key={voucher.id}>
                <td>{voucher.id}</td>
                <td>{voucher.filename}</td>
                <td>{voucher.status}</td>
                <td>{voucher.created_at || "-"}</td>
                <td>
                  <Link href={`/fund-vouchers/${voucher.id}`}>
                    查看详情
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <br />

      <Link href="/">返回首页</Link>
    </main>
  );
}