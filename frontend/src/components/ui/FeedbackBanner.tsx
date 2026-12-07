"use client";

/**
 * Global Feedback Toast & Alert Context
 * ---------------------------------------------------------------------------
 * Requirement 3.1(a):
 * Shows clear success or error feedback whenever any action runs on the site,
 * mapped from Milestone 2 return codes (0, -1 through -9) with custom artwork.
 */

import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { getErrorAsset } from "@/lib/assetMap";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";

interface FeedbackMessage {
  id: number;
  type: "success" | "error";
  text: string;
  code?: number;
}

interface FeedbackContextValue {
  showSuccess: (text: string) => void;
  showError: (text: string, code?: number) => void;
  notifyResult: (res: { ok: boolean; message: string; code?: number }) => void;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const { tMsg, L } = useThemeLang();
  const [items, setItems] = useState<FeedbackMessage[]>([]);

  const push = useCallback((type: "success" | "error", text: string, code?: number) => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev.slice(-3), { id, type, text, code }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 6500);
  }, []);

  const showSuccess = useCallback((text: string) => push("success", text, 0), [push]);
  const showError = useCallback((text: string, code?: number) => push("error", text, code), [push]);
  const notifyResult = useCallback(
    (res: { ok: boolean; message: string; code?: number }) => {
      push(res.ok ? "success" : "error", res.message, res.code);
    },
    [push]
  );

  return (
    <FeedbackContext.Provider value={{ showSuccess, showError, notifyResult }}>
      {children}
      {/* Floating notification stack in top-end below navbar (RTL aware) */}
      <div
        aria-live="polite"
        className="no-print fixed top-20 end-5 z-50 flex max-w-md flex-col gap-2.5 pointer-events-none"
      >
        {items.map((item) => {
          const errArt = item.type === "error" ? getErrorAsset(item.code) : null;
          return (
            <div
              key={item.id}
              className="pointer-events-auto animate-modal-in flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-md"
              style={{
                backgroundColor: item.type === "success" ? "var(--primary-soft)" : "var(--danger-soft)",
                borderColor: item.type === "success" ? "var(--primary)" : "var(--danger-border)",
                color: item.type === "success" ? "var(--primary-text-on-soft)" : "var(--danger-text)",
              }}
            >
              {errArt ? (
                <img
                  src={errArt}
                  alt="Error illustration"
                  className="h-11 w-11 shrink-0 rounded-xl object-cover border"
                  style={{ borderColor: "var(--danger-border)" }}
                />
              ) : item.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--primary)" }} />
              ) : (
                <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "var(--danger)" }} />
              )}
              <p className="flex-1 text-sm font-medium leading-snug">
                {tMsg(item.text, item.code)}
              </p>
              <button
                type="button"
                onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                className="rounded-lg p-1 opacity-70 hover:opacity-100 cursor-pointer"
                aria-label={L("Dismiss message", "إغلاق الرسالة")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error("useFeedback must be used inside <FeedbackProvider>");
  }
  return ctx;
}

/** Inline alert banner for page-level warnings or form validation messages. */
export function AlertBanner({
  variant,
  title,
  message,
  code,
  pulse = false,
}: {
  variant: "success" | "error" | "warning" | "info";
  title?: string;
  message: string;
  code?: number;
  pulse?: boolean;
}) {
  const { tMsg } = useThemeLang();
  const styleMap = {
    success: {
      bg: "var(--primary-soft)",
      border: "var(--primary)",
      text: "var(--primary-text-on-soft)",
      icon: <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--primary)" }} />,
    },
    error: {
      bg: "var(--danger-soft)",
      border: "var(--danger-border)",
      text: "var(--danger-text)",
      icon: <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "var(--danger)" }} />,
    },
    warning: {
      bg: "var(--honey-soft)",
      border: "var(--honey-border)",
      text: "var(--honey-text)",
      icon: <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: "var(--honey)" }} />,
    },
    info: {
      bg: "var(--pharmacy-soft)",
      border: "var(--pharmacy-border)",
      text: "var(--pharmacy-text)",
      icon: <Info className="h-5 w-5 shrink-0" style={{ color: "var(--pharmacy)" }} />,
    },
  }[variant];

  const errArt = variant === "error" ? getErrorAsset(code) : null;

  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm transition-all ${
        pulse ? "animate-alert-pulse" : ""
      }`}
      style={{
        backgroundColor: styleMap.bg,
        borderColor: styleMap.border,
        color: styleMap.text,
      }}
    >
      {errArt ? (
        <img
          src={errArt}
          alt="Alert artwork"
          className="h-12 w-12 shrink-0 rounded-xl object-cover border"
          style={{ borderColor: styleMap.border }}
        />
      ) : (
        <div className="mt-0.5">{styleMap.icon}</div>
      )}
      <div className="flex-1">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <p className="leading-relaxed">{tMsg(message, code)}</p>
      </div>
    </div>
  );
}
