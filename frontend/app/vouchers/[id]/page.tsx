"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import {
  API_BASE_URL,
  getVoucher,
  runOCR,
  extractVoucher,
  analyzeVoucher,
  postVoucher,
  getVoucherJournalEntry,
  uploadPaymentVoucher,
  extractPaymentVoucher,
} from "@/lib/api";

type Voucher = {
  id: number;
  filename: string;
  file_path: string;
  status: string;
  ocr_text: string | null;
  ai_result: string | null;
};

type JournalEntry = {
  lines: {
    direction: string;
    account_code: string;
    account_name: string;
    amount: number;
  }[];
  items?: {
    name?: string;
    category_hint?: string;
    amount?: number;
    tax_rate?: string;
    tax?: number;
  }[];
  item_summary?: string;
};

export default function VoucherDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [voucher, setVoucher] = useState<Voucher | null>(null);
  const [journalEntry, setJournalEntry] = useState<JournalEntry | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [isPaid, setIsPaid] = useState(true);
  const [fullyPaid, setFullyPaid] = useState(true);
  const [companyPaid, setCompanyPaid] = useState(true);
  const [employeeName, setEmployeeName] = useState("");
  const [employeeHasAdvance, setEmployeeHasAdvance] = useState(false);
  const [vatDeductible, setVatDeductible] = useState(false);
  const [paymentVoucherId, setPaymentVoucherId] = useState<number | null>(null);
const [paymentUploading, setPaymentUploading] = useState(false);

  async function loadVoucher() {
    const data = await getVoucher(id);
    setVoucher(data);
  }

  async function loadJournalEntry() {
    try {
      const data = await getVoucherJournalEntry(id);
      setJournalEntry(data);
    } catch {
      setJournalEntry(null);
    }
  }

  useEffect(() => {
    loadVoucher();
    loadJournalEntry();
  }, [id]);

  function showToast(text: string) {
    setMessage(text);
    setTimeout(() => setMessage(""), 3000);
  }

  function getExtracted() {
    if (!voucher?.ai_result) return null;

    try {
      const parsed =
        typeof voucher.ai_result === "string"
          ? JSON.parse(voucher.ai_result)
          : voucher.ai_result;

      return parsed?.stage === "extracted" ? parsed.extracted : parsed;
    } catch {
      return null;
    }
  }

  async function handleExtract() {
    try {
      setLoading(true);
      await extractVoucher(id);
      await loadVoucher();
      showToast("AI 识别票据成功");
    } catch (error) {
      console.error(error);
      showToast("AI 识别票据失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleUploadPaymentVoucher(
  event: React.ChangeEvent<HTMLInputElement>
) {
  const file = event.target.files?.[0];

  if (!file) return;

  try {
    setPaymentUploading(true);

    const result = await uploadPaymentVoucher(file);

    console.log("upload payment voucher result:", result);

const paymentId =
  result.payment_voucher_id ||
  result.id ||
  result.payment_voucher?.id;

setPaymentVoucherId(paymentId);

const extractResult = await extractPaymentVoucher(paymentId);
console.log("payment voucher extract result:", extractResult);

showToast("支付凭证上传并识别成功");

    showToast("支付凭证上传成功");
  } catch (error) {
    console.error(error);
    showToast("支付凭证上传失败");
  } finally {
    setPaymentUploading(false);
  }
}

  async function handleAnalyze() {
  const extracted = getExtracted();

  if (!extracted) {
    showToast("请先点击 AI 识别票据，再生成会计分录");
    return;
  }

  if (isPaid && !paymentVoucherId) {
    showToast("已支付时，请先上传支付凭证");
    return;
  }

  if (isPaid && !companyPaid && !employeeName.trim()) {
    showToast("员工垫付时，请填写员工姓名");
    return;
  }

  const payload = {
    is_paid: isPaid,
    fully_paid: isPaid ? fullyPaid : false,
    payment_voucher_id: isPaid ? paymentVoucherId : null,
    company_paid: isPaid ? companyPaid : false,
    employee_name: isPaid && !companyPaid ? employeeName : null,
    employee_has_advance: isPaid && !companyPaid ? employeeHasAdvance : false,
    vat_deductible: vatDeductible,
  };

  console.log("analyze payload:", payload);

  try {
    setLoading(true);

    await analyzeVoucher(id, payload);

    await loadVoucher();

    try {
      await loadJournalEntry();
    } catch (error) {
      console.warn("分录暂时未返回，但 analyze 已成功:", error);
    }

    showToast("会计分录生成成功");
  } catch (error) {
  console.error(error);

  const errorMessage =
    error instanceof Error ? error.message : String(error);

  if (
    errorMessage.includes("Wrong voucher endpoint") ||
    errorMessage.includes("seller_name") ||
    errorMessage.includes("销售")
  ) {
    showToast("这张票据看起来是销售发票，请切换到【上传销售发票】入口重新上传或处理。");
    return;
  }

  showToast("生成会计分录失败");
} finally {
    setLoading(false);
  }
}

  async function handlePost() {
    try {
      setLoading(true);
      await postVoucher(id);
      await loadVoucher();
      await loadJournalEntry();
      showToast("确认入账成功");
    } catch (error) {
      console.error(error);
      showToast("确认入账失败");
    } finally {
      setLoading(false);
    }
  }

  if (!voucher) {
    return <main>正在加载凭证详情...</main>;
  }

  const extracted = getExtracted();
  let aiResult: any = null;

  try {
    aiResult =
      typeof voucher.ai_result === "string"
        ? JSON.parse(voucher.ai_result)
        : voucher.ai_result;
  } catch {
    aiResult = null;
  }

  const unpaidAmount = aiResult?.unpaid_amount;
  const counterparty = aiResult?.counterparty || aiResult?.employee_name || "-";
  const businessType = aiResult?.business_type;
  const isSalesVoucher =
    businessType === "sale" || businessType === "sales";
  const matchedInvoiceId = aiResult?.matched_invoice_id;
  const matchedInvoiceFilename = aiResult?.matched_invoice_filename;
  const isPaymentVoucher =
    aiResult?.document_type === "payment_voucher" ||
    aiResult?.document_type === "fund_voucher" ||
    aiResult?.extracted?.document_type === "payment_voucher";
  const isCompleted =
    voucher.status === "posted" &&
    Number(unpaidAmount || 0) === 0;
  const isPosted = voucher.status === "posted";
  const hasAiResult = Boolean(voucher.ai_result);

  const canExtract =
    !hasAiResult &&
    (voucher.status === "uploaded" || voucher.status === "ocr_done");

  const hasAnalyzed =
    hasAiResult ||
    voucher.status === "analyzed" ||
    voucher.status === "posted";

  const hasPosted = voucher.status === "posted";

  return (
    <main style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 24px" }}>
      <h1>凭证详情</h1>

      <p>当前凭证 ID：{voucher.id}</p>
      <p>当前状态：{voucher.status}</p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(420px, 0.9fr) minmax(520px, 1.1fr)",
          alignItems: "start",
          gap: 32,
        }}
      >
        <div
          className="card"
          style={{
            gridRow: "1 / span 2",
            padding: 28,
            borderRadius: 18,
            background: "#fff",
            boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
            border: "1px solid #eee",
          }}
        >
          <h2>凭证预览</h2>
          <img
            src={`${API_BASE_URL}/${voucher.file_path}`}
            alt="凭证图片"
            style={{
              width: "100%",
              maxHeight: 420,
              objectFit: "contain",
              background: "#111",
              borderRadius: 14,
            }}
          />
        </div>

        {(Number(unpaidAmount) > 0 || isCompleted || (isPosted && !isCompleted)) && (
          <div
            className="card"
            style={{
              gridColumn: "2",
              padding: 28,
              borderRadius: 18,
              background: Number(unpaidAmount) > 0 ? "#fff7e6" : "#fff",
              boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
              border: "1px solid #eee",
            }}
          >
            <h2>⚠️ 待处理事项</h2>
            {isPosted && !isCompleted ? (
              <>
                <p style={{ fontSize: 18, fontWeight: 700 }}>
                  已入账，但业务未结清
                </p>
                <p>
                  待支付金额：<strong>¥{unpaidAmount}</strong>
                </p>
                <p>
                  支付对象：{counterparty}
                </p>
              </>
            ) : Number(unpaidAmount) > 0 && (
              <>
                <p style={{ fontSize: 22, fontWeight: 700 }}>
                  待支付：¥{unpaidAmount}
                </p>
                <p>支付对象：{counterparty}</p>
              </>
            )}
            {isCompleted && (
              <p>已完成：该凭证已完成入账，业务已结束。</p>
            )}
          </div>
        )}

        {!isCompleted ? (
        <div
          className="card"
          style={{
            gridColumn: "2",
            width: "100%",
            padding: 28,
            borderRadius: 18,
            background: "#fff",
            boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
            border: "1px solid #eee",
          }}
        >
          <h2>主流程操作</h2>
          <p style={{ color: "#6b7280", fontSize: 14 }}>
            根据付款状态和支付凭证生成会计分录。
          </p>
          <span
            style={{
              display: "inline-block",
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              background: hasPosted
                ? "#ecfdf5"
                : canExtract
                ? "#fff7e6"
                : "#eff6ff",
              color: hasPosted
                ? "#047857"
                : canExtract
                ? "#92400e"
                : "#1d4ed8",
              marginTop: 8,
              marginBottom: 16,
            }}
          >
            {hasPosted
              ? "✓ 已入账"
              : canExtract
              ? "① 待AI识别"
              : "✓ 已完成AI识别"}
          </span>

          {!hasPosted && (canExtract || hasAnalyzed) && (
            <button
              onClick={handleExtract}
              disabled={loading}
              style={{
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                background: "#2563eb",
                color: "#fff",
              }}
            >
              {loading
                ? "处理中..."
                : hasAnalyzed
                ? "重新识别"
                : "AI识别票据"}
            </button>
          )}

          <div
            style={{
              marginTop: 24,
              marginBottom: 24,
              padding: 24,
              background: "#fff",
              borderRadius: 16,
              border: "1px solid #e5e7eb",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 20,
            }}
          >
            <h3 style={{ gridColumn: "1 / -1" }}>
              {isSalesVoucher ? "收款信息" : "付款 / 税务信息"}
            </h3>

            {isSalesVoucher ? (
              <>
                <div style={{ marginTop: 16 }}>
                  <strong>是否已收款</strong>
                  <p>{aiResult?.is_received ? "是" : "否"}</p>
                </div>

                <div style={{ marginTop: 16 }}>
                  <strong>是否全额收款</strong>
                  <p>{aiResult?.fully_received ? "是" : "否"}</p>
                </div>

                <div style={{ marginTop: 16 }}>
                  <strong>收款状态</strong>
                  <p>{aiResult?.receive_status || "-"}</p>
                </div>

                <div style={{ marginTop: 16 }}>
                  <strong>已收金额</strong>
                  <p>¥{aiResult?.received_amount ?? "-"}</p>
                </div>

                <div style={{ marginTop: 16 }}>
                  <strong>剩余应收金额</strong>
                  <p>¥{aiResult?.remaining_receivable_amount ?? "-"}</p>
                </div>
              </>
            ) : (
              <>
            <div style={{ marginTop: 16 }}>
              <strong>是否已支付</strong>
              {isPaid && (
  <div style={{ marginTop: 20 }}>
    <strong>是否全额支付</strong>
    <div style={{ marginTop: 8, display: "flex", gap: 20 }}>
      <label>
        <input
          type="radio"
          checked={fullyPaid}
          onChange={() => setFullyPaid(true)}
        />
        全额支付
      </label>

      <label>
        <input
          type="radio"
          checked={!fullyPaid}
          onChange={() => setFullyPaid(false)}
        />
        部分支付
      </label>
    </div>
  </div>
)}
              <div style={{ marginTop: 8, display: "flex", gap: 20 }}>
                <label>
                  <input
                    type="radio"
                    checked={isPaid}
                    onChange={() => setIsPaid(true)}
                  />
                  已支付
                </label>

                <label>
                  <input
                    type="radio"
                    checked={!isPaid}
                    onChange={() => setIsPaid(false)}
                  />
                  未支付
                </label>
              </div>
            </div>

            {isPaid && (
              <div style={{ marginTop: 20, gridColumn: "1 / -1" }}>
                <strong>支付方式</strong>
                {isPaid  &&(
  <div
    style={{
      gridColumn: "1 / -1",
      marginTop: 20,
      padding: 20,
      background: "#f9fafb",
      borderRadius: 14,
      border: "1px dashed #cbd5e1",
    }}
  >
    <strong>上传支付凭证</strong>

    <p style={{ color: "#666" }}>
      已支付时，请上传付款凭证：
      公司支付可上传银行回单，
      员工垫付可上传微信/支付宝/刷卡截图。
    </p>

    <input
      type="file"
      accept="image/*,.pdf"
      onChange={handleUploadPaymentVoucher}
      disabled={paymentUploading}
    />

    {paymentUploading && <p>支付凭证上传中...</p>}

    {paymentVoucherId && (
      <p style={{ color: "green" }}>
        已上传支付凭证，ID：{paymentVoucherId}
      </p>
    )}
  </div>
)}
                <div style={{ marginTop: 8, display: "flex", gap: 20 }}>
                  <label>
                    <input
                      type="radio"
                      checked={companyPaid}
                      onChange={() => setCompanyPaid(true)}
                    />
                    公司支付
                  </label>

                  <label>
                    <input
                      type="radio"
                      checked={!companyPaid}
                      onChange={() => setCompanyPaid(false)}
                    />
                    员工垫付
                  </label>
                </div>
              </div>
            )}

            {isPaid && !companyPaid && (
              <div
                style={{
                  marginTop: 20,
                  padding: 16,
                  background: "white",
                  borderRadius: 10,
                  border: "1px solid #ddd",
                }}
              >
                <label>
                  <strong>员工姓名：</strong>
                  <input
                    value={employeeName}
                    onChange={(event) => setEmployeeName(event.target.value)}
                    placeholder="例如：张三"
                    style={{
                      marginLeft: 10,
                      padding: 8,
                      width: 220,
                    }}
                  />
                </label>

                <div style={{ marginTop: 16 }}>
                  <strong>员工是否有预支/备用金</strong>
                  <div style={{ marginTop: 8, display: "flex", gap: 20 }}>
                    <label>
                      <input
                        type="radio"
                        checked={employeeHasAdvance}
                        onChange={() => setEmployeeHasAdvance(true)}
                      />
                      是
                    </label>

                    <label>
                      <input
                        type="radio"
                        checked={!employeeHasAdvance}
                        onChange={() => setEmployeeHasAdvance(false)}
                      />
                      否
                    </label>
                  </div>
                </div>
              </div>
            )}

            <div style={{ marginTop: 20 }}>
              <strong>是否抵扣增值税</strong>
              <div style={{ marginTop: 8, display: "flex", gap: 20 }}>
                <label>
                  <input
                    type="radio"
                    checked={vatDeductible}
                    onChange={() => setVatDeductible(true)}
                  />
                  是
                </label>

                <label>
                  <input
                    type="radio"
                    checked={!vatDeductible}
                    onChange={() => setVatDeductible(false)}
                  />
                  否
                </label>
              </div>
            </div>
              </>
            )}
          </div>

          {hasAnalyzed && !hasPosted && (
          <div
            style={{
              gridColumn: "1 / -1",
              display: "flex",
              gap: 12,
              marginTop: 24,
            }}
          >
            <button
            onClick={handleAnalyze}
            disabled={loading}
            style={{
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              background: "#2563eb",
              color: "#fff",
            }}
          >
            生成会计分录
            </button>

            <button
            onClick={handlePost}
            disabled={loading}
            style={{
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              background: "#2563eb",
              color: "#fff",
            }}
          >
            确认入账
            </button>
          </div>
          )}

        </div>
        ) : null}
      </div>

      {extracted && (
        <div
          className="card"
          style={{
            marginTop: 30,
            padding: 28,
            borderRadius: 18,
            background: "#fff",
            boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
            border: "1px solid #eee",
          }}
        >
          <h2>AI 识别票据结果</h2>

          <table>
            <tbody>
              <tr>
                <td>发票类型</td>
                <td>{extracted.invoice_type || "-"}</td>
              </tr>
              <tr>
                <td>发票号码</td>
                <td>{extracted.invoice_number || "-"}</td>
              </tr>
              <tr>
                <td>开票日期</td>
                <td>{extracted.transaction_date || "-"}</td>
              </tr>
              <tr>
                <td>购买方</td>
                <td>{extracted.buyer_name || "-"}</td>
              </tr>
              <tr>
                <td>销售方</td>
                <td>{extracted.seller_name || "-"}</td>
              </tr>
              <tr>
                <td>不含税金额</td>
                <td>¥{extracted.amount ?? "-"}</td>
              </tr>
              <tr>
                <td>税额</td>
                <td>¥{extracted.tax ?? "-"}</td>
              </tr>
              <tr>
                <td>价税合计</td>
                <td>¥{extracted.total ?? "-"}</td>
              </tr>
              <tr>
                <td>业务性质</td>
                <td>{extracted.business_nature || "-"}</td>
              </tr>
              <tr>
                <td>建议科目</td>
                <td>
                  {extracted.suggested_debit_account_code || "-"}{" "}
                  {extracted.suggested_debit_account_name || ""}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {(matchedInvoiceId || isPaymentVoucher) && (
        <div
          className="card"
          style={{
            marginTop: 30,
            padding: 28,
            borderRadius: 18,
            background: "#fff",
            boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
            border: "1px solid #eee",
          }}
        >
          <h2>关联发票</h2>
          {matchedInvoiceId ? (
            <>
              <p>
                发票名称：
                {matchedInvoiceFilename || `发票 #${matchedInvoiceId}`}
              </p>
              <Link href={`/vouchers/${matchedInvoiceId}`}>查看发票</Link>
            </>
          ) : (
            <p>关联发票：暂未匹配</p>
          )}
        </div>
      )}

      <div
        className="card"
        style={{
          marginTop: 30,
          padding: 28,
          borderRadius: 18,
          background: "#fff",
          boxShadow: "0 8px 24px rgba(0,0,0,0.06)",
          border: "1px solid #eee",
        }}
      >
        {(() => {
  let aiResult: any = null;

  try {
    aiResult =
      typeof voucher?.ai_result === "string"
        ? JSON.parse(voucher.ai_result)
        : voucher?.ai_result;
  } catch {
    aiResult = null;
  }

  const unpaidAmount = aiResult?.unpaid_amount;
  const sellerName = aiResult?.seller_name || aiResult?.counterparty;

  if (unpaidAmount === undefined || unpaidAmount === null) {
    return null;
  }

  return (
    <div
      style={{
        marginTop: 20,
        marginBottom: 20,
        padding: 16,
        border: "1px solid #ddd",
        borderRadius: 8,
        background: "#fff7e6",
      }}
    >
      <h3>付款状态</h3>

      {Number(unpaidAmount) > 0 ? (
        <>
          <p>
            <strong>仍需支付：</strong>¥{unpaidAmount}
          </p>
          <p>
            <strong>应付对象：</strong>{sellerName || "-"}
          </p>
        </>
      ) : (
        <p>
          <strong>付款状态：</strong>已付清
        </p>
      )}
    </div>
  );
})()}
        <h2>会计分录</h2>

        {journalEntry ? (
          <>
            {journalEntry.items && journalEntry.items.length > 0 && (
              <>
                <h3>商品 / 服务明细</h3>
                <table>
                  <thead>
                    <tr>
                      <th>名称</th>
                      <th>分类</th>
                      <th>金额</th>
                      <th>税率</th>
                      <th>税额</th>
                    </tr>
                  </thead>
                  <tbody>
                    {journalEntry.items.map((item, index) => (
                      <tr key={index}>
                        <td>{item.name || "-"}</td>
                        <td>{item.category_hint || "-"}</td>
                        <td>¥{item.amount ?? "-"}</td>
                        <td>{item.tax_rate || "-"}</td>
                        <td>¥{item.tax ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            <h3 style={{ marginTop: 24 }}>会计分录行</h3>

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
                {journalEntry.lines?.map((line, index) => (
                  <tr key={index}>
                    <td>{line.direction}</td>
                    <td>{line.account_code}</td>
                    <td>{line.account_name}</td>
                    <td>¥{line.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <p>暂无分录</p>
        )}
      </div>

      {message && (
        <div
          style={{
            position: "fixed",
            bottom: 20,
            right: 20,
            background: "#111827",
            color: "white",
            padding: "12px 18px",
            borderRadius: 8,
          }}
        >
          {message}
        </div>
      )}

      <br />
      <br />

      <Link href="/vouchers">返回凭证列表</Link>
      <br />
      <Link href="/">返回首页</Link>
    </main>
  );
}
