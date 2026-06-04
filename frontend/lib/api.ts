export const API_BASE_URL = "http://192.168.13.71:8000";

async function request(path: string, options?: RequestInit) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);

  if (!response.ok) {
    const errorText = await response.text();
    console.error("后端错误:", errorText);
    throw new Error(errorText);
  }

  return response.json();
}

export async function uploadVoucher(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return request("/api/vouchers/upload", {
    method: "POST",
    body: formData,
  });
}

export async function getVouchers() {
  return request("/api/vouchers/");
}

export async function getVoucher(voucherId: string) {
  return request(`/api/vouchers/${voucherId}`);
}

export async function runOCR(voucherId: string) {
  return request(`/api/vouchers/${voucherId}/ocr`, {
    method: "POST",
  });
}

export async function extractVoucher(voucherId: string) {
  return request(`/api/vouchers/${voucherId}/extract`, {
    method: "POST",
  });
}

export async function analyzeVoucher(voucherId: string, payload: any) {
  return request(`/api/vouchers/${voucherId}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function postVoucher(voucherId: string) {
  return request(`/api/vouchers/${voucherId}/post`, {
    method: "POST",
  });
}

export async function getVoucherJournalEntry(voucherId: string) {
  return request(`/api/vouchers/${voucherId}/journal-entry`);
}

export async function getLedger() {
  return request("/api/ledger/all");
}

export async function getAccounts() {
  return request("/api/accounts/");
}

export async function getCompanySetting() {
  return request("/api/settings/company");
}

export async function updateCompanySetting(companyName: string) {
  return request("/api/settings/company", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      company_name: companyName,
    }),
  });
}

export async function uploadPaymentVoucher(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return request("/api/payment-vouchers/upload", {
    method: "POST",
    body: formData,
  });
}

export async function getPaymentVoucher(id: string | number) {
  return request(`/api/payment-vouchers/${id}`);
}

export async function extractPaymentVoucher(id: string | number) {
  return request(`/api/payment-vouchers/${id}/extract`, {
    method: "POST",
  });
}

export async function uploadFundVoucher(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return request("/api/fund-vouchers/upload", {
    method: "POST",
    body: formData,
  });
}

export async function getFundVoucher(id: string) {
  return request(`/api/fund-vouchers/${id}`);
}

export async function extractFundVoucher(id: string) {
  return request(`/api/fund-vouchers/${id}/extract`, {
    method: "POST",
  });
}

export async function analyzeFundVoucher(id: string, payload: any) {
  return request(`/api/fund-vouchers/${id}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function suggestFundVoucherEntry(id: string, payload?: any) {
  return request(`/api/fund-vouchers/${id}/suggest-entry`, {
    method: "POST",
    headers: payload
      ? {
          "Content-Type": "application/json",
        }
      : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
  });
}

export async function acceptSuggestedFundVoucherEntry(id: string) {
  return request(`/api/fund-vouchers/${id}/accept-suggested-entry`, {
    method: "POST",
  });
}

export async function postFundVoucher(id: string) {
  return request(`/api/fund-vouchers/${id}/post`, {
    method: "POST",
  });
}

export async function getFundVoucherJournalEntry(id: string) {
  return request(`/api/fund-vouchers/${id}/journal-entry`);
}

export async function getFundVouchers() {
  return request("/api/fund-vouchers/");
}

export async function uploadSalesVoucher(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return request("/api/sales-vouchers/upload", {
    method: "POST",
    body: formData,
  });
}

export async function getSalesVoucher(id: string) {
  return request(`/api/sales-vouchers/${id}`);
}

export async function extractSalesVoucher(id: string) {
  return request(`/api/sales-vouchers/${id}/extract`, {
    method: "POST",
  });
}

export async function analyzeSalesVoucher(id: string, payload: any) {
  return request(`/api/sales-vouchers/${id}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function postSalesVoucher(id: string) {
  return request(`/api/sales-vouchers/${id}/post`, {
    method: "POST",
  });
}

export async function getSalesVoucherJournalEntry(id: string) {
  return request(`/api/sales-vouchers/${id}/journal-entry`);
}
