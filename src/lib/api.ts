import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ||
  "https://nolimitz-backend.onrender.com";

const DEVICE_ID_KEY = "nolimitz_device_id";

function createRandomId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return "web-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function getDeviceId(): Promise<string> {
  const isNative = Capacitor.isNativePlatform();

  if (isNative) {
    const existing = await Preferences.get({ key: DEVICE_ID_KEY });

    if (existing.value) {
      return existing.value;
    }

    const newId = "android-" + createRandomId();
    await Preferences.set({ key: DEVICE_ID_KEY, value: newId });
    return newId;
  }

  const existingWeb = window.localStorage.getItem(DEVICE_ID_KEY);
  if (existingWeb) {
    return existingWeb;
  }

  const newWebId = "web-" + createRandomId();
  window.localStorage.setItem(DEVICE_ID_KEY, newWebId);
  return newWebId;
}

async function readErrorMessage(res: Response) {
  try {
    const data = await res.json();

    if (typeof data?.detail === "string") {
      return data.detail;
    }

    if (typeof data?.message === "string") {
      return data.message;
    }

    return "Request failed";
  } catch {
    return "Request failed";
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  const deviceId = await getDeviceId();

  const res = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "x-device-id": deviceId,
    },
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }

  return res.json();
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const deviceId = await getDeviceId();

  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-device-id": deviceId,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }

  return res.json();
}