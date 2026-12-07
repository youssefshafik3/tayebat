"use client";

/**
 * Admin Governance: Businesses & Admins (Requirements 3.2b, 3.2c, 3.2d)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUpDown,
  Check,
  Download,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  X,
} from "lucide-react";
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
  Modal,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { exportRowsToCsv, formatOperatingHours } from "@/lib/formatters";
import type {
  AdminListItem,
  AdminProfile,
  AdminRole,
  BusinessProfile,
  PendingBusinessApproval,
  SuspendedBusiness,
  Zone,
} from "@/types/database";

function GovernanceContent() {
  const { notifyResult, showError } = useFeedback();
  const { lang, L, tStatus } = useThemeLang();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [pending, setPending] = useState<PendingBusinessApproval[]>([]);
  const [allBusinesses, setAllBusinesses] = useState<BusinessProfile[]>([]);
  const [suspended, setSuspended] = useState<SuspendedBusiness[]>([]);
  const [admins, setAdmins] = useState<AdminListItem[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortCol, setSortCol] = useState<"business_name" | "zone_name" | "status">("business_name");
  const [sortAsc, setSortAsc] = useState(true);
  const [exitingPendingId, setExitingPendingId] = useState<number | null>(null);

  const [suspendTarget, setSuspendTarget] = useState<BusinessProfile | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [rejectTarget, setRejectTarget] = useState<PendingBusinessApproval | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newAdmin, setNewAdmin] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    username: "",
    password: "",
    email: "",
    phone: "",
    dob: "",
    role: "Zone Admin" as AdminRole,
    zone_id: "",
  });

  const [assignAdminId, setAssignAdminId] = useState("");
  const [assignZoneId, setAssignZoneId] = useState("");

  const loadData = useCallback(async () => {
    const [profRes, bizRes, admRes, zoneRes] = await Promise.all([
      api.get<AdminProfile>("/api/admin/profile"),
      api.get<{
        pending: PendingBusinessApproval[];
        all: BusinessProfile[];
        suspended: SuspendedBusiness[];
      }>("/api/admin/businesses"),
      api.get<AdminListItem[]>("/api/admin/admins"),
      api.get<Zone[]>("/api/zones"),
    ]);

    if (profRes.ok && profRes.data) setProfile(profRes.data);
    if (bizRes.ok && bizRes.data) {
      setPending(bizRes.data.pending);
      setAllBusinesses(bizRes.data.all);
      setSuspended(bizRes.data.suspended);
    }
    if (admRes.ok && admRes.data) {
      setAdmins(admRes.data);
      const firstZoneAdmin = admRes.data.find((a) => a.role === "Zone Admin");
      if (firstZoneAdmin && !assignAdminId) setAssignAdminId(String(firstZoneAdmin.admin_id));
    }
    if (zoneRes.ok && zoneRes.data) {
      setZones(zoneRes.data);
      if (zoneRes.data.length > 0 && !assignZoneId) {
        setAssignZoneId(String(zoneRes.data[0].zone_id));
        setNewAdmin((p) => ({ ...p, zone_id: String(zoneRes.data![0].zone_id) }));
      }
    }
    setLoading(false);
  }, [assignAdminId, assignZoneId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isSuperAdmin = profile?.role === "Super Admin";

  async function handleBusinessAction(
    action: "approve" | "reject" | "suspend" | "reinstate",
    businessId: number,
    reason?: string
  ) {
    if (action === "approve" || action === "reject") {
      setExitingPendingId(businessId);
    }
    setActionBusy(true);
    const res = await api.post("/api/admin/businesses", {
      action,
      business_id: businessId,
      reason,
    });
    setActionBusy(false);
    notifyResult(res);
    if (res.ok) {
      setSuspendTarget(null);
      setSuspendReason("");
      setRejectTarget(null);
      setTimeout(() => {
        setExitingPendingId(null);
        loadData();
      }, action === "approve" || action === "reject" ? 260 : 0);
    } else {
      setExitingPendingId(null);
    }
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (newAdmin.phone && !/^\d{11}$/.test(newAdmin.phone)) {
      showError(L("Phone number must be exactly 11 digits.", "رقم الموبايل لازم يكون 11 رقم بالظبط."), -1);
      return;
    }
    setActionBusy(true);
    const res = await api.post("/api/admin/admins", {
      ...newAdmin,
      zone_id: newAdmin.role === "Zone Admin" ? Number(newAdmin.zone_id) : null,
    });
    setActionBusy(false);
    notifyResult(res);
    if (res.ok) {
      setCreateOpen(false);
      setNewAdmin({
        first_name: "",
        middle_name: "",
        last_name: "",
        username: "",
        password: "",
        email: "",
        phone: "",
        dob: "",
        role: "Zone Admin",
        zone_id: zones[0] ? String(zones[0].zone_id) : "",
      });
      loadData();
    }
  }

  async function handleAssignZone(e: React.FormEvent) {
    e.preventDefault();
    if (!assignAdminId || !assignZoneId) {
      showError(L("Select both a Zone Admin and a Zone.", "اختار مدير منطقة ومنطقة توصيل الأول."), -1);
      return;
    }
    setActionBusy(true);
    const res = await api.post("/api/admin/admins", {
      action: "assign_zone",
      admin_id: Number(assignAdminId),
      zone_id: Number(assignZoneId),
    });
    setActionBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  function toggleSort(col: "business_name" | "zone_name" | "status") {
    if (sortCol === col) setSortAsc(!sortAsc);
    else {
      setSortCol(col);
      setSortAsc(true);
    }
  }

  if (loading) {
    return <LoadingState label={L("Loading governance controls...", "بنحمّل لوحة إدارة المتاجر والمديرين...")} />;
  }

  const statusCounts: Record<string, number> = {
    All: allBusinesses.length,
    Active: allBusinesses.filter((b) => b.status === "Active").length,
    Pending: allBusinesses.filter((b) => b.status === "Pending").length,
    Suspended: allBusinesses.filter((b) => b.status === "Suspended").length,
    Rejected: allBusinesses.filter((b) => b.status === "Rejected").length,
  };

  const filteredBusinesses = allBusinesses
    .filter((b) => {
      const matchStatus = statusFilter === "All" || b.status === statusFilter;
      const matchType = typeFilter === "All" || b.business_type === typeFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchQ =
        !q ||
        b.business_name.toLowerCase().includes(q) ||
        b.zone_name.toLowerCase().includes(q) ||
        b.partner_name.toLowerCase().includes(q);
      return matchStatus && matchType && matchQ;
    })
    .sort((a, b) => {
      const cmp = a[sortCol].localeCompare(b[sortCol]);
      return sortAsc ? cmp : -cmp;
    });

  const zoneAdmins = admins.filter((a) => a.role === "Zone Admin");

  return (
    <div className="space-y-6">
      <PageHeader
        title={L("Businesses & Admin Governance", "إدارة المتاجر والمديرين")}
        description={L(
          "Review pending partner applications, filter businesses by status chips, suspend/reinstate, and manage admins.",
          "راجع طلبات تسجيل المتاجر الجديدة، وفلتر المتاجر حسب حالتها ونوعها، وأدر حسابات المديرين."
        )}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportRowsToCsv(
                "tayebat-businesses.csv",
                ["ID", "Business", "Type", "Zone", "Partner", "Hours", "Status"],
                filteredBusinesses.map((b) => [
                  b.business_id,
                  b.business_name,
                  b.business_type,
                  b.zone_name,
                  b.partner_name,
                  formatOperatingHours(b.opening_hour, b.closing_hour, "en"),
                  b.status,
                ])
              )
            }
          >
            <Download className="h-3.5 w-3.5" /> {L("Export CSV", "تصدير CSV")}
          </Button>
        }
      />

      {/* 1. Pending Business Approvals */}
      <Card>
        <CardHeader
          title={L(
            `Pending Business Approvals (${pending.length})`,
            `متاجر مستنية الموافقة (${pending.length})`
          )}
          subtitle={L(
            "Approve or reject partner applications awaiting review.",
            "اقبل أو ارفض طلبات الشركاء الجديدة مباشرة من هنا."
          )}
        />
        <div className="p-5">
          {pending.length === 0 ? (
            <EmptyState
              title={L("No pending business applications", "مفيش طلبات متاجر معلقة دلوقتي")}
              description={L("All submitted businesses have been reviewed.", "كل المتاجر المقدمة اتراجعت خلاص.")}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">{L("Business", "المتجر")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Type", "النوع")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Zone", "المنطقة")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Partner", "الشريك")}</th>
                    <th className="pb-3 text-end">{L("Decision", "القرار")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {pending.map((b) => (
                    <tr
                      key={b.business_id}
                      className={exitingPendingId === b.business_id ? "animate-slide-out" : ""}
                    >
                      <td className="py-3 pe-4 font-bold">{b.business_name}</td>
                      <td className="py-3 pe-4">
                        <StatusBadge status={b.business_type} />
                      </td>
                      <td className="py-3 pe-4" style={{ color: "var(--text-muted)" }}>{b.zone_name}</td>
                      <td className="py-3 pe-4" style={{ color: "var(--text-muted)" }}>{b.partner_name}</td>
                      <td className="py-3 text-end">
                        <div className="inline-flex gap-2">
                          <Button
                            size="sm"
                            loading={actionBusy}
                            onClick={() => handleBusinessAction("approve", b.business_id)}
                          >
                            <Check className="h-3.5 w-3.5" /> {L("Approve", "موافقة")}
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            loading={actionBusy}
                            onClick={() => setRejectTarget(b)}
                          >
                            <X className="h-3.5 w-3.5" /> {L("Reject", "رفض")}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* 2. All Businesses */}
      <Card>
        <CardHeader
          title={L("All Business Profiles", "كل المتاجر المسجّلة")}
          subtitle={L(
            "Filter by status chips, business type, or search. Suspending an active business cancels & refunds unpicked orders.",
            "فلتر بالحالة أو النوع أو بالاسم. إيقاف متجر نشط بيلغي ويرد فلوس الطلبات اللي لسه متستلمتش."
          )}
        />
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Active", "Pending", "Suspended", "Rejected"] as const).map((st) => {
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    style={{
                      backgroundColor: active ? "var(--primary)" : "var(--bg-soft)",
                      borderColor: active ? "var(--primary)" : "var(--border-color)",
                      color: active ? "#FFFFFF" : "var(--text-primary)",
                    }}
                    className="btn-micro inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold cursor-pointer"
                  >
                    <span>{st === "All" ? L("All", "الكل") : tStatus(st)}</span>
                    <span
                      className="rounded-full px-1.5 py-0.2 text-[10px]"
                      style={{
                        backgroundColor: active ? "rgba(255,255,255,0.22)" : "var(--bg-card)",
                      }}
                    >
                      {statusCounts[st]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl border p-0.5" style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-color)" }}>
                {(["All", "Restaurant", "Pharmacy"] as const).map((tp) => {
                  const active = typeFilter === tp;
                  return (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setTypeFilter(tp)}
                      style={
                        active
                          ? {
                              backgroundColor: tp === "Pharmacy" ? "var(--pharmacy)" : "var(--primary)",
                              color: "#FFFFFF",
                            }
                          : { color: "var(--text-muted)" }
                      }
                      className="rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors"
                    >
                      {tp === "All" ? L("All", "الكل") : tStatus(tp)}
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={L("Filter table...", "ابحث في الجدول...")}
                  className="rounded-xl border ps-8 pe-3 py-1.5 text-xs w-44"
                />
              </div>
            </div>
          </div>

          {filteredBusinesses.length === 0 ? (
            <EmptyState title={L("No businesses match these filters", "مفيش متاجر مطابقة للفلاتر دي")} />
          ) : (
            <div className="overflow-x-auto max-h-[460px] overflow-y-auto rounded-xl border" style={{ borderColor: "var(--border-subtle)" }}>
              <table className="w-full text-start text-sm">
                <thead
                  className="sticky top-0 z-10 border-b text-xs font-bold"
                  style={{
                    backgroundColor: "var(--bg-soft)",
                    borderColor: "var(--border-color)",
                    color: "var(--text-muted)",
                  }}
                >
                  <tr>
                    <th className="px-4 py-3 text-start">
                      <button
                        type="button"
                        onClick={() => toggleSort("business_name")}
                        className="inline-flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        {L("Business", "المتجر")} <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-start">{L("Type", "النوع")}</th>
                    <th className="px-4 py-3 text-start">
                      <button
                        type="button"
                        onClick={() => toggleSort("zone_name")}
                        className="inline-flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        {L("Zone", "المنطقة")} <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-start">{L("Partner", "الشريك")}</th>
                    <th className="px-4 py-3 text-start">{L("Hours", "المواعيد")}</th>
                    <th className="px-4 py-3 text-start">
                      <button
                        type="button"
                        onClick={() => toggleSort("status")}
                        className="inline-flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        {L("Status", "الحالة")} <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-end">{L("Actions", "إجراءات")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {filteredBusinesses.map((b) => {
                    const suspInfo = suspended.find((s) => s.business_id === b.business_id);
                    return (
                      <tr key={b.business_id} className="transition-colors hover:bg-[var(--bg-soft)]/50">
                        <td className="px-4 py-3">
                          <div className="font-bold">{b.business_name}</div>
                          {suspInfo?.suspension_reason && (
                            <p className="text-xs font-medium" style={{ color: "var(--danger)" }}>
                              {L("Reason:", "السبب:")} {suspInfo.suspension_reason}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.business_type} />
                        </td>
                        <td className="px-4 py-3" style={{ color: "var(--text-muted)" }}>{b.zone_name}</td>
                        <td className="px-4 py-3" style={{ color: "var(--text-muted)" }}>{b.partner_name}</td>
                        <td className="px-4 py-3 text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                          {formatOperatingHours(b.opening_hour, b.closing_hour, lang)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3 text-end">
                          {b.status === "Active" && (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => {
                                setSuspendTarget(b);
                                setSuspendReason("");
                              }}
                            >
                              <PauseCircle className="h-3.5 w-3.5" /> {L("Suspend", "إيقاف")}
                            </Button>
                          )}
                          {b.status === "Suspended" && isSuperAdmin && (
                            <Button
                              size="sm"
                              loading={actionBusy}
                              onClick={() => handleBusinessAction("reinstate", b.business_id)}
                            >
                              <PlayCircle className="h-3.5 w-3.5" /> {L("Reinstate", "إعادة تفعيل")}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {/* 3. Admin Management (Super Admin ONLY) */}
      {isSuperAdmin && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title={L("Platform Admins (Super Admin Only)", "مديرو المنصة (للمدير العام فقط)")}
              subtitle={L("All Super Admins and Zone Admins.", "كل المديرين العامين ومديري المناطق.")}
              action={
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" /> {L("Create Admin", "إضافة مدير")}
                </Button>
              }
            />
            <div className="overflow-x-auto p-5">
              <table className="w-full text-start text-sm">
                <thead className="border-b text-xs font-bold" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                  <tr>
                    <th className="pb-3 pe-4 text-start">{L("Name", "الاسم")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Username", "اسم المستخدم")}</th>
                    <th className="pb-3 pe-4 text-start">{L("Role", "الدور")}</th>
                    <th className="pb-3 text-start">{L("Assigned Zone", "المنطقة المخصصة")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {admins.map((a) => (
                    <tr key={a.admin_id}>
                      <td className="py-3 pe-4 font-bold">{a.admin_name}</td>
                      <td className="py-3 pe-4" style={{ color: "var(--text-muted)" }}>{a.username}</td>
                      <td className="py-3 pe-4">
                        <StatusBadge status={a.role} />
                      </td>
                      <td className="py-3" style={{ color: "var(--text-muted)" }}>
                        {a.zone_name ?? L("All Zones", "كل المناطق")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader
              title={L("Assign / Move Zone Admin", "تعيين أو نقل مدير منطقة")}
              subtitle={L(
                "Reassign an existing Zone Admin to another delivery zone.",
                "انقل مدير منطقة حالي لمنطقة توصيل تانية."
              )}
            />
            <form onSubmit={handleAssignZone} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Zone Admin", "مدير المنطقة")}
                </label>
                <select
                  value={assignAdminId}
                  onChange={(e) => setAssignAdminId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  {zoneAdmins.map((a) => (
                    <option key={a.admin_id} value={a.admin_id}>
                      {a.admin_name} ({a.zone_name ?? L("Unassigned", "غير معيّن")})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Target Zone", "المنطقة الجديدة")}
                </label>
                <select
                  value={assignZoneId}
                  onChange={(e) => setAssignZoneId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  {zones.map((z) => (
                    <option key={z.zone_id} value={z.zone_id}>
                      {z.zone_name}
                    </option>
                  ))}
                </select>
              </div>

              <Button type="submit" loading={actionBusy} className="w-full">
                {L("Update Zone Assignment", "تحديث منطقة المدير")}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Confirm Reject */}
      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onCancel={() => setRejectTarget(null)}
        onConfirm={() => rejectTarget && handleBusinessAction("reject", rejectTarget.business_id)}
        title={L(`Reject "${rejectTarget?.business_name}"?`, `رفض طلب "${rejectTarget?.business_name}"؟`)}
        consequence={L(
          "The application status will be set to Rejected. The partner will need to submit a revised business registration.",
          "حالة الطلب هتتحول لمرفوض، وهيحتاج الشريك يعدّل بياناته ويقدم تاني."
        )}
        confirmLabel={L("Reject Business", "تأكيد الرفض")}
        loading={actionBusy}
      />

      {/* Confirm Suspend */}
      <ConfirmDialog
        open={Boolean(suspendTarget)}
        onCancel={() => setSuspendTarget(null)}
        onConfirm={() => {
          if (!suspendReason.trim()) {
            showError(L("Please enter a suspension reason.", "من فضلك اكتب سبب الإيقاف."), -1);
            return;
          }
          if (suspendTarget) {
            handleBusinessAction("suspend", suspendTarget.business_id, suspendReason);
          }
        }}
        title={L(`Suspend "${suspendTarget?.business_name}"?`, `إيقاف المتجر "${suspendTarget?.business_name}"؟`)}
        consequence={L(
          "All of this business's products will become unavailable, and any unpicked (Placed/Assigned) sub-orders will be cancelled and refunded to customers.",
          "كل منتجات المتجر ده هتتخفي، وأي طلبات لسه متستلمتش للمندوب هتتلغي وتترد فلوسها للعملاء."
        )}
        confirmLabel={L("Confirm Suspension", "تأكيد الإيقاف")}
        loading={actionBusy}
      >
        <div>
          <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
            {L("Suspension Reason *", "سبب الإيقاف *")}
          </label>
          <input
            type="text"
            required
            placeholder={L("e.g. Hygiene violation, repeated delays...", "مثال: مخالفة نظافة، تأخير متكرر...")}
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm"
          />
        </div>
      </ConfirmDialog>

      {/* Create Admin Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={L("Create New Admin", "إنشاء حساب مدير جديد")}>
        <form onSubmit={handleCreateAdmin} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("First Name *", "الاسم الأول *")}</label>
              <input
                type="text"
                required
                value={newAdmin.first_name}
                onChange={(e) => setNewAdmin({ ...newAdmin, first_name: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Middle Name", "الاسم الأوسط")}</label>
              <input
                type="text"
                value={newAdmin.middle_name}
                onChange={(e) => setNewAdmin({ ...newAdmin, middle_name: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Last Name *", "الاسم الأخير *")}</label>
              <input
                type="text"
                required
                value={newAdmin.last_name}
                onChange={(e) => setNewAdmin({ ...newAdmin, last_name: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Username *", "اسم المستخدم *")}</label>
              <input
                type="text"
                required
                value={newAdmin.username}
                onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Email *", "البريد الإلكتروني *")}</label>
              <input
                type="email"
                required
                value={newAdmin.email}
                onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Password *", "كلمة السر *")}</label>
              <input
                type="password"
                required
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Phone (11 digits)", "رقم الموبايل (11 رقم)")}</label>
              <input
                type="tel"
                maxLength={11}
                value={newAdmin.phone}
                onChange={(e) => setNewAdmin({ ...newAdmin, phone: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Admin Role *", "نوع الصلاحية *")}</label>
              <select
                value={newAdmin.role}
                onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value as AdminRole })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              >
                <option value="Zone Admin">{L("Zone Admin", "مدير منطقة")}</option>
                <option value="Super Admin">{L("Super Admin", "مدير عام")}</option>
              </select>
            </div>
            {newAdmin.role === "Zone Admin" && (
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>{L("Assigned Zone *", "المنطقة المخصصة *")}</label>
                <select
                  value={newAdmin.zone_id}
                  onChange={(e) => setNewAdmin({ ...newAdmin, zone_id: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  {zones.map((z) => (
                    <option key={z.zone_id} value={z.zone_id}>
                      {z.zone_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {L("Cancel", "إلغاء")}
            </Button>
            <Button type="submit" loading={actionBusy}>
              {L("Create Admin", "إنشاء المدير")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminGovernancePage() {
  return <RoleGuard allowedRole="Admin">{() => <GovernanceContent />}</RoleGuard>;
}
