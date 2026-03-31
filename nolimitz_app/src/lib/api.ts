const API_BASE = "http://192.168.1.192:8000";

function getDeviceId() {
  if (typeof window === "undefined") return "web-device";

  let deviceId = window.localStorage.getItem("nolimitz_device_id");

  if (!deviceId) {
    deviceId = crypto.randomUUID();
    window.localStorage.setItem("nolimitz_device_id", deviceId);
  }

  return deviceId;
}

export async function apiGet<T = any>(url: string): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: {
      "Content-Type": "application/json",
      "x-device-id": getDeviceId(),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `GET failed: ${res.status}`);
  }

  return res.json();
}

export async function apiPost<T = any>(url: string, data: any): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-device-id": getDeviceId(),
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `POST failed: ${res.status}`);
  }

  return res.json();
}

export async function saveClientMT5Settings(data: {
  license_key: string;
  mt_login: string;
  mt_password: string;
  mt_server: string;
  execute_trades: boolean;
  lot_size: number;
}) {
  return apiPost("/client/mt5/save", data);
}

export async function getClientHistory(licenseKey: string) {
  try {
    return await apiGet(`/client/history/${licenseKey}`);
  } catch (err) {
    console.error("History fetch failed:", err);
    return [];
  }
}

export async function toggleClientExecution(data: {
  license_key: string;
  execute_trades: boolean;
}) {
  return apiPost("/client/execution/toggle", data);
}