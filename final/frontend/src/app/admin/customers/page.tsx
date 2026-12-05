"use client";

/**
 * Admin Customers: Vouchers & Blacklist (Requirements 3.2e & 3.2f)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import { Ban, Download, ShieldCheck, Ticket } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { exportRowsToCsv } from "@/lib/formatters";
import type {
  ActiveVoucher,
  BlacklistedCustomer,
  CustomerListItem,
  SessionUser,
} from "@/types/database";

function CustomersAdminContent({ currentUser }: { currentUser: SessionUser }) {
  const { notifyResult, showError } = useFeedback();
  const { L, tStatus, egp } = useThemeLang();

  const [vouchers, setVouchers] = useState<ActiveVoucher[]>([]);
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [blacklisted, setBlacklisted] = useState<BlacklistedCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [voucherCustomerId, setVoucherCustomerId] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [isPercentage, setIsPercentage] = useState(false);
  const [amount, setAmount] = useState("");
  const [expiryDate, setExpiryDate] = useState("2030-12-31");

  const [blCustomerId, setBlCustomerId] = useState("");
  const [blReason, setBlReason] = useState("");
  const [confirmBlacklistOpen, setConfirmBlacklistOpen] = useState(false);

  const loadData = useCallback(async () => {
    const [vRes, bRes] = await Promise.all([
      api.get<{ vouchers: ActiveVoucher[]; customers: CustomerListItem[] }>("/api/admin/vouchers"),
      api.get<{ blacklisted: BlacklistedCustomer[]; customers: CustomerListItem[] }>(
        "/api/admin/blacklist"
      ),
    ]);
    if (vRes.ok && vRes.data) {
      setVouchers(vRes.data.vouchers);
      setCustomers(vRes.data.customers);
      const activeCusts = vRes.data.customers.filter((c) => c.account_status === "Active");
      if (activeCusts.length > 0) {
        if (!voucherCustomerId) setVoucherCustomerId(String(activeCusts[0].customer_id));
        if (!blCustomerId) setBlCustomerId(String(activeCusts[0].customer_id));
      }
    }
    if (bRes.ok && bRes.data) {
      setBlacklisted(bRes.data.blacklisted);
    }
    setLoading(false);
  }, [blCustomerId, voucherCustomerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleIssueVoucher(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!voucherCustomerId || !promoCode.trim() || !numAmount || numAmount <= 0) {
      showError(
        L(
          "Select a customer, enter a promo code, and provide a positive discount amount.",
          "اختار عميل، واكتب كود الخصم، وقيمة خصم أكبر من صفر."
        ),
        -1
      );
      return;
    }
    if (isPercentage && (numAmount < 1 || numAmount > 100)) {
      showError(
        L(
          "Percentage voucher discount must be between 1% and 100%.",
          "نسبة الخصم لازم تكون بين 1% و 100%."
        ),
        -1
      );
      return;
    }
    setBusy(true);
    const res = await api.post("/api/admin/vouchers", {
      customer_id: Number(voucherCustomerId),
      promo_code: promoCode.trim(),
      is_percentage: isPercentage,
      amount: numAmount,
      expiry_date: expiryDate,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setPromoCode("");
      setAmount("");
      loadData();
    }
  }

  async function handleConfirmBlacklist() {
    if (!blCustomerId || !blReason.trim()) {
      showError(L("Select a customer and provide a reason.", "اختار عميل واكتب سبب الحظر."), -1);
      return;
    }
    setBusy(true);
    const res = await api.post("/api/admin/blacklist", {
      customer_id: Number(blCustomerId),
      reason: blReason.trim(),
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setConfirmBlacklistOpen(false);
      setBlReason("");
      loadData();
    }
  }

  async function handleLiftBlacklist(customerId: number) {
    setBusy(true);
    const res = await api.post("/api/admin/blacklist", {
      action: "lift",
      customer_id: customerId,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  if (loading) {
    return <LoadingState label={L("Loading customer governance...", "بنحمّل بيانات القسائم والحظر...")} />;
  }

  const activeCustomers = customers.filter((c) => c.account_status === "Active");
  const selectedBlCustomer = customers.find((c) => String(c.customer_id) === blCustomerId);

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("Customer Vouchers & Blacklist", "قسائم الخصم وحظر العملاء")}
        description={L(
          "Issue promotional vouchers to active customers and enforce account blacklists.",
          "اصدر قسائم خصم للعملاء النشطين وأدر قائمة الحسابات المحظورة."
        )}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title={L("Issue Voucher", "إصدار قسيمة خصم")}
            subtitle={L("Assign a new promo code to a customer.", "ابعت كود خصم جديد لأي عميل نشط.")}
          />
          <form onSubmit={handleIssueVoucher} className="space-y-4 p-5">
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Customer *", "العميل *")}
              </label>
              <select
                value={voucherCustomerId}
                onChange={(e) => setVoucherCustomerId(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              >
                {customers.map((c) => (
                  <option key={c.customer_id} value={c.customer_id}>
                    {c.customer_name} ({c.username}) — {tStatus(c.account_status)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Promo Code *", "كود الخصم *")}
              </label>
              <input
                type="text"
                required
                maxLength={30}
                placeholder={L("e.g. SUMMER10", "مثال: SUMMER10")}
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border px-3 py-2 text-sm uppercase font-mono"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Discount Type", "نوع الخصم")}
                </label>
                <select
                  value={isPercentage ? "percent" : "fixed"}
                  onChange={(e) => setIsPercentage(e.target.value === "percent")}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  <option value="fixed">{L("Fixed Amount (EGP)", "مبلغ ثابت (جنيه)")}</option>
                  <option value="percent">{L("Percentage (%)", "نسبة مئوية (%)")}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L(
                    `Amount (${isPercentage ? "1–100%" : "EGP"}) *`,
                    `القيمة (${isPercentage ? "1–100%" : egp}) *`
                  )}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Expiry Date *", "تاريخ الانتهاء *")}
              </label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>

            <Button type="submit" loading={busy} className="w-full">
              <Ticket className="h-4 w-4" /> {L("Issue Voucher", "إصدار القسيمة")}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={L(`Active Vouchers (${vouchers.length})`, `القسائم النشطة (${vouchers.length})`)}
            subtitle={L("Unused vouchers that have not yet expired.", "قسائم متاحة ولسه ما انتهتش صلاحيتها.")}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  exportRowsToCsv(
                    "tayebat-active-vouchers.csv",
                    ["Promo Code", "Customer", "Type", "Amount", "Expiry"],
                    vouchers.map((v) => [
                      v.promo_code,
                      v.customer_name || `Customer #${v.customer_id}`,
                      v.is_percentage ? "Percent" : "Fixed EGP",
                      v.amount,
                      v.expiry_date,
                    ])
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            }
          />
          <div className="overflow-x-auto p-5">
            {vouchers.length === 0 ? (
              <EmptyState title={L("No active vouchers", "مفيش قسائم نشطة حالياً")} />
            ) : (
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">{L("Code", "الكود")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Customer", "العميل")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Value", "القيمة")}</th>
                    <th className="pb-3 text-start">{L("Expires", "تنتهي في")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {vouchers.map((v) => (
                    <tr key={v.voucher_id}>
                      <td className="py-3 pe-4 font-mono font-extrabold" style={{ color: "var(--primary)" }}>
                        {v.promo_code}
                      </td>
                      <td className="py-3 pe-4 font-semibold">
                        {v.customer_name || L(`Customer #${v.customer_id}`, `عميل #${v.customer_id}`)}
                      </td>
                      <td className="py-3 pe-4 font-bold">
                        {v.is_percentage
                          ? L(`${v.amount}% off`, `خصم ${v.amount}%`)
                          : `${v.amount.toFixed(2)} ${egp}`}
                      </td>
                      <td className="py-3" style={{ color: "var(--text-muted)" }}>{v.expiry_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>

      {/* Blacklist Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title={L("Blacklist a Customer", "حظر عميل")}
            subtitle={L(
              "Restricts checkout, deletes unused vouchers, and refunds unpicked orders.",
              "بيمنع العميل من الطلب، وبيمسح قسايمه، وبيلغي ويرد فلوس الطلبات اللي لسه متستلمتش."
            )}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!blCustomerId || !blReason.trim()) {
                showError(L("Select an active customer and enter a reason.", "اختار عميل نشط واكتب سبب الحظر."), -1);
                return;
              }
              setConfirmBlacklistOpen(true);
            }}
            className="space-y-4 p-5"
          >
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Active Customer *", "العميل النشط *")}
              </label>
              <select
                value={blCustomerId}
                onChange={(e) => setBlCustomerId(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              >
                {activeCustomers.map((c) => (
                  <option key={c.customer_id} value={c.customer_id}>
                    {c.customer_name} ({c.active_zone || L("No zone", "بدون منطقة")})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Reason *", "سبب الحظر *")}
              </label>
              <textarea
                rows={3}
                required
                placeholder={L(
                  "Describe why this customer is being blacklisted...",
                  "اكتب سبب حظر العميل ده بوضوح..."
                )}
                value={blReason}
                onChange={(e) => setBlReason(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>

            <Button type="submit" variant="danger" className="w-full" disabled={activeCustomers.length === 0}>
              <Ban className="h-4 w-4" /> {L("Blacklist Customer", "حظر العميل")}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={L(`Blacklisted Customers (${blacklisted.length})`, `العملاء المحظورون (${blacklisted.length})`)}
            subtitle={L("You can only lift blacklists that you placed.", "تقدر ترفع الحظر اللي إنت بس عملته.")}
          />
          <div className="overflow-x-auto p-5">
            {blacklisted.length === 0 ? (
              <EmptyState title={L("No blacklisted customers", "مفيش عملاء محظورين حالياً")} />
            ) : (
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">{L("Customer", "العميل")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Reason", "السبب")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Blacklisted By", "بواسطة")}</th>
                    <th className="pb-3 text-end">{L("Action", "إجراء")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {blacklisted.map((b) => {
                    const isOwner = b.admin_id === currentUser.userId;
                    return (
                      <tr key={b.customer_id}>
                        <td className="py-3 pe-4 font-bold">
                          {b.customer_name}
                          <div className="mt-1">
                            <StatusBadge status="Blacklisted" />
                          </div>
                        </td>
                        <td className="py-3 pe-4" style={{ color: "var(--text-muted)" }}>{b.reason}</td>
                        <td className="py-3 pe-4" style={{ color: "var(--text-muted)" }}>{b.blacklisted_by}</td>
                        <td className="py-3 text-end">
                          {isOwner ? (
                            <Button
                              size="sm"
                              loading={busy}
                              onClick={() => handleLiftBlacklist(b.customer_id)}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> {L("Lift Blacklist", "رفع الحظر")}
                            </Button>
                          ) : (
                            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                              {L(`Only ${b.blacklisted_by} can lift`, `فقط ${b.blacklisted_by} يقدر يرفعه`)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmBlacklistOpen}
        onCancel={() => setConfirmBlacklistOpen(false)}
        onConfirm={handleConfirmBlacklist}
        title={L(`Blacklist "${selectedBlCustomer?.customer_name}"?`, `تأكيد حظر "${selectedBlCustomer?.customer_name}"؟`)}
        consequence={L(
          "Their account status will become Blacklisted, all unused vouchers will be permanently deleted, and any unpicked orders will be cancelled and refunded.",
          "حساب العميل هيتحول لمحظور، وكل قسايمه غير المستخدمة هتتمسح نهائياً، وأي طلبات لسه متستلمتش هتتلغي وتترد فلوسها."
        )}
        confirmLabel={L("Confirm Blacklist", "تأكيد الحظر")}
        loading={busy}
      />
    </div>
  );
}

export default function AdminCustomersPage() {
  return (
    <RoleGuard allowedRole="Admin">
      {(user) => <CustomersAdminContent currentUser={user} />}
    </RoleGuard>
  );
}
