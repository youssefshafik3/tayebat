"use client";

/**
 * Shared UI Building Blocks (Tayebat Design System)
 * ---------------------------------------------------------------------------
 * Theme-aware (Warm Tayebat Light Mode + Screenshot Dark Mode + Pharmacy Teal),
 * RTL-compatible via CSS logical properties, with smooth micro-interactions,
 * skeleton shimmer loaders, animated counters, and destructive shake modals.
 */

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Star, X } from "lucide-react";
import { ASSETS } from "@/lib/assetMap";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";

export function Card({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border-color)",
        color: "var(--text-primary)",
        ...style,
      }}
      className={`tayebat-card rounded-2xl border transition-colors ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      style={{ borderColor: "var(--border-subtle)" }}
      className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-5"
    >
      <div>
        <h2 className="text-base font-bold" style={{ color: "var(--text-primary)" }}>
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1
          className="text-2xl sm:text-[26px] font-extrabold tracking-tight"
          style={{ color: "var(--text-primary)" }}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  style,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "pharmacy" | "danger" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}) {
  const variantStyles: Record<string, React.CSSProperties> = {
    primary: {
      backgroundColor: "var(--primary)",
      color: "#FFFFFF",
      borderColor: "transparent",
    },
    secondary: {
      backgroundColor: "var(--honey)",
      color: "#2B2118",
      borderColor: "transparent",
    },
    pharmacy: {
      backgroundColor: "var(--pharmacy)",
      color: "#FFFFFF",
      borderColor: "transparent",
    },
    danger: {
      backgroundColor: "var(--danger)",
      color: "#FFFFFF",
      borderColor: "transparent",
    },
    outline: {
      backgroundColor: "var(--bg-card)",
      color: "var(--text-primary)",
      borderColor: "var(--border-color)",
    },
    ghost: {
      backgroundColor: "transparent",
      color: "var(--text-muted)",
      borderColor: "transparent",
    },
  };

  const sizeCls = {
    sm: "px-3 py-1.5 text-xs rounded-xl",
    md: "px-4 py-2 text-sm rounded-xl",
    lg: "px-5 py-2.5 text-sm rounded-xl",
  }[size];

  return (
    <button
      {...props}
      disabled={disabled || loading}
      style={{ ...variantStyles[variant], ...style }}
      className={`btn-micro inline-flex items-center justify-center gap-2 border font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-105 ${sizeCls} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { tStatus } = useThemeLang();
  const s = status.toLowerCase();
  let style: React.CSSProperties = {
    backgroundColor: "var(--bg-soft)",
    color: "var(--text-muted)",
    borderColor: "var(--border-color)",
  };

  if (["active", "delivered", "unused", "open", "open now", "open 24h", "available", "healthy", "نشط", "تم التوصيل", "مفتوح دلوقتي", "مفتوح 24 ساعة", "متاح"].includes(s)) {
    style = {
      backgroundColor: "var(--primary-soft)",
      color: "var(--primary-text-on-soft)",
      borderColor: "var(--primary)",
    };
  } else if (["pharmacy", "صيدلية"].includes(s)) {
    style = {
      backgroundColor: "var(--pharmacy-soft)",
      color: "var(--pharmacy-text)",
      borderColor: "var(--pharmacy-border)",
    };
  } else if (["pending", "placed", "assigned", "in progress", "super admin", "zone admin", "restaurant", "قيد المراجعة", "تم الطلب", "اتعيّن مندوب", "جاري التجهيز", "مدير عام", "مدير منطقة", "مطعم"].includes(s)) {
    style = {
      backgroundColor: "var(--honey-soft)",
      color: "var(--honey-text)",
      borderColor: "var(--honey-border)",
    };
  } else if (["picked up", "اتسلّم للمندوب"].includes(s)) {
    style = {
      backgroundColor: "var(--pharmacy-soft)",
      color: "var(--pharmacy-text)",
      borderColor: "var(--pharmacy-border)",
    };
  } else if (["suspended", "blacklisted", "cancelled", "closed", "unavailable", "rejected", "موقوف", "محظور", "ملغي", "مقفول", "غير متاح", "مرفوض"].includes(s)) {
    style = {
      backgroundColor: "var(--danger-soft)",
      color: "var(--danger-text)",
      borderColor: "var(--danger-border)",
    };
  }

  return (
    <span
      style={style}
      className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors duration-300"
    >
      {tStatus(status)}
    </span>
  );
}

export function SkeletonCard({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border p-5 space-y-3"
          style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border-color)" }}
        >
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl skeleton-shimmer" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/3 rounded-md skeleton-shimmer" />
              <div className="h-3 w-1/2 rounded-md skeleton-shimmer" />
            </div>
          </div>
          <div className="h-3 w-full rounded-md skeleton-shimmer" />
          <div className="h-9 w-full rounded-xl skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}

export function LoadingState({
  label,
  variant = "bowl",
}: {
  label?: string;
  variant?: "bowl" | "scooter" | "medicine";
}) {
  const { L } = useThemeLang();
  const displayLabel = label ?? L("Loading data...", "بنحمّل البيانات...");
  const imgSrc =
    variant === "scooter"
      ? ASSETS.loading.scooter
      : variant === "medicine"
      ? ASSETS.loading.medicine
      : ASSETS.loading.bowl;

  return (
    <div className="space-y-6 py-8">
      <div className="flex flex-col items-center justify-center gap-3 text-center">
        <div className="relative">
          <img
            src={imgSrc}
            alt={L("Loading", "جاري التحميل")}
            className="h-16 w-16 rounded-2xl object-cover shadow-md animate-float-slow border"
            style={{ borderColor: "var(--border-color)" }}
          />
          <Loader2
            className="absolute -bottom-1.5 -end-1.5 h-5 w-5 animate-spin rounded-full p-0.5"
            style={{ backgroundColor: "var(--bg-card)", color: "var(--primary)" }}
          />
        </div>
        <p className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>
          {displayLabel}
        </p>
      </div>
      <SkeletonCard count={3} />
    </div>
  );
}

export function EmptyState({
  icon,
  image,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  image?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const artwork = image ?? ASSETS.loading.bowl;
  return (
    <div
      style={{
        backgroundColor: "var(--bg-soft)",
        borderColor: "var(--border-color)",
      }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-11 text-center"
    >
      <div className="relative mb-3">
        {/* Rising steam wisps above the Tayebat bowl */}
        <div className="pointer-events-none absolute -top-4 inset-x-0 flex justify-center gap-1.5">
          <span
            className="h-3 w-1 rounded-full animate-steam"
            style={{ backgroundColor: "var(--primary)", opacity: 0.45, animationDelay: "0s" }}
          />
          <span
            className="h-4 w-1 rounded-full animate-steam"
            style={{ backgroundColor: "var(--honey)", opacity: 0.55, animationDelay: "0.45s" }}
          />
          <span
            className="h-3 w-1 rounded-full animate-steam"
            style={{ backgroundColor: "var(--primary)", opacity: 0.45, animationDelay: "0.9s" }}
          />
        </div>
        {icon ? (
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl border shadow-xs"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-color)",
              color: "var(--primary)",
            }}
          >
            {icon}
          </div>
        ) : (
          <img
            src={artwork}
            alt={title}
            className="h-16 w-16 rounded-2xl object-cover shadow-sm border"
            style={{ borderColor: "var(--border-color)" }}
          />
        )}
      </div>
      <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  destructive = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  destructive?: boolean;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "var(--bg-raised)",
          borderColor: destructive ? "var(--danger-border)" : "var(--border-color)",
          color: "var(--text-primary)",
        }}
        className={`w-full max-w-lg rounded-2xl border shadow-2xl ${
          destructive ? "animate-modal-shake" : "animate-modal-in"
        }`}
      >
        <div
          style={{ borderColor: "var(--border-subtle)" }}
          className="flex items-center justify-between border-b px-5 py-4"
        >
          <h3 className="text-base font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 opacity-65 hover:opacity-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

/**
 * Confirmation Dialog for irreversible actions (Requirement 3.1f:
 * blacklisting, suspending, cancelling an order, deleting an address, etc.).
 */
export function ConfirmDialog({
  open,
  onCancel,
  onConfirm,
  title,
  consequence,
  confirmLabel,
  loading = false,
  children,
}: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  consequence: string;
  confirmLabel?: string;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  const { L } = useThemeLang();
  if (!open) return null;
  return (
    <Modal open={open} onClose={onCancel} title={title} destructive>
      <div className="space-y-4">
        <div
          className="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
          style={{
            backgroundColor: "var(--danger-soft)",
            borderColor: "var(--danger-border)",
            color: "var(--danger-text)",
          }}
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0"
            style={{ color: "var(--danger)" }}
          />
          <div>
            <p className="font-bold">
              {L("This action cannot be undone.", "الإجراء ده مش ممكن الرجوع فيه.")}
            </p>
            <p className="mt-1 opacity-90">{consequence}</p>
          </div>
        </div>
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            {L("Cancel", "إلغاء")}
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel ?? L("Confirm", "تأكيد")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function StarRating({
  value,
  onChange,
  readonly = false,
}: {
  value: number;
  onChange?: (val: number) => void;
  readonly?: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const display = hovered ?? value;
  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => setHovered(null)}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onMouseEnter={() => !readonly && setHovered(star)}
          onClick={() => onChange?.(star)}
          className={
            readonly
              ? "cursor-default"
              : "cursor-pointer transition-transform duration-150 hover:scale-125 active:scale-95"
          }
          aria-label={`${star} stars`}
        >
          <Star
            className="h-5 w-5 transition-colors"
            style={{
              fill: star <= display ? "var(--honey)" : "transparent",
              color: star <= display ? "var(--honey)" : "var(--text-muted)",
            }}
          />
        </button>
      ))}
    </div>
  );
}

/** Smoothly counts up or down whenever `value` changes (Admin KPIs, Wallet, Cart totals). */
export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 550,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    prevRef.current = value;
    if (start === end) {
      setDisplay(end);
      return;
    }
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (end - start) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(end);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return (
    <span>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}
