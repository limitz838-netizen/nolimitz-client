"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  Plus,
  Play,
  Pause,
  Trash2,
  Info,
  ShieldCheck,
  Radio,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import {
  apiGet,
  apiPost,
  getClientHistory,
  saveClientMT5Settings,
  toggleClientExecution,
} from "@/lib/api";

type Mode = "signal" | "auto_ea";
type TabKey = "home" | "metatrader";
type SymbolTab = "allowed" | "all";
type TradeDirection = "buy" | "sell" | "both";
type TradePlatform = "mt5" | "mt4";

type SymbolConfig = {
  direction: TradeDirection;
  lotSize: string;
  platform: TradePlatform;
  maxTrades: string;
};

type DashboardResponse = {
  license_key: string;
  client_name: string;
  client_email: string;
  status: string;
  ea_name: string;
  ea_code: string;
  mode: Mode;
  broker_name?: string | null;
  mt_login?: string | null;
  mt_server?: string | null;
  is_connected?: boolean;
  allowed_symbols?: string[];
};

type SavedSymbolResponse = {
  symbol: string;
  direction: TradeDirection;
  lot_size: string;
  platform: TradePlatform;
  max_trades: string;
  is_enabled: boolean;
};

type TradeHistoryItem = {
  id: number;
  license_id?: number;
  signal_id?: number;
  symbol: string;
  action: string;
  success: boolean;
  message?: string | null;
  order_id?: string | null;
  created_at?: string | null;
};

const DEFAULT_SYMBOL_CONFIG: SymbolConfig = {
  direction: "both",
  lotSize: "0.01",
  platform: "mt5",
  maxTrades: "1",
};

export default function Page() {
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [showInfo, setShowInfo] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showSymbols, setShowSymbols] = useState(false);
  const [showSymbolConfig, setShowSymbolConfig] = useState(false);
  const [showAddLicense, setShowAddLicense] = useState(false);
  const [showHistoryDropdown, setShowHistoryDropdown] = useState(false);
  const [smartExecutionOn, setSmartExecutionOn] = useState(false);

  const [licenseInput, setLicenseInput] = useState("");
  const [savedLicenseKey, setSavedLicenseKey] = useState("");
  const [checkingLicense, setCheckingLicense] = useState(false);

  const [loading, setLoading] = useState(true);
  const [savingMt5, setSavingMt5] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [tradeHistory, setTradeHistory] = useState<TradeHistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [serverOnline, setServerOnline] = useState(true);
  const [historyRefreshing, setHistoryRefreshing] = useState(false);
  const [tradePopup, setTradePopup] = useState<TradeHistoryItem | null>(null);
  const [lastPopupId, setLastPopupId] = useState<number | null>(null);

  const [floatingPos, setFloatingPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragMoved, setDragMoved] = useState(false);

  const [symbolsTab, setSymbolsTab] = useState<SymbolTab>("all");
  const [selectedSymbol, setSelectedSymbol] = useState("");
  const [symbolDraft, setSymbolDraft] =
    useState<SymbolConfig>(DEFAULT_SYMBOL_CONFIG);
  const [configuredSymbols, setConfiguredSymbols] = useState<
    Record<string, SymbolConfig>
  >({});

  const [mtLoginInput, setMtLoginInput] = useState("");
  const [mtPasswordInput, setMtPasswordInput] = useState("");
  const [mtServerInput, setMtServerInput] = useState("");

  const licenseKey = savedLicenseKey;

  const [robot, setRobot] = useState({
    name: "",
    subtitle: "powered by NolimitzBots",
    licenseKey: "",
    status: "",
    mode: "signal" as Mode,
    eaCode: "",
    clientName: "",
    mtLogin: "",
    mtServer: "",
    isConnected: false,
    ownerName: "NOLIMITZBOTS",
    ownerContact: "+254748714296",
    activeUntil: "Wed, 19 Sept 2035 12:00 am",
    allowedSymbols: [] as string[],
    allSymbols: [] as string[],
  });

  const modeLabel = robot.mode === "signal" ? "Signal Mode" : "Auto EA Mode";

  useEffect(() => {
    const storedKey = window.localStorage.getItem("nolimitz_license_key");
    if (storedKey) {
      setSavedLicenseKey(storedKey);
      setLicenseInput(storedKey);
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!licenseKey) {
      setLoading(false);
      return;
    }

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const data = await apiGet<DashboardResponse>(
          `/client/dashboard/${licenseKey}`
        );

        const adminSymbols =
          data.allowed_symbols && data.allowed_symbols.length > 0
            ? data.allowed_symbols
            : ["XAUUSD"];

        let savedConfigs: SavedSymbolResponse[] = [];
        try {
          savedConfigs = await apiGet<SavedSymbolResponse[]>(
            `/client/symbols/${licenseKey}`
          );
        } catch {
          savedConfigs = [];
        }

        const configMap: Record<string, SymbolConfig> = {};
        const allowedFromSaved: string[] = [];

        savedConfigs.forEach((item) => {
          configMap[item.symbol] = {
            direction: item.direction,
            lotSize: item.lot_size,
            platform: item.platform,
            maxTrades: item.max_trades,
          };

          if (item.is_enabled) {
            allowedFromSaved.push(item.symbol);
          }
        });

        setConfiguredSymbols(configMap);

        setRobot({
          name: data.ea_name || "NOLIMITZ PRO",
          subtitle: "powered by NolimitzBots",
          licenseKey: data.license_key || licenseKey,
          status: data.status || "",
          mode: data.mode || "signal",
          eaCode: data.ea_code || "",
          clientName: data.client_name || "",
          mtLogin: data.mt_login || "",
          mtServer: data.mt_server || "",
          isConnected: Boolean(data.is_connected),
          ownerName: "NOLIMITZBOTS",
          ownerContact: "+254748714296",
          activeUntil: "Wed, 19 Sept 2035 12:00 am",
          allowedSymbols: allowedFromSaved,
          allSymbols: adminSymbols,
        });

        setMtLoginInput(data.mt_login || "");
        setMtServerInput(data.mt_server || "");
        setSmartExecutionOn(Boolean(data.is_connected));

        await loadTradeHistory(licenseKey);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, [licenseKey]);

  useEffect(() => {
    if (!error && !successMessage) return;

    const timer = setTimeout(() => {
      setError("");
      setSuccessMessage("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [error, successMessage]);

  useEffect(() => {
  if (!tradePopup) return;

  const timer = setTimeout(() => {
    setTradePopup(null);
  }, 4000);

  return () => clearTimeout(timer);
}, [tradePopup]);

  useEffect(() => {
  if (!tradePopup) return;
  if (tradePopup.id === lastPopupId) return;

  setLastPopupId(tradePopup.id);

  try {
    const audio = new Audio("/trade-alert.mp3");
    audio.volume = 0.9;
    audio.play().catch(() => {
      // autoplay may be blocked until user interacts with page
    });
  } catch (err) {
    console.error("Sound alert failed", err);
  }
}, [tradePopup, lastPopupId]);

useEffect(() => {
  if (!tradePopup) return;

  const timer = setTimeout(() => {
    setTradePopup(null);
  }, tradePopup.success ? 4000 : 6500);

  return () => clearTimeout(timer);
}, [tradePopup]);

  useEffect(() => {
  if (!licenseKey) return;

  const interval = setInterval(() => {
    loadTradeHistory(licenseKey);
  }, 3000);

  return () => clearInterval(interval);
}, [licenseKey]);

  useEffect(() => {
    window.localStorage.setItem(
      "nolimitz_floating_pos",
      JSON.stringify(floatingPos)
    );
  }, [floatingPos]);

  useEffect(() => {
    const saved = window.localStorage.getItem("nolimitz_floating_pos");

    if (saved) {
      try {
        const parsed = JSON.parse(saved) as { x: number; y: number };
        setFloatingPos(parsed);
        return;
      } catch {}
    }

    setFloatingPos({
      x: window.innerWidth - 70,
      y: window.innerHeight - 160,
    });
  }, []);

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      if (!dragging) return;

      const iconSize = 34;
      const padding = 8;

      const newX = Math.max(
        padding,
        Math.min(window.innerWidth - iconSize - padding, e.clientX - iconSize / 2)
      );

      const newY = Math.max(
        padding,
        Math.min(window.innerHeight - iconSize - padding, e.clientY - iconSize / 2)
      );

      setDragMoved(true);
      setFloatingPos({ x: newX, y: newY });
    }

    function onTouchMove(e: TouchEvent) {
      if (!dragging) return;

      const touch = e.touches[0];
      if (!touch) return;

      const iconSize = 34;
      const padding = 8;

      const newX = Math.max(
        padding,
        Math.min(window.innerWidth - iconSize - padding, touch.clientX - iconSize / 2)
      );

      const newY = Math.max(
        padding,
        Math.min(window.innerHeight - iconSize - padding, touch.clientY - iconSize / 2)
      );

      setDragMoved(true);
      setFloatingPos({ x: newX, y: newY });
    }

    function onEnd() {
      setDragging(false);
      setTimeout(() => setDragMoved(false), 80);
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onEnd);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [dragging]);

  async function loadTradeHistory(currentLicenseKey: string) {
  try {
    setHistoryRefreshing(true);
    const history = await getClientHistory(currentLicenseKey);
    const nextHistory = history || [];

    if (tradeHistory.length > 0 && nextHistory.length > 0) {
      const latestOldId = tradeHistory[0]?.id;
      const latestNewId = nextHistory[0]?.id;

      if (latestNewId && latestNewId !== latestOldId) {
        setTradePopup(nextHistory[0]);
      }
    }

    setTradeHistory(nextHistory);
    setServerOnline(true);
  } catch (err) {
    console.error(err);
    setTradeHistory([]);
    setServerOnline(false);
  } finally {
    setHistoryRefreshing(false);
  }
}

  async function handleOpenHistory() {
    if (!licenseKey) return;
    await loadTradeHistory(licenseKey);
    setHistoryOpen(true);
  }

  function handleTouchStart() {
    setDragging(true);
    setDragMoved(false);
  }

  function handleDragStart() {
    setDragging(true);
    setDragMoved(false);
  }

  function handleDragEnd() {
    setDragging(false);
  }

  function handleFloatingIconClick() {
    if (dragMoved) return;
    void handleOpenHistory();
  }

async function handleLicenseContinue() {
  if (!licenseInput.trim()) {
    setError("Please enter your license key");
    return;
  }

  try {
    setCheckingLicense(true);
    setError("");
    setSuccessMessage("");

    const enteredKey = licenseInput.trim();

    const res = await apiPost<{
      valid: boolean;
      message: string;
      license_key?: string | null;
      status?: string | null;
      ea_id?: number | null;
    }>("/admin/licenses/validate", {
      license_key: enteredKey,
    });

    if (!res.valid) {
      setError(res.message || "Invalid license key");
      return;
    }

    window.localStorage.setItem("nolimitz_license_key", enteredKey);
    setSavedLicenseKey(enteredKey);
    setLicenseInput(enteredKey);
    setSuccessMessage("License key accepted");
  } catch (err) {
    console.error("License activation error:", err);
    setError(err instanceof Error ? err.message : "License activation failed");
  } finally {
    setCheckingLicense(false);
  }
}
 async function handleAddAnotherLicense() {
  if (!licenseInput.trim()) {
    setError("Please enter a valid license key");
    return;
  }

  try {
    setCheckingLicense(true);
    setError("");
    setSuccessMessage("");

    const enteredKey = licenseInput.trim();

    const res = await apiPost<{
      valid: boolean;
      message: string;
      license_key?: string | null;
      status?: string | null;
      ea_id?: number | null;
    }>("/admin/licenses/validate", {
      license_key: enteredKey,
    });

    if (!res.valid) {
      setError(res.message || "Invalid license key");
      return;
    }

    window.localStorage.setItem("nolimitz_license_key", enteredKey);
    setSavedLicenseKey(enteredKey);
    setLicenseInput(enteredKey);
    setShowAddLicense(false);
    setSuccessMessage("New license key added successfully");
  } catch (err) {
    console.error("Add license error:", err);
    setError(err instanceof Error ? err.message : "Failed to add license");
  } finally {
    setCheckingLicense(false);
  }
}
  function handleSelectSymbol(symbol: string) {
    setSelectedSymbol(symbol);
    setSymbolDraft(configuredSymbols[symbol] || DEFAULT_SYMBOL_CONFIG);
    setShowSymbolConfig(true);
  }

  async function handleSaveSymbolConfig() {
    if (!selectedSymbol) {
      setError("Please select a symbol first");
      return;
    }

    if (!symbolDraft.lotSize.trim()) {
      setError("Please enter lot size");
      return;
    }

    if (!symbolDraft.maxTrades.trim()) {
      setError("Please enter number of trades");
      return;
    }

    try {
      setError("");

      await apiPost("/client/symbols/save", {
        license_key: licenseKey,
        symbol: selectedSymbol,
        direction: symbolDraft.direction,
        lot_size: symbolDraft.lotSize,
        platform: symbolDraft.platform,
        max_trades: symbolDraft.maxTrades,
      });

      setConfiguredSymbols((prev) => ({
        ...prev,
        [selectedSymbol]: symbolDraft,
      }));

      setRobot((prev) => ({
        ...prev,
        allowedSymbols: Array.from(
          new Set([...prev.allowedSymbols, selectedSymbol])
        ),
      }));

      setSuccessMessage(`${selectedSymbol} configured successfully`);
      setSymbolsTab("allowed");
      setShowSymbolConfig(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save symbol");
    }
  }

  function handleRemoveConfiguredSymbol(symbol: string) {
    setConfiguredSymbols((prev) => {
      const next = { ...prev };
      delete next[symbol];
      return next;
    });

    setRobot((prev) => ({
      ...prev,
      allowedSymbols: prev.allowedSymbols.filter((item) => item !== symbol),
    }));

    if (selectedSymbol === symbol) {
      setSelectedSymbol("");
      setSymbolDraft(DEFAULT_SYMBOL_CONFIG);
    }

    setSuccessMessage(`${symbol} removed from allowed symbols`);
  }

  async function handleSaveMt5Details() {
    if (
      !mtLoginInput.trim() ||
      !mtServerInput.trim() ||
      !mtPasswordInput.trim()
    ) {
      setError("Please add MT login, password and server first");
      return;
    }

    try {
      setSavingMt5(true);
      setError("");
      setSuccessMessage("");

      const response = await apiPost<{
        success: boolean;
        message: string;
        license_key: string;
        mt_login: string;
        mt_server: string;
        broker_name?: string | null;
        is_connected: boolean;
      }>("/client/connect-mt5", {
        license_key: licenseKey,
        mt_login: mtLoginInput.trim(),
        mt_password: mtPasswordInput.trim(),
        mt_server: mtServerInput.trim(),
        broker_name: "MT5 Broker",
      });

      setRobot((prev) => ({
        ...prev,
        mtLogin: response.mt_login || mtLoginInput.trim(),
        mtServer: response.mt_server || mtServerInput.trim(),
        isConnected: Boolean(response.is_connected),
      }));

      setSuccessMessage(response.message || "MT5 details saved successfully");
      await loadTradeHistory(licenseKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save MT5 details");
    } finally {
      setSavingMt5(false);
    }
  }

  async function handleToggleExecution() {
  if (!robot.mtLogin || !robot.mtServer) {
    setError("Please add MT5 details first");
    setActiveTab("metatrader");
    return;
  }

  if (robot.allowedSymbols.length === 0) {
    setError("Please configure at least one symbol first");
    setShowSymbols(true);
    return;
  }

  if (!licenseKey) {
    setError("No license key found");
    return;
  }

  try {
    setError("");
    const next = !smartExecutionOn;

    await toggleClientExecution({
      license_key: licenseKey,
      execute_trades: next,
    });

    setSmartExecutionOn(next);
    setSuccessMessage(
      next ? "Smart Execution turned on" : "Smart Execution turned off"
    );
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Failed to update smart execution"
    );
  }
}

  function handleDeleteRobot() {
    window.localStorage.removeItem("nolimitz_license_key");
    setSavedLicenseKey("");
    setLicenseInput("");
    setShowDelete(false);
    setConfiguredSymbols({});
    setSelectedSymbol("");
    setSmartExecutionOn(false);
    setSuccessMessage("");
    setError("");
    setTradeHistory([]);
    setHistoryOpen(false);
    setShowHistoryDropdown(false);
  }

  if (!licenseKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),_transparent_30%),radial-gradient(circle_at_bottom,_rgba(16,185,129,0.14),_transparent_25%),linear-gradient(180deg,#030712_0%,#07111f_38%,#06111a_100%)] px-4 text-white">
        <div className="w-full max-w-md rounded-[30px] border border-white/15 bg-[linear-gradient(135deg,rgba(255,255,255,0.14),rgba(255,255,255,0.06))] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.5)] backdrop-blur-3xl">
          <div className="mb-5 text-center">
            <h1 className="text-3xl font-extrabold">NOLIMITZBOTS V2</h1>
            <p className="mt-2 text-sm text-white/70">
              Enter your valid license key to access your robot dashboard
            </p>
          </div>

          {error && (
            <div className="mb-3 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <label className="mb-4 block">
            <span className="mb-2 block text-sm text-white/75">License Key</span>
            <input
              value={licenseInput}
              onChange={(e) => setLicenseInput(e.target.value)}
              placeholder="Enter your license key"
              className="w-full rounded-2xl border border-white/10 bg-black/15 px-4 py-4 text-white outline-none placeholder:text-white/40"
            />
          </label>

          <button
            onClick={handleLicenseContinue}
            disabled={checkingLicense}
            className="w-full rounded-2xl bg-[linear-gradient(135deg,#34d399,#67e8f9)] px-4 py-4 text-lg font-bold text-slate-950 shadow-lg transition hover:scale-[1.01] disabled:opacity-60"
          >
            {checkingLicense ? "Checking..." : "Activate"}
          </button>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),_transparent_30%),radial-gradient(circle_at_bottom,_rgba(16,185,129,0.14),_transparent_25%),linear-gradient(180deg,#030712_0%,#07111f_38%,#06111a_100%)] text-white">
        <div className="rounded-2xl border border-white/10 bg-white/10 px-6 py-4 backdrop-blur-xl">
          Loading dashboard...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),_transparent_30%),radial-gradient(circle_at_bottom,_rgba(16,185,129,0.14),_transparent_25%),linear-gradient(180deg,#030712_0%,#07111f_38%,#06111a_100%)] text-white">
      <div className="flex min-h-screen w-full flex-col pb-28 pt-5">
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-2 flex items-center justify-between px-4"
        >
          <button className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 shadow-lg backdrop-blur-xl transition hover:bg-white/15">
            <Radio className="h-5 w-5" />
          </button>

          <div />

          <button
            onClick={() => setShowInfo(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 shadow-lg backdrop-blur-xl transition hover:bg-white/15"
          >
            <Info className="h-5 w-5" />
          </button>
        </motion.div>

        <div className="px-4">
          <AnimatePresence>
            {(error || successMessage) && (
              <motion.div
                initial={{ opacity: 0, y: -16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.98 }}
                className="fixed left-1/2 top-5 z-[60] w-[92%] max-w-md -translate-x-1/2"
              >
                <div
                  className={`rounded-2xl border px-4 py-4 text-sm font-semibold shadow-2xl backdrop-blur-xl ${
                    error
                      ? "border-red-400/20 bg-red-500/15 text-red-100"
                      : "border-emerald-400/20 bg-emerald-500/15 text-emerald-100"
                  }`}
                >
                  {error || successMessage}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {activeTab === "home" ? (
              <motion.section
                key="home"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="overflow-hidden rounded-b-[30px] border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] shadow-[0_16px_50px_rgba(0,0,0,0.45)] backdrop-blur-3xl">
                  <div className="relative h-[300px] overflow-hidden">
                    <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(59,130,246,0.32),rgba(168,85,247,0.22),rgba(16,185,129,0.18))]" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(255,255,255,0.18),transparent_20%),radial-gradient(circle_at_20%_25%,rgba(99,102,241,0.20),transparent_24%),radial-gradient(circle_at_80%_30%,rgba(168,85,247,0.18),transparent_22%),radial-gradient(circle_at_50%_80%,rgba(16,185,129,0.14),transparent_30%)]" />
                    <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#05140c] via-[#05140c]/55 to-transparent" />

                    <div className="absolute left-5 right-5 top-5 flex items-start justify-between">
                      <div className="rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs font-semibold text-emerald-100 backdrop-blur-xl">
                        {modeLabel}
                      </div>

                      <motion.div
                        animate={{
                          backgroundColor: smartExecutionOn
                            ? "rgba(34,197,94,0.18)"
                            : "rgba(239,68,68,0.18)",
                          borderColor: smartExecutionOn
                            ? "rgba(34,197,94,0.30)"
                            : "rgba(239,68,68,0.30)",
                        }}
                        className="rounded-full border px-3 py-1 text-xs font-semibold text-white backdrop-blur-xl"
                      >
                        Smart Execution {smartExecutionOn ? "On" : "Off"}
                      </motion.div>
                    </div>

                    <div className="absolute inset-x-0 bottom-7 flex flex-col items-center justify-center text-center">
                      <h1 className="text-4xl font-extrabold tracking-tight">
                        {robot.name}
                      </h1>
                      <p className="mt-1 text-sm text-white/80">{robot.subtitle}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <ActionButton
                    icon={
                      smartExecutionOn ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5" />
                      )
                    }
                    label={smartExecutionOn ? "Stop" : "Start"}
                    active={smartExecutionOn}
                    danger={!smartExecutionOn}
                    onClick={handleToggleExecution}
                  />
                  <ActionButton
                    icon={<ArrowRight className="h-5 w-5" />}
                    label="Symbols"
                    onClick={() => setShowSymbols(true)}
                  />
                  <ActionButton
                    icon={<Trash2 className="h-5 w-5" />}
                    label="Delete"
                    onClick={() => setShowDelete(true)}
                  />
                </div>

                <div className="rounded-[28px] border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-3xl">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-emerald-50">EA List</h2>
                  </div>

                  <div className="mb-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                    <div className="h-10 w-10 rounded-xl bg-white/10" />
                    <div>
                      <div className="font-semibold text-white">{robot.name}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setLicenseInput("");
                      setShowAddLicense(true);
                    }}
                    className="w-full rounded-[26px] border border-emerald-300/20 bg-emerald-400/20 p-4 text-left shadow-xl backdrop-blur-2xl transition hover:bg-emerald-400/25"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-emerald-600 shadow-lg">
                        <Plus className="h-7 w-7" />
                      </div>

                      <div>
                        <h3 className="text-xl font-bold">Add a new EA</h3>
                        <p className="text-sm text-white/80">
                          Add another valid license key
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="metatrader"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="rounded-[28px] border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] p-4 shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-3xl">
                  <div className="mb-4 grid grid-cols-2 gap-3">
                    <button className="rounded-2xl border border-emerald-300/20 bg-emerald-400/15 px-4 py-3 font-semibold text-emerald-100">
                      MT5 ACCOUNT
                    </button>
                    <button className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 font-semibold text-white/75">
                      MT4 ACCOUNT
                    </button>
                  </div>

                  <div className="rounded-[24px] border border-white/10 bg-white/10 p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-2xl font-extrabold text-emerald-100">
                        MT5 LOGIN DETAILS
                      </h2>

                      <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/15 px-3 py-1.5 text-xs text-white/80">
                        <motion.span
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{
                            duration: 1.4,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className={`h-2.5 w-2.5 rounded-full ${
                            robot.isConnected ? "bg-emerald-400" : "bg-red-400"
                          }`}
                        />
                        {robot.isConnected ? "Connected" : "Not connected"}
                      </div>
                    </div>

                    <FormField
                      label="Login"
                      value={mtLoginInput}
                      onChange={setMtLoginInput}
                      placeholder="Enter MT5 login"
                    />
                    <FormField
                      label="Password"
                      value={mtPasswordInput}
                      onChange={setMtPasswordInput}
                      placeholder="Enter MT5 password"
                    />
                    <FormField
                      label="Server"
                      value={mtServerInput}
                      onChange={setMtServerInput}
                      placeholder="Enter MT5 server"
                    />

                    <button
                      onClick={handleSaveMt5Details}
                      disabled={savingMt5}
                      className="mt-2 w-full rounded-2xl bg-[linear-gradient(135deg,#34d399,#67e8f9)] px-4 py-4 text-lg font-bold text-slate-950 shadow-lg transition hover:scale-[1.01] disabled:opacity-60"
                    >
                      {savingMt5 ? "Saving..." : "Save MT5 details"}
                    </button>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {smartExecutionOn && (
        <button
          onClick={handleFloatingIconClick}
          onMouseDown={handleDragStart}
          onMouseUp={handleDragEnd}
          onTouchStart={handleTouchStart}
          style={{
            left: (floatingPos.x ?? window.innerWidth - 70) + "px",
            top: (floatingPos.y ?? window.innerHeight - 160) + "px",
            background: "transparent",
            filter: "drop-shadow(0 0 8px rgba(0,255,180,0.6))",
          }}
          className="fixed z-40 flex items-center justify-center rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.12),rgba(255,255,255,0.04))] p-2 shadow-[0_0_18px_rgba(16,185,129,0.25)] backdrop-blur-2xl transition-all duration-300 active:scale-90"
        >
          <Image
            src="/nolimitz-logo.png"
            alt="NolimitzBots"
            width={22}
            height={22}
            className="object-contain rounded-xl pointer-events-none drop-shadow-[0_0_10px_rgba(16,185,129,0.45)]"
          />
        </button>
      )}

      <AnimatePresence>
        {historyOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            className="fixed bottom-24 left-4 right-4 z-50 mx-auto max-w-sm rounded-[30px] border border-white/15 bg-[linear-gradient(135deg,rgba(255,255,255,0.16),rgba(255,255,255,0.06))] p-3 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-3xl"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-white">
                  {robot.name || "Expert Advisor"}
                </h3>
                <p className="mt-1 text-xs font-medium uppercase tracking-[0.18em] text-emerald-200/80">
                  Powered by NolimitzBots
                </p>
              </div>

              <button
                onClick={() => {
                  setHistoryOpen(false);
                  setShowHistoryDropdown(false);
                }}
                className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white shadow-lg backdrop-blur-xl transition hover:bg-white/15"
              >
                Close
              </button>
            </div>

            <div className="mb-4 h-px w-full bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent" />

            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/15 px-3 py-3 backdrop-blur-xl">
              <span
                className={`h-3 w-3 rounded-full shadow-lg ${
                  serverOnline
                    ? "bg-emerald-400 shadow-emerald-400/60"
                    : "bg-red-400 shadow-red-400/60"
                }`}
              />
              <span
                className={`text-sm font-semibold ${
                  serverOnline ? "text-emerald-200" : "text-red-200"
                }`}
              >
                {serverOnline ? "Server Online" : "Server Offline"}
              </span>

              {historyRefreshing && (
                <span className="ml-auto text-[11px] font-medium uppercase tracking-wide text-white/50">
                  Refreshing...
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
  <button
   onClick={async () => {
  if (!licenseKey) return;

  try {
    await toggleClientExecution({
      license_key: licenseKey,
      execute_trades: false,
    });

    setSmartExecutionOn(false);
    setHistoryOpen(false);
    setShowHistoryDropdown(false);
    setSuccessMessage("Smart Execution turned off");
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Failed to stop smart execution"
    );
  }
}}
    className="rounded-2xl border border-red-400/25 bg-[linear-gradient(135deg,rgba(239,68,68,0.30),rgba(239,68,68,0.14))] px-4 py-3 text-sm font-extrabold text-red-100 shadow-lg backdrop-blur-xl transition hover:scale-[1.01]"
  >
    Stop
  </button>

  <button
    onClick={() => setShowHistoryDropdown((prev) => !prev)}
    className="rounded-2xl border border-white/15 bg-[linear-gradient(135deg,rgba(255,255,255,0.16),rgba(255,255,255,0.08))] px-4 py-3 text-sm font-extrabold text-white shadow-lg backdrop-blur-xl transition hover:scale-[1.01]"
  >
    {showHistoryDropdown ? "Less" : "More"}
  </button>
</div>

<AnimatePresence>
  {showHistoryDropdown && (
    <motion.div
      initial={{ opacity: 0, height: 0, marginTop: 0 }}
      animate={{ opacity: 1, height: "auto", marginTop: 14 }}
      exit={{ opacity: 0, height: 0, marginTop: 0 }}
      transition={{ duration: 0.25 }}
      className="overflow-hidden"
    >
      <div className="rounded-[24px] border border-red-300/20 bg-[linear-gradient(135deg,rgba(120,20,30,0.34),rgba(255,80,80,0.08))] p-3 shadow-[0_10px_30px_rgba(120,20,30,0.25)] backdrop-blur-3xl">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-bold text-red-100">Trade History</h4>
          {historyRefreshing && (
            <span className="text-[11px] uppercase tracking-wide text-red-100/60">
              Refreshing...
            </span>
          )}
        </div>

        <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
          {tradeHistory.length === 0 ? (
            <div className="rounded-2xl border border-red-200/10 bg-black/15 px-3 py-4 text-sm text-red-50/75">
              No trade history yet
            </div>
          ) : (
            tradeHistory.map((item, index) => (
              <div
                key={item.id ?? index}
                className="rounded-2xl border border-red-200/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-white">
                    {item.symbol} {item.action?.toUpperCase()}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      item.success
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-red-500/20 text-red-200"
                    }`}
                  >
                    {item.success ? "Success" : "Failed"}
                  </span>
                </div>

                <p className="mt-2 text-xs text-white/70">
                  {item.message || "No message"}
                </p>

                <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-white/55">
                  {item.order_id && (
                    <span className="rounded-full border border-white/10 px-2 py-1">
                      Order: {item.order_id}
                    </span>
                  )}

                  <span className="rounded-full border border-white/10 px-2 py-1">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString()
                      : "No time"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  )}
</AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
      
      <AnimatePresence>
  {tradePopup && (
    <motion.div
      initial={{ opacity: 0, y: -40, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -40, scale: 0.9 }}
      className="fixed left-1/2 top-20 z-[80] w-[92%] max-w-sm -translate-x-1/2 overflow-hidden rounded-[28px] border border-white/10 bg-[linear-gradient(135deg,rgba(12,18,30,0.96),rgba(36,18,28,0.94))] shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
    >
      <div className="p-4"></div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-extrabold text-white">
            {tradePopup.symbol} {tradePopup.action?.toUpperCase()}
          </p>
          <p
            className={`mt-1 text-sm font-medium ${
              tradePopup.success ? "text-emerald-300" : "text-red-200"
            }`}
          >
            {tradePopup.success ? "Trade Executed ✅" : "Execution Failed ❌"}
          </p>
          <p className="mt-1 text-xs text-white/70">
            {tradePopup.message || "New trade update"}
          </p>
        </div>

        <button
          onClick={() => setTradePopup(null)}
          className="rounded-full border border-white/10 bg-white/10 px-2 py-1 text-xs font-bold text-white/80"
        >
          ✕
        </button>
      </div>
    </motion.div>
  )}
</AnimatePresence>

     <AnimatePresence>
  {tradePopup && (
    <motion.div
      initial={{ opacity: 0, y: -40, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -40, scale: 0.9 }}
      className="fixed left-1/2 top-20 z-[80] w-[92%] max-w-sm -translate-x-1/2 overflow-hidden rounded-[28px] border border-white/10 bg-[linear-gradient(135deg,rgba(12,18,30,0.96),rgba(36,18,28,0.94))] shadow-[0_20px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
    >
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-fuchsia-400" />

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-base font-extrabold text-white">
              {tradePopup.symbol} {tradePopup.action?.toUpperCase()}
            </p>
            <p
              className={`mt-1 text-sm font-medium ${
                tradePopup.success ? "text-emerald-300" : "text-red-200"
              }`}
            >
              {tradePopup.success ? "Trade Executed ✅" : "Execution Failed ❌"}
            </p>
            <p className="mt-1 text-xs text-white/70">
              {tradePopup.message || "New trade update"}
            </p>
          </div>

          <button
            onClick={() => setTradePopup(null)}
            className="rounded-full border border-white/10 bg-white/10 px-2 py-1 text-xs font-bold text-white/80"
          >
            ✕
          </button>
        </div>
      </div>
    </motion.div>
  )}
</AnimatePresence>

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <AnimatePresence>
        {showInfo && (
          <Modal onClose={() => setShowInfo(false)} title="Robot Information">
            <div className="space-y-2 text-sm text-slate-800">
              <p>Status: {robot.status}</p>
              <p>Robot Name: {robot.name}</p>
              <p>Licence Key: {robot.licenseKey}</p>
              <p>Active Until: {robot.activeUntil}</p>
              <p>Owner&apos;s Name: {robot.ownerName}</p>
              <p>Owner&apos;s Contacts: {robot.ownerContact}</p>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDelete && (
          <Modal onClose={() => setShowDelete(false)} title="Warning !!">
            <div className="space-y-4 text-slate-800">
              <p>
                Are you sure you want to delete {robot.name}? Note that you will
                no longer be able to use the licence key ~ {robot.licenseKey}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDelete(false)}
                  className="rounded-xl px-4 py-2 font-semibold text-emerald-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteRobot}
                  className="rounded-xl px-4 py-2 font-semibold text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSymbols && (
          <Modal onClose={() => setShowSymbols(false)} title={robot.name}>
            <div className="space-y-4 text-slate-800">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSymbolsTab("allowed")}
                  className={`rounded-xl px-3 py-2 font-semibold ${
                    symbolsTab === "allowed"
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  Allowed Symbols
                </button>
                <button
                  onClick={() => setSymbolsTab("all")}
                  className={`rounded-xl px-3 py-2 font-semibold ${
                    symbolsTab === "all"
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  All Symbols
                </button>
              </div>

              {symbolsTab === "allowed" ? (
                <div className="space-y-3">
                  {robot.allowedSymbols.length === 0 ? (
                    <div className="rounded-2xl bg-slate-100 p-4 text-center text-sm text-slate-700">
                      No symbols configured yet. Go to All Symbols and add one.
                    </div>
                  ) : (
                    robot.allowedSymbols.map((symbol) => {
                      const config = configuredSymbols[symbol];
                      return (
                        <div
                          key={symbol}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-lg font-bold text-slate-800">
                              {symbol}
                            </span>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSelectSymbol(symbol)}
                                className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleRemoveConfiguredSymbol(symbol)}
                                className="rounded-lg bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600"
                              >
                                Remove
                              </button>
                            </div>
                          </div>

                          {config && (
                            <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-slate-700">
                              <div>Direction: {config.direction}</div>
                              <div>Lot Size: {config.lotSize}</div>
                              <div>Platform: {config.platform.toUpperCase()}</div>
                              <div>Trades: {config.maxTrades}</div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-slate-100 p-4 text-center text-sm text-slate-700">
                    These are symbols added by admin. Tap one to configure it.
                  </div>

                  {robot.allSymbols.map((symbol) => (
                    <button
                      key={symbol}
                      onClick={() => handleSelectSymbol(symbol)}
                      className="flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm transition hover:bg-slate-50"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500 text-white">
                        <ArrowRight className="h-6 w-6" />
                      </div>
                      <span className="text-lg font-semibold text-slate-800">
                        {symbol}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSymbolConfig && selectedSymbol && (
          <Modal
            onClose={() => setShowSymbolConfig(false)}
            title={`Configure ${selectedSymbol}`}
          >
            <div className="space-y-4 text-slate-800">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Buy / Sell
                </label>
                <select
                  value={symbolDraft.direction}
                  onChange={(e) =>
                    setSymbolDraft((prev) => ({
                      ...prev,
                      direction: e.target.value as TradeDirection,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-slate-800 outline-none"
                >
                  <option value="buy">Buy Only</option>
                  <option value="sell">Sell Only</option>
                  <option value="both">Both</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Lot Size
                </label>
                <input
                  value={symbolDraft.lotSize}
                  onChange={(e) =>
                    setSymbolDraft((prev) => ({
                      ...prev,
                      lotSize: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-slate-800 outline-none"
                  placeholder="0.01"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  MT4 / MT5
                </label>
                <select
                  value={symbolDraft.platform}
                  onChange={(e) =>
                    setSymbolDraft((prev) => ({
                      ...prev,
                      platform: e.target.value as TradePlatform,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-slate-800 outline-none"
                >
                  <option value="mt5">MT5</option>
                  <option value="mt4">MT4</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Number of Trades
                </label>
                <input
                  value={symbolDraft.maxTrades}
                  onChange={(e) =>
                    setSymbolDraft((prev) => ({
                      ...prev,
                      maxTrades: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-slate-800 outline-none"
                  placeholder="1"
                />
              </div>

              <button
                onClick={handleSaveSymbolConfig}
                className="w-full rounded-xl bg-emerald-500 px-4 py-3 font-bold text-white transition hover:bg-emerald-600"
              >
                Save Symbol Configuration
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAddLicense && (
          <Modal onClose={() => setShowAddLicense(false)} title="Add New License Key">
            <div className="space-y-4 text-slate-800">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">
                  License Key
                </span>
                <input
                  value={licenseInput}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  placeholder="Enter new license key"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-slate-800 outline-none"
                />
              </label>

              <button
                onClick={handleAddAnotherLicense}
                disabled={checkingLicense}
                className="w-full rounded-xl bg-emerald-500 px-4 py-3 font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60"
              >
                {checkingLicense ? "Checking..." : "Add License Key"}
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </main>
  );
}

function ActionButton({
  icon,
  label,
  onClick,
  active,
  danger,
}: {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`rounded-[24px] border p-4 text-center shadow-lg backdrop-blur-2xl transition hover:-translate-y-0.5 ${
        active
          ? "border-emerald-300/30 bg-emerald-500/20"
          : danger
          ? "border-red-300/20 bg-red-500/15"
          : "border-white/10 bg-white/10 hover:bg-white/15"
      }`}
    >
      <div className="mb-2 flex justify-center text-emerald-100">{icon}</div>
      <div className="text-sm font-bold">{label}</div>
    </motion.button>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="mb-4 block">
      <span className="mb-2 block text-sm text-white/75">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/10 bg-black/15 px-4 py-4 text-white outline-none placeholder:text-white/40"
      />
    </label>
  );
}

function BottomNav({
  activeTab,
  onChange,
}: {
  activeTab: "home" | "metatrader";
  onChange: (tab: "home" | "metatrader") => void;
}) {
  return (
    <div className="fixed bottom-0 left-0 right-0 border-t border-white/10 bg-black/40 px-6 py-4 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-md items-center justify-around">
        <button
          onClick={() => onChange("home")}
          className={`flex flex-col items-center gap-1 ${
            activeTab === "home" ? "text-emerald-300" : "text-white/60"
          }`}
        >
          <Home className="h-6 w-6" />
          <span className="text-sm font-semibold">Home</span>
        </button>

        <button
          onClick={() => onChange("metatrader")}
          className={`flex flex-col items-center gap-1 ${
            activeTab === "metatrader" ? "text-emerald-300" : "text-white/60"
          }`}
        >
          <ShieldCheck className="h-6 w-6" />
          <span className="text-sm font-semibold">Metatrader</span>
        </button>
      </div>
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 18 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-sm rounded-[28px] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-2xl font-bold text-slate-900">{title}</h3>
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        </div>
        {children}
        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 font-semibold text-emerald-700"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}