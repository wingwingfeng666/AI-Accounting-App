"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  getFundVoucher,
  extractFundVoucher,
  analyzeFundVoucher,
  suggestFundVoucherEntry,
  acceptSuggestedFundVoucherEntry,
  postFundVoucher,
  getFundVoucherJournalEntry,
} from "@/lib/api";

export default function FundVoucherDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [voucher, setVoucher] = useState<any>(null);
  const [journalEntry, setJournalEntry] = useState<any>(null);
  const [needAiSuggestion, setNeedAiSuggestion] = useState(false);
  const [suggestedEntry, setSuggestedEntry] = useState<any>(null);
  const [suggestionResult, setSuggestionResult] = useState<any>(null);
  const [questionsForUser, setQuestionsForUser] = useState<any[]>([]);
  const [canPost, setCanPost] = useState(false);
  const [loading, setLoading] = useState(false);

  const [direction, setDirection] = useState("auto");
  const [businessType, setBusinessType] = useState("auto");
  const [amount, setAmount] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [linkedVoucherId, setLinkedVoucherId] = useState("");
  const [companyPaid, setCompanyPaid] = useState(true);
  const [employeeName, setEmployeeName] = useState("");
  const [note, setNote] = useState("");

  async function loadData() {
    const data = await getFundVoucher(id);
    setVoucher(data);

    try {
      const entry = await getFundVoucherJournalEntry(id);
      setJournalEntry(entry);
      setCanPost(Boolean(entry?.lines?.length));
    } catch {
      setJournalEntry(null);
      setCanPost(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [id]);

async function handleExtract() {
  const result = await extractFundVoucher(id);
  console.log("fund voucher extract result:", result);

  let aiResult = null;

  try {
    aiResult =
      typeof result.ai_result === "string"
        ? JSON.parse(result.ai_result)
        : result.ai_result;
  } catch {
    aiResult = null;
  }

  const extracted = aiResult?.extracted || aiResult;

  setAmount(String(extracted?.total || extracted?.amount || ""));

  setCounterparty(
    extracted?.seller_name ||
      extracted?.payee_name ||
      extracted?.payer_name ||
      extracted?.buyer_name ||
      ""
  );

  await loadData();
  alert("AI 识别完成");
}
  async function handleAnalyze() {
    const payload: any = {
  direction: direction || "auto",
  business_type: businessType || "auto",
  amount: amount ? Number(amount) : null,
  counterparty,
  transaction_date: null,
  linked_voucher_id:
    businessType === "pay_accounts_payable" ||
    businessType === "collect_accounts_receivable"
      ? Number(linkedVoucherId)
      : null,
  linked_journal_entry_id: null,
  company_paid: companyPaid,
  employee_name: companyPaid ? null : employeeName,
  employee_has_advance: false,
  note: note.trim() || null,

};
    console.log("fund analyze payload:", payload);

    setLoading(true);
    setJournalEntry(null);
    setSuggestedEntry(null);
    setSuggestionResult(null);
    setQuestionsForUser([]);
    setNeedAiSuggestion(false);
    setCanPost(false);

    try {
      const result = await analyzeFundVoucher(id, payload);

      if (result?.status === "need_ai_suggestion") {
        setNeedAiSuggestion(true);
        alert("需要生成 AI 分录建议");
        return;
      }

      if (result?.journal_entry) {
        setJournalEntry(result.journal_entry);
        setCanPost(Boolean(result.journal_entry?.lines?.length));
      } else {
        await loadData();
      }

      alert("生成分录成功");
    } catch (error) {
      console.error(error);
      setCanPost(false);
      alert("生成分录失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleSuggestEntry() {
    const payload = {
      company_paid: companyPaid,
      employee_name: companyPaid ? null : employeeName,
      employee_has_advance: false,
      note: note.trim() || null,
    };

    setLoading(true);
    setSuggestedEntry(null);
    setSuggestionResult(null);
    setQuestionsForUser([]);
    setCanPost(false);

    try {
      const result = await suggestFundVoucherEntry(id, payload);

      if (result?.status === "need_user_input") {
        setQuestionsForUser(result.questions_for_user || []);
        return;
      }

      if (result?.status === "suggested") {
        setSuggestionResult(result);
        setSuggestedEntry(result.suggested_entry);
      }
    } catch (error) {
      console.error(error);
      alert("AI 分录建议生成失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleAcceptSuggestedEntry() {
    setLoading(true);

    try {
      await acceptSuggestedFundVoucherEntry(id);
      await loadData();
      setNeedAiSuggestion(false);
      setSuggestedEntry(null);
      setSuggestionResult(null);
      setQuestionsForUser([]);
      setCanPost(true);
      alert("AI 分录建议已确认");
    } catch (error) {
      console.error(error);
      alert("确认 AI 分录建议失败");
    } finally {
      setLoading(false);
    }
  }

  async function handlePost() {
  if (!canPost) {
    alert("请先生成或确认会计分录");
    return;
  }

  try {
    await postFundVoucher(id);

    await loadData();

    alert("入账成功");
  } catch (error) {
    console.error(error);
  }
}
  return (
    <main>
      <h1>资金流水详情</h1>

      <p>当前 ID：{id}</p>
      <p>状态：{voucher?.status}</p>

      <div className="card">
        <button onClick={handleExtract}>AI 识别资金流水</button>

        <h2>业务信息</h2>

        <label>
          资金方向�?
          <select value={direction} onChange={(e) => setDirection(e.target.value)}>
            <option value="auto">自动判断</option>
            <option value="outflow">资金流出 / 付款</option>
            <option value="inflow">资金流入 / 收款</option>
          </select>
        </label>

        <br /><br />

        <label>
  业务类型：
  <select
    value={businessType}
    onChange={(e) => setBusinessType(e.target.value)}
  >
    <option value="auto">自动判断</option>

    <option value="pay_accounts_payable">
      支付采购发票剩余应付账款
    </option>

    <option value="collect_accounts_receivable">
      收回销售发票剩余应收账款
    </option>

    <option value="employee_advance">员工垫付</option>

    <option value="reimburse_employee">员工报销</option>
  </select>
</label>

        <br /><br />

        <label>
          金额�?
          <input value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>

        <br /><br />

        <label>
          对方单位�?
          <input
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
          />
        </label>

        <br /><br />

        <label>
          关联发票 ID�?
          <input
            value={linkedVoucherId}
            onChange={(e) => setLinkedVoucherId(e.target.value)}
          />
        </label>

        <br /><br />

        <label>
          <input
            type="radio"
            checked={companyPaid}
            onChange={() => setCompanyPaid(true)}
          />
          公司账户
        </label>

        <label style={{ marginLeft: 20 }}>
          <input
            type="radio"
            checked={!companyPaid}
            onChange={() => setCompanyPaid(false)}
          />
          员工垫付
        </label>

        {!companyPaid && (
          <div style={{ marginTop: 12 }}>
            <label>
              员工姓名�?
              <input
                value={employeeName}
                onChange={(e) => setEmployeeName(e.target.value)}
              />
            </label>
          </div>
        )}

        <br /><br />

        <label>
          备注：
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：支付办公室租金"
            rows={3}
            style={{ display: "block", width: "100%", marginTop: 8 }}
          />
        </label>

        <br /><br />

        <button onClick={handleAnalyze} disabled={loading}>
          生成会计分录
        </button>
        {needAiSuggestion && (
          <button
            onClick={handleSuggestEntry}
            disabled={loading}
            style={{ marginLeft: 12 }}
          >
            生成 AI 分录建议
          </button>
        )}
        <button onClick={handlePost} disabled={loading || !canPost || voucher?.status === "posted"} style={{ marginLeft: 12 }}>
          确认入账
        </button>
      </div>

      {questionsForUser.length > 0 && (
        <div className="card" style={{ marginTop: 30 }}>
          <h2>需要补充信息</h2>
          <ul>
            {questionsForUser.map((question: any, index: number) => (
              <li key={index}>{String(question)}</li>
            ))}
          </ul>
          <p>请在上方备注中补充说明后，再生成 AI 分录建议。</p>
          <button onClick={handleSuggestEntry} disabled={loading}>
            重新生成 AI 分录建议
          </button>
        </div>
      )}

      {suggestedEntry?.lines?.length ? (
        <div className="card" style={{ marginTop: 30 }}>
          <h2>AI 分录建议</h2>
          {suggestionResult?.reason && <p>原因：{suggestionResult.reason}</p>}
          {suggestionResult?.confidence !== undefined && (
            <p>置信度：{suggestionResult.confidence}</p>
          )}
          {suggestionResult?.validation && (
            <p>
              校验：
              {typeof suggestionResult.validation === "string"
                ? suggestionResult.validation
                : JSON.stringify(suggestionResult.validation)}
            </p>
          )}

          <table>
            <thead>
              <tr>
                <th>方向</th>
                <th>科目编码</th>
                <th>科目名称</th>
                <th>金额</th>
              </tr>
            </thead>
            <tbody>
              {suggestedEntry.lines.map((line: any, index: number) => (
                <tr key={index}>
                  <td>{line.direction}</td>
                  <td>{line.account_code}</td>
                  <td>{line.account_name}</td>
                  <td>{line.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <button
            onClick={handleAcceptSuggestedEntry}
            disabled={loading}
            style={{ marginTop: 12 }}
          >
            确认采用 AI 分录建议
          </button>
        </div>
      ) : null}

      <div className="card" style={{ marginTop: 30 }}>
        <h2>会计分录</h2>

        {journalEntry?.lines?.length ? (
  <table>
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
