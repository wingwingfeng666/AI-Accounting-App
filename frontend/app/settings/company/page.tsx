"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getCompanySetting,
  updateCompanySetting,
} from "@/lib/api";

export default function CompanySettingPage() {
  const [companyName, setCompanyName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadCompanySetting() {
    try {
      const data = await getCompanySetting();
      setCompanyName(data.company_name || "");
    } catch (error) {
      console.error(error);
      setMessage("暂无公司名称，请先设置");
    }
  }

  async function handleSave() {
    if (!companyName.trim()) {
      setMessage("请输入公司名称");
      return;
    }

    try {
      setLoading(true);
      await updateCompanySetting(companyName);
      setMessage("公司名称保存成功");
    } catch (error) {
      console.error(error);
      setMessage("保存失败，请检查后端接口");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompanySetting();
  }, []);

  return (
    <main>
      <h1>公司设置</h1>

      <p>请输入你自己的公司名称，系统会用它判断发票中你是购买方还是销售方。</p>

      <input
        value={companyName}
        onChange={(event) => setCompanyName(event.target.value)}
        placeholder="请输入公司名称"
        style={{
          width: "400px",
          padding: "12px",
          fontSize: "16px",
          marginTop: "20px",
        }}
      />

      <br />
      <br />

      <button onClick={handleSave} disabled={loading}>
        {loading ? "保存中..." : "保存公司名称"}
      </button>

      {message && <p>{message}</p>}

      <br />

      <Link href="/">返回首页</Link>
    </main>
  );
}