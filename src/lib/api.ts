function getDeviceId() {
  let deviceId = localStorage.getItem("nolimitz_device_id");

  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem("nolimitz_device_id", deviceId);
  }

  return deviceId;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8001";

export async function apiGet<T>(path: string): Promise<T> {
  const deviceId = getDeviceId();

  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      "x-device-id": deviceId,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Request failed");
  }

  return res.json();
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const deviceId = getDeviceId();

  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-device-id": deviceId,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Request failed");
  }

  return res.json();
}