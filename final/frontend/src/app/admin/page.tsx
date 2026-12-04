"use client";

/**
 * Admin Home & Platform Dashboard (Requirements 3.2a & 3.3a)
 * ---------------------------------------------------------------------------
 * - Displays Admin's name, role, and zone (if Zone Admin).
 * - Calm banner when Order Reconciliation is healthy; pulsing terracotta/red
 *   alert (`animate-alert-pulse`) when mismatches exist so admins cannot miss it!
 * - Animated counting KPI cards (`AnimatedCounter`).
 */

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import {
  AnimatedCounter,
  Card,
  CardHeader,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import type {
  AdminProfile,
  OrderReconciliationIssue,
  PlatformHealthSnapshot,
} from "@/types/database";

function AdminDashboardContent() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [health, setHealth] = useState<PlatformHealthSnapshot | null>(null);
  const [issues, setIssues] = useState<OrderReconciliationIssue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<AdminProfile>("/api/admin/profile"),
      api.get<{ health: PlatformHealthSnapshot; reconciliation: OrderReconciliationIssue[] }>(
        "/api/admin/dashboard"
      ),
    ]).then(([profRes, dashRes]) => {
      if (profRes.ok && profRes.data) setProfile(profRes.data);
      if (dashRes.ok && dashRes.data) {
        setHealth(dashRes.data.health);
        setIssues(dashRes.data.reconciliation);
      }
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingState label="Loading platform dashboard..." />;

  const kpis = [
    {
      label: "Active Businesses",
      value: health?.active_businesses ?? 0,
      decimals: 0,
      suffix: "",
      icon: <Store className="h-4 w-4" style={{ color: "var(--primary)" }} />,
    },
    {
      label: "Available Riders",
      value: health?.available_riders ?? 0,
      decimals: 0,
      suffix: "",
      icon: <Bike className="h-4 w-4" style={{ color: "var(--pharmacy)" }} />,
    },
    {
      label: "Orders Today",
      value: health?.orders_today ?? 0,
      decimals: 0,
      suffix: "",
      icon: <ShoppingBag className="h-4 w-4" style={{ color: "var(--honey)" }} />,
    },
    {
      label: "Avg Speed Today",
      value: health?.avg_delivery_time_today ?? null,
      decimals: 1,
      suffix: " min",
      icon: <Clock className="h-4 w-4" style={{ color: "var(--primary)" }} />,
    },
    {
      label: "Low Ratings Today",
      value: health?.low_ratings_today ?? 0,
      decimals: 0,
      suffix: "",
      icon: <AlertTriangle className="h-4 w-4" style={{ color: "var(--danger)" }} />,
    },
  ];

  const shortcuts = [
    {
      href: "/admin/governance",
      icon: <ShieldCheck className="h-6 w-6" style={{ color: "var(--primary)" }} />,
      title: "Businesses & Admins",
      desc: "Approve/reject pending applications, suspend businesses, and manage admins.",
    },
    {
      href: "/admin/customers",
      icon: <Users className="h-6 w-6" style={{ color: "var(--honey)" }} />,
      title: "Vouchers & Blacklist",
      desc: "Issue promo vouchers to customers and manage customer blacklists.",
    },
    {
      href: "/admin/zones",
      icon: <MapPin className="h-6 w-6" style={{ color: "var(--pharmacy)" }} />,
      title: "Zones & Heat Map",
      desc: "Compare zone performance, delivery speeds, heat map intensity, and fees.",
    },
    {
      href: "/admin/insights",
      icon: <BarChart3 className="h-6 w-6" style={{ color: "var(--primary)" }} />,
      title: "Revenue, Riders & Market",
      desc: "Inspect daily revenue charts, top riders, and best-selling products.",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${profile?.admin_name ?? "Admin"}`}
        description="Monitor platform health today, verify order reconciliation, and press Ctrl+K anytime to jump between workspaces."
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={profile?.role ?? "Admin"} />
            {profile?.role === "Zone Admin" && profile.zone_name && (
              <span
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "var(--primary-soft)",
                  borderColor: "var(--primary)",
                  color: "var(--primary-text-on-soft)",
                }}
              >
                <MapPin className="h-3.5 w-3.5" />
                Zone: {profile.zone_name}
              </span>
            )}
          </div>
        }
      />

      {/* Order Total Reconciliation Banner (Req 3.3a) */}
      {issues.length > 0 ? (
        <Card
          className="animate-alert-pulse border-2"
          style={{
            backgroundColor: "var(--danger-soft)",
            borderColor: "var(--danger)",
          }}
        >
          <div className="p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" style={{ color: "var(--danger)" }} />
              <div className="flex-1">
                <h2 className="text-base font-extrabold" style={{ color: "var(--danger-text)" }}>
                  Order Reconciliation Warning ({issues.length} mismatched{" "}
                  {issues.length === 1 ? "order" : "orders"})
                </h2>
                <p className="mt-0.5 text-sm" style={{ color: "var(--danger-text)" }}>
                  The following orders have a mismatch between sub-order totals, order total, or payment amount:
                </p>
                <div
                  className="mt-3 overflow-x-auto rounded-xl border"
                  style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--danger-border)" }}
                >
                  <table className="w-full text-start text-sm">
                    <thead
                      className="text-xs font-bold"
                      style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger-text)" }}
                    >
                      <tr>
                        <th className="px-4 py-2.5 text-start">Order ID</th>
                        <th className="px-4 py-2.5 text-start">Expected Total</th>
                        <th className="px-4 py-2.5 text-start">Recorded Order Total</th>
                        <th className="px-4 py-2.5 text-start">Payment Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                      {issues.map((row) => (
                        <tr key={row.order_id}>
                          <td className="px-4 py-2.5 font-extrabold">#{row.order_id}</td>
                          <td className="px-4 py-2.5">{row.expected_total.toFixed(2)} EGP</td>
                          <td className="px-4 py-2.5">{row.order_total.toFixed(2)} EGP</td>
                          <td className="px-4 py-2.5">
                            {row.payment_amount !== null
                              ? `${row.payment_amount.toFixed(2)} EGP`
                              : "Missing"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <div
          className="flex items-center gap-3 rounded-2xl border px-5 py-3.5 text-sm"
          style={{
            backgroundColor: "var(--primary-soft)",
            borderColor: "var(--primary)",
            color: "var(--primary-text-on-soft)",
          }}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--primary)" }} />
          <span>
            <strong>Order Reconciliation Healthy:</strong> All recorded orders match their sub-order totals and payment amounts.
          </span>
        </div>
      )}

      {/* Animated Counting KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k, idx) => (
          <Card
            key={k.label}
            style={{ animationDelay: `${idx * 50}ms` }}
            className="animate-stagger p-5 transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between" style={{ color: "var(--text-muted)" }}>
              <span className="text-[11px] font-extrabold uppercase tracking-wider">{k.label}</span>
              {k.icon}
            </div>
            <p className="mt-2.5 text-2xl font-extrabold">
              {k.value !== null ? (
                <AnimatedCounter value={k.value} decimals={k.decimals} suffix={k.suffix} />
              ) : (
                "—"
              )}
            </p>
          </Card>
        ))}
      </div>

      {/* Quick Links */}
      <Card>
        <CardHeader
          title="Admin Workspace Shortcuts"
          subtitle={
            profile?.role === "Zone Admin"
              ? `Note: Super Admin-only features are hidden for your Zone Admin (${profile.zone_name}) account.`
              : "Full Super Admin governance and platform insights."
          }
        />
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((s, idx) => (
            <Link
              key={s.href}
              href={s.href}
              style={{
                animationDelay: `${idx * 50}ms`,
                backgroundColor: "var(--bg-soft)",
                borderColor: "var(--border-color)",
              }}
              className="animate-stagger biz-card rounded-2xl border p-4 block"
            >
              {s.icon}
              <h3 className="mt-3 text-sm font-extrabold">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {s.desc}
              </p>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function AdminHomePage() {
  return <RoleGuard allowedRole="Admin">{() => <AdminDashboardContent />}</RoleGuard>;
}
