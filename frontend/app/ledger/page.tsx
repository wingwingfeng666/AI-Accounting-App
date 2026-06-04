"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getLedger } from "@/lib/api";

type LedgerLine = {
  id: number;
  account_id: number;
  account_code: string;
  account_name: string;
  debit: string;
  credit: string;
};

type JournalEntry = {
  id: number;
  voucher_id: number;
  description: string;
  posted: boolean;
  created_at: string;
  lines: LedgerLine[];
};

export default function LedgerPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const pageSize = 20;

  async function loadLedger() {
    try {
      setLoading(true);
      setMessage("");

      const data = await getLedger();

      console.log("账簿数据:", data);

      setEntries(data.journal_entries || []);
    } catch (error) {
      console.error(error);
      setMessage("获取账簿失败，请确认后端已启动");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLedger();
  }, []);

  const filteredEntries = entries.filter((entry) =>
    [
      entry.id,
      entry.voucher_id,
      entry.description,
      entry.created_at,
      ...entry.lines.map(
        (line) =>
          `${line.account_code} ${line.account_name} ${line.debit} ${line.credit}`
      ),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(searchText.trim().toLowerCase())
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEntries.length / pageSize)
  );

  const pagedEntries = filteredEntries.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function goToPage() {
    const page = Number(pageInput);

    if (Number.isNaN(page)) return;

    setCurrentPage(Math.min(totalPages, Math.max(1, page)));
  }

  return (
    <main>
      <h1>账簿</h1>

      {loading && <p>正在加载账簿...</p>}

      {message && <p>{message}</p>}

      {!loading && entries.length === 0 && !message && <p>暂无账簿数据</p>}

      {!loading && entries.length > 0 && (
        <>
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <input
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setCurrentPage(1);
                setPageInput("1");
              }}
              placeholder="搜索分录编号、来源单据、摘要、科目、金额..."
              style={{
                width: "100%",
                maxWidth: 520,
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #d1d5db",
              }}
            />
          </div>
          <p style={{ color: "#6b7280", marginTop: 8 }}>
            共 {filteredEntries.length} 条 / 全部 {entries.length} 条
          </p>
        </div>

        <table>
          <thead>
            <tr>
              <th>分录编号</th>
              <th>来源单据</th>
              <th>摘要</th>
              <th>借方</th>
              <th>贷方</th>
              <th>创建时间</th>
            </tr>
          </thead>

          <tbody>
            {pagedEntries.map((entry) => {
              const debitLine = entry.lines.find(
                (line) => Number(line.debit) > 0
              );

              const creditLine = entry.lines.find(
                (line) => Number(line.credit) > 0
              );

              return (
                <tr key={entry.id}>
                  <td>{entry.id}</td>

                <td>
                   <Link href={`/vouchers/${entry.voucher_id}`}>
                   采购发票 #{entry.voucher_id}
                   </Link>
                </td>
                  <td>{entry.description}</td>

                  <td>
                    {debitLine
                      ? `${debitLine.account_code} ${debitLine.account_name}：${debitLine.debit}`
                      : "-"}
                  </td>

                  <td>
                    {creditLine
                      ? `${creditLine.account_code} ${creditLine.account_name}：${creditLine.credit}`
                      : "-"}
                  </td>

                  <td>{entry.created_at}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginTop: 16,
          }}
        >
          <button
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            上一页
          </button>
          <span>
            第 {currentPage} 页 / 共 {totalPages} 页
          </span>
          <input
            type="number"
            min={1}
            max={totalPages}
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            style={{
              width: 80,
              padding: "6px 8px",
            }}
          />
          <button onClick={goToPage}>跳转</button>
          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            下一页
          </button>
        </div>
        </>
      )}

      <br />

      <Link href="/">返回首页</Link>
    </main>
  );
}
