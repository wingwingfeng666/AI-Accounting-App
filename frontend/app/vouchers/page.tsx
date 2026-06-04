"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getVouchers } from "@/lib/api";


type Voucher = {
  id: number;
  filename: string;
  status: string;
  ai_result?: string | null;
  created_at?: string | null;
};

function getPaymentStatus(voucher: Voucher) {
  let aiResult: any = null;

  try {
    aiResult =
      typeof voucher.ai_result === "string"
        ? JSON.parse(voucher.ai_result)
        : voucher.ai_result;
  } catch {
    aiResult = null;
  }

  if (!aiResult) {
    return { label: "未识别", color: "gray" };
  }

  const isSalesInvoice =
    (aiResult.document_type === "invoice" &&
      (aiResult.business_type === "sales" ||
        aiResult.business_type === "sale")) ||
    aiResult.document_type === "sales_invoice";

  if (isSalesInvoice) {
    const remainingReceivableAmount = Number(
      aiResult.remaining_receivable_amount || 0
    );
    const unreceivedAmount = Number(aiResult.unreceived_amount || 0);
    const receivedAmount = Number(aiResult.received_amount || 0);
    const filename = voucher.filename.toLowerCase();

    if (remainingReceivableAmount > 0 && receivedAmount > 0) {
      return { label: "部分收款", color: "orange" };
    }

    if (remainingReceivableAmount > 0) {
      return { label: "未收款", color: "red" };
    }

    if (unreceivedAmount > 0 && receivedAmount > 0) {
      return { label: "部分收款", color: "orange" };
    }

    if (unreceivedAmount > 0) {
      return { label: "未收款", color: "red" };
    }

    if (aiResult.is_received === true || aiResult.fully_received === true) {
      return { label: "已收款", color: "green" };
    }

    if (filename.includes("full_received")) {
      return { label: "已收款", color: "green" };
    }

    if (filename.includes("partial_received")) {
      return { label: "部分收款", color: "orange" };
    }

    if (filename.includes("unreceived")) {
      return { label: "未收款", color: "red" };
    }

    return { label: "待判断", color: "gray" };
  }

  if (
    aiResult.document_type === "payment_voucher" ||
    aiResult.document_type === "fund_voucher"
  ) {
    return { label: "已付款", color: "green" };
  }

  const fullyPaid = aiResult?.fully_paid;
  const isPaid = aiResult?.is_paid;
  const unpaidAmount = Number(aiResult?.unpaid_amount || 0);
  const paidAmount = Number(aiResult?.paid_amount || 0);

  if ((fullyPaid === true || isPaid === true) && unpaidAmount === 0) {
    return { label: "已付款", color: "green" };
  }

  if (isPaid === false) {
    return { label: "未付款", color: "red" };
  }

  if (unpaidAmount > 0 && paidAmount > 0) {
    return { label: "部分付款", color: "orange" };
  }

  if (unpaidAmount > 0 && paidAmount === 0) {
    return { label: "未付款", color: "red" };
  }

  return { label: "待判断", color: "gray" };
}

function getVoucherType(voucher: Voucher) {
  let aiResult: any = null;

  try {
    aiResult =
      typeof voucher.ai_result === "string"
        ? JSON.parse(voucher.ai_result)
        : voucher.ai_result;
  } catch {
    aiResult = null;
  }

  if (
    voucher.status === "uploaded" ||
    voucher.status === "ocr_done" ||
    !aiResult
  ) {
    return "待AI识别";
  }

  if (
    aiResult.document_type === "invoice" &&
    aiResult.business_type === "purchase"
  ) {
    return "采购发票";
  }

  if (
    aiResult.document_type === "invoice" &&
    (aiResult.business_type === "sales" ||
      aiResult.business_type === "sale")
  ) {
    return "销售发票";
  }

  if (aiResult.document_type === "sales_invoice") {
    return "销售发票";
  }

  if (aiResult.document_type === "payment_voucher") {
    return "支付凭证";
  }

  if (aiResult.document_type === "fund_voucher") {
    return "支付凭证";
  }

  // 临时兼容旧数据：后端 ai_result 尚未标准化时，最后才使用文件名兜底判断。
  const filename = voucher.filename.toLowerCase();

  if (filename.includes("sales")) {
    return "销售发票";
  }

  if (filename.includes("purchase")) {
    return "采购发票";
  }

  if (filename.includes("receipt")) {
    return "支付凭证";
  }

  if (filename.includes("fund")) {
    return "支付凭证";
  }

  return "待判断";
}

function getSearchText(voucher: Voucher) {
  let aiResult: any = null;

  try {
    aiResult =
      typeof voucher.ai_result === "string"
        ? JSON.parse(voucher.ai_result)
        : voucher.ai_result;
  } catch {
    aiResult = null;
  }

  return [
    voucher.id,
    voucher.filename,
    voucher.status,
    getVoucherType(voucher),
    getPaymentStatus(voucher).label,
    aiResult?.company_name,
    aiResult?.counterparty,
    aiResult?.buyer_name,
    aiResult?.seller_name,
    aiResult?.payer_name,
    aiResult?.payee_name,
    aiResult?.invoice_number,
    aiResult?.amount,
    aiResult?.total,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function getVoucherDate(voucher: Voucher) {
  let aiResult: any = null;

  try {
    aiResult =
      typeof voucher.ai_result === "string"
        ? JSON.parse(voucher.ai_result)
        : voucher.ai_result;
  } catch {
    aiResult = null;
  }

  return (
    aiResult?.transaction_date ||
    aiResult?.payment_date ||
    aiResult?.receipt_date ||
    aiResult?.receive_date ||
    voucher.created_at ||
    ""
  );
}

function getMatchedInvoice(voucher: Voucher) {
  let aiResult: any = null;

  try {
    aiResult =
      typeof voucher.ai_result === "string"
        ? JSON.parse(voucher.ai_result)
        : voucher.ai_result;
  } catch {
    aiResult = null;
  }

  if (!aiResult?.matched_invoice_id) {
    return null;
  }

  return {
    id: aiResult.matched_invoice_id,
    filename:
      aiResult.matched_invoice_filename ||
      `发票 #${aiResult.matched_invoice_id}`,
  };
}

function StatusTag({ status }: { status: string }) {
  let label = status;

  switch (status) {
    case "uploaded":
      label = "已上传";
      break;

    case "ocr_done":
      label = "AI识别完成";
      break;

    case "analyzed":
      label = "已生成分录";
      break;

    case "posted":
      label = "已入账";
      break;
  }

  return (
    <span className={`status-tag status-${status}`}>
      {label}
    </span>
  );
}

export default function VoucherListPage() {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [searchText, setSearchText] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const pageSize = 20;

  async function loadVouchers() {
    try {
      setLoading(true);
      setMessage("");

      const data = await getVouchers();

      setVouchers(data);
    } catch (error) {
      setMessage("获取凭证列表失败，请确认后端已启动");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVouchers();
  }, []);

  const filteredVouchers = vouchers.filter((voucher) => {
    const keywordMatched = getSearchText(voucher).includes(
      searchText.trim().toLowerCase()
    );

    const voucherDate = getVoucherDate(voucher);

    const dateMatched =
      (!startDate || voucherDate >= startDate) &&
      (!endDate || voucherDate <= endDate);

    return keywordMatched && dateMatched;
  });
  const totalPages = Math.max(
    1,
    Math.ceil(filteredVouchers.length / pageSize)
  );
  const pagedVouchers = filteredVouchers.slice(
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
      <h1>凭证列表</h1>

      {loading && <p>正在加载凭证列表...</p>}

      {message && <p>{message}</p>}

      {!loading && vouchers.length === 0 && !message && (
        <p>暂无凭证数据</p>
      )}

      {!loading && vouchers.length > 0 && (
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
                placeholder="搜索 ID、文件名、公司、金额、发票号..."
                style={{
                  width: "100%",
                  maxWidth: 520,
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                }}
              />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                  setPageInput("1");
                }}
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                }}
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                  setPageInput("1");
                }}
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                }}
              />
              <button
                onClick={() => {
                  setSearchText("");
                  setStartDate("");
                  setEndDate("");
                  setCurrentPage(1);
                  setPageInput("1");
                }}
              >
                清空筛选
              </button>
            </div>
            <p style={{ color: "#6b7280", marginTop: 8 }}>
              共 {filteredVouchers.length} 条 / 全部 {vouchers.length} 条
            </p>
          </div>

          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>文件名</th>
                <th>凭证类型</th>
                <th>状态</th>
                <th>业务状态</th>
                <th>关联发票</th>
                <th>操作</th>
              </tr>
            </thead>

            <tbody>
              {pagedVouchers.map((voucher) => (
              <tr key={voucher.id}>
                <td>{voucher.id}</td>
                <td>{voucher.filename}</td>
                <td>{getVoucherType(voucher)}</td>
                <td>
                  <StatusTag status={voucher.status} />
                </td>
                <td>
                  {(() => {
                    const paymentStatus = getPaymentStatus(voucher);

                    return (
                      <span style={{ color: paymentStatus.color }}>
                        {paymentStatus.label}
                      </span>
                    );
                  })()}
                </td>
                <td>
                  {(() => {
                    const matchedInvoice = getMatchedInvoice(voucher);

                    return matchedInvoice ? (
                      <Link href={`/vouchers/${matchedInvoice.id}`}>
                        {matchedInvoice.filename}
                      </Link>
                    ) : (
                      "暂未匹配"
                    );
                  })()}
                </td>
                <td>
                  <Link href={`/vouchers/${voucher.id}`}>查看详情</Link>
                </td>
              </tr>
              ))}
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
            <button onClick={goToPage}>
              跳转
            </button>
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
