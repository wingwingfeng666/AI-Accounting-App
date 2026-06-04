"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAccounts } from "@/lib/api";

type Account = {
  id: number;
  code: string;
  name: string;
  account_type: string;
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadAccounts() {
    try {
      setLoading(true);
      setMessage("");

      const data = await getAccounts();

      console.log("会计科目数据:", data);

      setAccounts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      setMessage("获取会计科目失败，请确认后端已启动");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  return (
    <main>
      <h1>会计科目</h1>

      {loading && <p>正在加载会计科目...</p>}

      {message && <p style={{ color: "red" }}>{message}</p>}

      {!loading && accounts.length === 0 && !message && (
        <p>暂无会计科目数据</p>
      )}

      {!loading && accounts.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>科目编码</th>
              <th>科目名称</th>
              <th>科目类型</th>
            </tr>
          </thead>

          <tbody>
            {accounts.map((account) => (
              <tr key={account.id}>
                <td>{account.id}</td>
                <td>{account.code}</td>
                <td>{account.name}</td>
                <td>{account.account_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <br />

      <button onClick={loadAccounts}>重新加载</button>

      <br />
      <br />

      <Link href="/">返回首页</Link>
    </main>
  );
}