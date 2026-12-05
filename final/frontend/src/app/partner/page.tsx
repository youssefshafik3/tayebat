"use client";

/**
 * Partner Home & Business Management (Requirement 3.4b)
 * Fully localized in English & polished Egyptian Arabic (RTL).
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Globe, Phone, Plus } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { AlertBanner, useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  CardHeader,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import { formatOperatingHours } from "@/lib/formatters";
import type { BusinessType, PartnerBusiness, Zone } from "@/types/database";

function PartnerHomeContent() {
  const { notifyResult, showError } = useFeedback();
  const { lang, L, tStatus, tCategory } = useThemeLang();

  const [business, setBusiness] = useState<PartnerBusiness | null>(null);
  const [phones, setPhones] = useState<string[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [regForm, setRegForm] = useState({
    name: "",
    description: "",
    link_website: "",
    zone_id: "",
    opening_hour: "09:00",
    closing_hour: "23:00",
    expected_delivery_time: "30",
    phone: "",
    business_type: "Restaurant" as BusinessType,
    cuisine_type: "",
    food_category: "",
    pharmacy_type: "",
  });

  const [updOpening, setUpdOpening] = useState("09:00");
  const [updClosing, setUpdClosing] = useState("23:00");
  const [updWebsite, setUpdWebsite] = useState("");
  const [updPhone, setUpdPhone] = useState("");

  const loadData = useCallback(async () => {
    const res = await api.get<{
      business: PartnerBusiness | null;
      phones: string[];
      zones: Zone[];
    }>("/api/partner/business");
    if (res.ok && res.data) {
      setBusiness(res.data.business);
      setPhones(res.data.phones);
      setZones(res.data.zones);
      if (res.data.business) {
        setUpdOpening(res.data.business.opening_hour.slice(0, 5));
        setUpdClosing(res.data.business.closing_hour.slice(0, 5));
        setUpdWebsite(res.data.business.link_website || "");
        setRegForm((prev) => ({
          ...prev,
          name: res.data!.business!.business_name,
          description: res.data!.business!.description || "",
          link_website: res.data!.business!.link_website || "",
          zone_id: String(res.data!.business!.zone_id),
          opening_hour: res.data!.business!.opening_hour.slice(0, 5),
          closing_hour: res.data!.business!.closing_hour.slice(0, 5),
          expected_delivery_time: String(res.data!.business!.expected_delivery_time),
          business_type: res.data!.business!.business_type,
          cuisine_type: res.data!.business!.cuisine_type || "",
          food_category: res.data!.business!.food_category || "",
          pharmacy_type: res.data!.business!.pharmacy_type || "",
        }));
      } else if (res.data.zones.length > 0) {
        setRegForm((prev) => ({
          ...prev,
          zone_id: prev.zone_id || String(res.data!.zones[0].zone_id),
        }));
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleRegisterBusiness(e: React.FormEvent) {
    e.preventDefault();
    if (!regForm.name.trim() || !regForm.zone_id || Number(regForm.expected_delivery_time) <= 0) {
      showError(
        L(
          "Provide a business name, zone, and expected delivery time greater than 0.",
          "اكتب اسم المتجر، والمنطقة، ووقت التوصيل المتوقع أكبر من صفر."
        ),
        -1
      );
      return;
    }
    if (regForm.phone.trim() && !/^\d{11}$/.test(regForm.phone.trim())) {
      showError(
        L("Business phone number must be exactly 11 digits.", "رقم تليفون المتجر لازم يكون 11 رقم بالظبط."),
        -1
      );
      return;
    }
    if (regForm.business_type === "Restaurant" && (!regForm.cuisine_type.trim() || !regForm.food_category.trim())) {
      showError(
        L("Restaurants must specify both cuisine type and food category.", "المطعم لازم يحدد نوع المطبخ وفئة الأكل."),
        -1
      );
      return;
    }
    if (regForm.business_type === "Pharmacy" && !regForm.pharmacy_type.trim()) {
      showError(L("Pharmacies must specify a pharmacy type.", "الصيدلية لازم تحدد نوع الصيدلية."), -1);
      return;
    }

    setBusy(true);
    const res = await api.post("/api/partner/business", {
      ...regForm,
      zone_id: Number(regForm.zone_id),
      expected_delivery_time: Number(regForm.expected_delivery_time),
      phone: regForm.phone.trim() || null,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  async function handleUpdateInfo(e: React.FormEvent) {
    e.preventDefault();
    if (updPhone.trim() && !/^\d{11}$/.test(updPhone.trim())) {
      showError(
        L("New phone number must be exactly 11 digits.", "رقم التليفون الجديد لازم يكون 11 رقم بالظبط."),
        -1
      );
      return;
    }
    setBusy(true);
    const res = await api.post("/api/partner/business", {
      action: "update",
      opening_hour: updOpening,
      closing_hour: updClosing,
      link_website: updWebsite.trim(),
      phone: updPhone.trim() || null,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) {
      setUpdPhone("");
      loadData();
    }
  }

  if (loading) {
    return <LoadingState label={L("Loading your business profile...", "بنحمّل بيانات متجرك...")} />;
  }

  const canRegister = !business || business.status === "Rejected";
  const isPharmacy = business?.business_type === "Pharmacy";

  return (
    <div className="space-y-8">
      <PageHeader
        title={business ? business.business_name : L("Partner Portal", "بوابة الشركاء")}
        description={L(
          "View your business approval status, manage operating hours, and update contact details.",
          "تابع حالة اعتماد متجرك، وحدّث مواعيد الشغل والموقع وأرقام التواصل."
        )}
        actions={
          business && (
            <div className="flex items-center gap-2">
              <StatusBadge status={business.business_type} />
              <StatusBadge status={business.status} />
              <Link href="/partner/products">
                <Button size="sm" variant="outline">
                  {L("Manage Products", "إدارة المنتجات")}
                </Button>
              </Link>
              <Link href="/partner/performance">
                <Button size="sm" variant={isPharmacy ? "pharmacy" : "primary"}>
                  {L("Sales & Feedback", "المبيعات والتقييمات")}
                </Button>
              </Link>
            </div>
          )
        }
      />

      {business?.status === "Pending" && (
        <AlertBanner
          variant="warning"
          title={L("Application Pending Admin Review", "طلب متجرك تحت المراجعة")}
          message={L(
            "Your business has been submitted and is waiting for a Zone Admin or Super Admin to approve it.",
            "تم إرسال بيانات متجرك ومستني موافقة مدير المنطقة أو المدير العام عشان يبدأ الشغل."
          )}
        />
      )}
      {business?.status === "Suspended" && (
        <AlertBanner
          variant="error"
          pulse
          title={L("Your Business is Currently Suspended", "متجرك موقوف مؤقتاً حالياً")}
          message={L(
            `Reason: ${business.suspension_reason || "Contact platform support."}. While suspended, products cannot be activated and new orders cannot be placed.`,
            `السبب: ${business.suspension_reason || "تواصل مع الدعم الفني"}. طول فترة الإيقاف مش هتقدر تفعل منتجات أو تستقبل طلبات جديدة.`
          )}
        />
      )}
      {business?.status === "Rejected" && (
        <AlertBanner
          variant="error"
          title={L("Previous Application Was Rejected", "طلب التسجيل السابق اترفض")}
          message={L(
            "Update your business details below and re-submit your registration for admin approval.",
            "راجع وعدّل بيانات متجرك تحت وقدّم الطلب تاني للمراجعة."
          )}
        />
      )}

      {business && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card
            className="lg:col-span-6 p-6 space-y-4"
            style={{ borderColor: isPharmacy ? "var(--pharmacy-border)" : "var(--border-color)" }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={isPharmacy ? ASSETS.businessType.Pharmacy : ASSETS.businessType.Restaurant}
                  alt={business.business_name}
                  className="h-12 w-12 rounded-2xl object-cover border"
                  style={{ borderColor: isPharmacy ? "var(--pharmacy)" : "var(--primary)" }}
                />
                <div>
                  <h2 className="text-base font-extrabold">{L("Business Profile", "ملف المتجر")}</h2>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {business.zone_name}
                  </p>
                </div>
              </div>
              <StatusBadge status={business.status} />
            </div>

            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {business.description || L("No description provided.", "مفيش وصف مضاف لسه.")}
            </p>

            <dl
              className="grid grid-cols-2 gap-4 rounded-2xl border p-4 text-sm"
              style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-subtle)" }}
            >
              <div>
                <dt className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{L("Type", "النوع")}</dt>
                <dd className="font-bold mt-0.5">{tStatus(business.business_type)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{L("Zone", "المنطقة")}</dt>
                <dd className="font-bold mt-0.5">{business.zone_name}</dd>
              </div>
              {business.business_type === "Restaurant" ? (
                <>
                  <div>
                    <dt className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{L("Cuisine", "المطبخ")}</dt>
                    <dd className="font-bold mt-0.5">{tCategory(business.cuisine_type || "")}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{L("Food Category", "فئة الأكل")}</dt>
                    <dd className="font-bold mt-0.5">{tCategory(business.food_category || "")}</dd>
                  </div>
                </>
              ) : (
                <div>
                  <dt className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{L("Pharmacy Type", "نوع الصيدلية")}</dt>
                  <dd className="font-bold mt-0.5">{tCategory(business.pharmacy_type || "")}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{L("Hours", "مواعيد العمل")}</dt>
                <dd className="font-bold mt-0.5 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" style={{ color: isPharmacy ? "var(--pharmacy)" : "var(--primary)" }} />
                  {formatOperatingHours(business.opening_hour, business.closing_hour, lang)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{L("Est. Delivery Time", "وقت التوصيل المتوقع")}</dt>
                <dd className="font-bold mt-0.5">
                  {business.expected_delivery_time} {L("min", "دقيقة")}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                {L("Registered Phone Numbers", "أرقام التواصل المسجّلة")}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {phones.length === 0 ? (
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {L("No phone numbers added yet.", "لسه مفيش أرقام تليفون مضافة.")}
                  </span>
                ) : (
                  phones.map((ph) => (
                    <span
                      key={ph}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold"
                      style={{ backgroundColor: "var(--bg-soft)", borderColor: "var(--border-color)" }}
                    >
                      <Phone className="h-3.5 w-3.5" style={{ color: isPharmacy ? "var(--pharmacy)" : "var(--primary)" }} />
                      {ph}
                    </span>
                  ))
                )}
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader
              title={L("Update Operating Info & Add Phone", "تحديث المواعيد وإضافة رقم تليفون")}
              subtitle={L(
                "Tip: Equal opening & closing hours (e.g. 00:00 – 00:00) display as Open 24h.",
                "ملحوظة: لو ساعة الفتح والقفل زي بعض (زي 00:00 – 00:00) بيظهر للعملاء «مفتوح 24 ساعة»."
              )}
            />
            <form onSubmit={handleUpdateInfo} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                    {L("Opening Hour", "ساعة الفتح")}
                  </label>
                  <input
                    type="time"
                    value={updOpening}
                    onChange={(e) => setUpdOpening(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                    {L("Closing Hour", "ساعة القفل")}
                  </label>
                  <input
                    type="time"
                    value={updClosing}
                    onChange={(e) => setUpdClosing(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Website Link", "رابط الموقع الإلكتروني")}
                </label>
                <div className="relative">
                  <Globe className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                  <input
                    type="text"
                    placeholder="www.yourbusiness.example"
                    value={updWebsite}
                    onChange={(e) => setUpdWebsite(e.target.value)}
                    className="w-full rounded-xl border ps-9 pe-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Add New Phone Number (optional, 11 digits)", "إضافة رقم تليفون جديد (اختياري - 11 رقم)")}
                </label>
                <input
                  type="tel"
                  maxLength={11}
                  placeholder="02200000099"
                  value={updPhone}
                  onChange={(e) => setUpdPhone(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>

              <Button type="submit" loading={busy} variant={isPharmacy ? "pharmacy" : "primary"} className="w-full">
                {L("Save Business Updates", "حفظ التعديلات")}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {canRegister && (
        <Card>
          <CardHeader
            title={
              business?.status === "Rejected"
                ? L("Re-Register Your Business", "إعادة تقديم طلب تسجيل متجرك")
                : L("Register Your Business", "سجّل متجرك الجديد")
            }
            subtitle={L(
              "Submit your business details to start selling on Tayebat.",
              "دخل بيانات مطعمك أو صيدليتك عشان تبدأ تبيع على منصة الطيبات."
            )}
          />
          <form onSubmit={handleRegisterBusiness} className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Business Name *", "اسم المتجر *")}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={regForm.name}
                  onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Zone *", "المنطقة *")}
                </label>
                <select
                  value={regForm.zone_id}
                  onChange={(e) => setRegForm({ ...regForm, zone_id: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  {zones.map((z) => (
                    <option key={z.zone_id} value={z.zone_id}>
                      {z.zone_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                {L("Description", "نبذة عن المتجر")}
              </label>
              <input
                type="text"
                maxLength={255}
                value={regForm.description}
                onChange={(e) => setRegForm({ ...regForm, description: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Opening Hour *", "ساعة الفتح *")}
                </label>
                <input
                  type="time"
                  required
                  value={regForm.opening_hour}
                  onChange={(e) => setRegForm({ ...regForm, opening_hour: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Closing Hour *", "ساعة القفل *")}
                </label>
                <input
                  type="time"
                  required
                  value={regForm.closing_hour}
                  onChange={(e) => setRegForm({ ...regForm, closing_hour: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Expected Delivery (min) *", "وقت التوصيل (بالدقائق) *")}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={regForm.expected_delivery_time}
                  onChange={(e) => setRegForm({ ...regForm, expected_delivery_time: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Phone (11 digits)", "التليفون (11 رقم)")}
                </label>
                <input
                  type="tel"
                  maxLength={11}
                  placeholder="02200000055"
                  value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                  {L("Business Type *", "نوع المتجر *")}
                </label>
                <select
                  value={regForm.business_type}
                  onChange={(e) => setRegForm({ ...regForm, business_type: e.target.value as BusinessType })}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  <option value="Restaurant">{L("Restaurant", "مطعم")}</option>
                  <option value="Pharmacy">{L("Pharmacy", "صيدلية")}</option>
                </select>
              </div>
              {regForm.business_type === "Restaurant" ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                      {L("Cuisine Type *", "نوع المطبخ *")}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={L("e.g. Egyptian, Italian", "مثال: Egyptian, Italian")}
                      value={regForm.cuisine_type}
                      onChange={(e) => setRegForm({ ...regForm, cuisine_type: e.target.value })}
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                      {L("Food Category *", "فئة الأكل *")}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={L("e.g. Fast Food, Desserts", "مثال: Fast Food, Desserts")}
                      value={regForm.food_category}
                      onChange={(e) => setRegForm({ ...regForm, food_category: e.target.value })}
                      className="w-full rounded-xl border px-3 py-2 text-sm"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                    {L("Pharmacy Type *", "نوع الصيدلية *")}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={L("e.g. Retail", "مثال: Retail")}
                    value={regForm.pharmacy_type}
                    onChange={(e) => setRegForm({ ...regForm, pharmacy_type: e.target.value })}
                    className="w-full rounded-xl border px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            <Button type="submit" loading={busy}>
              <Plus className="h-4 w-4" /> {L("Submit Business Registration", "تقديم طلب تسجيل المتجر")}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}

export default function PartnerHomePage() {
  return <RoleGuard allowedRole="Partner">{() => <PartnerHomeContent />}</RoleGuard>;
}
