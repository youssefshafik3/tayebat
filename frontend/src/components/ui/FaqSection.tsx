"use client";

/**
 * Reusable Bilingual FAQ Accordion (`FaqSection`)
 * Rendered on the Start Page (Login & Sign-Up) and available in the header
 * Help/FAQ modal for signed-in users.
 */

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";

type FaqTopic = "All" | "Customer" | "Partner" | "Rider";

interface FaqItem {
  id: string;
  topic: Exclude<FaqTopic, "All">;
  qEn: string;
  qAr: string;
  aEn: string;
  aAr: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "rest-vs-pharm",
    topic: "Customer",
    qEn: "How do I browse Restaurants vs. Pharmacies?",
    qAr: "إزاي أختار بين المطاعم والصيدليات؟",
    aEn: "Right at the top of your Customer Explore page, choose either Restaurants or Pharmacies. The categories automatically switch to match your choice — food & cuisine categories for Restaurants, or medicines, vitamins & hygiene for Pharmacies.",
    aAr: "أول ما تدخل صفحة التصفح كعميل، هتلاقي اختيار واضح فوق بين المطاعم والصيدليات. أول ما تختار واحد منهم، الفئات بتتغير تلقائياً عشان تعرضلك فئات الأكل والمطابخ للمطاعم، أو المسكنات والفيتامينات والعناية للصيدليات.",
  },
  {
    id: "zones-fees",
    topic: "Customer",
    qEn: "Why can I only order from businesses in my active address zone?",
    qAr: "ليه لازم المتجر يكون في نفس منطقة عنوان التوصيل الحالي؟",
    aEn: "To guarantee fast delivery and accurate zone fees, Tayebat matches your cart to your active delivery address's zone. You can add multiple addresses (or detect your current location) and switch your active address anytime from the Account page.",
    aAr: "عشان نضمنلك توصيل سريع وحساب رسوم التوصيل بدقة، السلة بتتربط بمنطقة عنوانك الحالي. تقدر تضيف أكتر من عنوان (أو تستخدم موقعك الحالي) وتبدّل بينهم في أي وقت من صفحة حسابي.",
  },
  {
    id: "multi-store-cart",
    topic: "Customer",
    qEn: "Can I order from multiple restaurants or pharmacies in one checkout?",
    qAr: "ينفع أطلب من أكتر من مطعم أو صيدلية في طلب واحد؟",
    aEn: "Yes! As long as the businesses deliver to your active address's zone, you can combine their items in one cart (up to 10 units per product). At checkout, you'll see the exact breakdown per business, delivery fee, and voucher savings before confirming.",
    aAr: "أيوه طبعاً! طالما الأماكن كلها بتوصّل لمنطقة عنوانك الحالي، تقدر تجمع منتجاتهم في سلة واحدة (بحد أقصى 10 قطع لكل منتج). وقبل التأكيد بتشوف تفاصيل الحساب لكل متجر ورسوم التوصيل وقيمة خصم القسيمة.",
  },
  {
    id: "payments-vouchers-refunds",
    topic: "Customer",
    qEn: "What payment methods are supported, and how do refunds work?",
    qAr: "إيه طرق الدفع المتاحة، ولو لغيت طلب فلوسي بترجع إزاي؟",
    aEn: "You can pay with Cash, a saved 16-digit Card (only the last 4 digits are ever displayed), or your Tayebat Wallet. You can cancel an order anytime before a rider picks it up — Card and Wallet payments are refunded directly to your wallet balance, and any used voucher is restored.",
    aAr: "تقدر تدفع كاش عند الاستلام، أو ببطاقة بنكية محفوظة (بنعرض آخر 4 أرقام بس لأمانك)، أو من رصيد محفظة الطيبات. وتقدر تلغي أي طلب قبل ما المندوب يستلمه — ولو دافع بالبطاقة أو المحفظة، المبلغ بيرجع فوراً لمحفظتك، وقسيمة الخصم بترجعلك تاني.",
  },
  {
    id: "eta-tracking",
    topic: "Customer",
    qEn: "How is the Estimated Arrival Time (ETA) calculated?",
    qAr: "وقت الوصول المتوقع (ETA) بيتحسب إزاي؟",
    aEn: "Each active order combines the business's expected preparation time with real historical delivery times recorded in your zone, updating automatically as the rider picks up your order.",
    aAr: "بنحسب الوقت المتوقع من خلال دمج وقت التجهيز المتوقع للمتجر مع متوسط أوقات التوصيل الفعلية في منطقتك، والوقت بيتحدّث تلقائياً أول ما المندوب يستلم طلبك.",
  },
  {
    id: "partner-approval",
    topic: "Partner",
    qEn: "How do I register my restaurant or pharmacy as a Partner?",
    qAr: "إزاي أسجّل مطعمي أو صيدليتي كشريك على الطيبات؟",
    aEn: "Create a Partner account from the Start Page, sign in, and submit your business details (hours, zone, type, and contact phone). Your application starts as Pending until a Zone Admin or Super Admin approves it — once Active, you can manage products and set discounts up to 50%.",
    aAr: "اعمل حساب شريك من الصفحة الرئيسية، وسجّل دخول وقدّم بيانات متجرك (المواعيد، المنطقة، النوع، ورقم التليفون). الطلب بيكون «قيد المراجعة» لحد ما مدير المنطقة أو المدير العام يوافق عليه — وأول ما يبقى نشط، تقدر تضيف منتجاتك وتعمل خصومات لحد 50%.",
  },
  {
    id: "rider-earnings",
    topic: "Rider",
    qEn: "How do Riders receive deliveries and earn money?",
    qAr: "المندوبين بيستقبلوا الطلبات إزاي وبيكسبوا كام؟",
    aEn: "Register as a Rider for your delivery zone and toggle your status to Available. The system automatically assigns new orders in your zone to the least-busy available rider, and riders earn 80% of the delivery fees for every completed delivery.",
    aAr: "سجّل كمندوب في منطقتك وفعّل حالتك لـ «متاح». النظام بيوزّع الطلبات الجديدة تلقائياً على أقل مندوب متاح مشغول في المنطقة، والمندوب بياخد 80% من رسوم التوصيل عن كل توصيلة مكتملة.",
  },
];

export function FaqSection({ compact = false }: { compact?: boolean }) {
  const { L, isAr } = useThemeLang();
  const [topic, setTopic] = useState<FaqTopic>("All");
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  const visible = topic === "All" ? FAQ_ITEMS : FAQ_ITEMS.filter((i) => i.topic === topic);

  const topics: { key: FaqTopic; label: string }[] = [
    { key: "All", label: L("All Topics", "الكل") },
    { key: "Customer", label: L("Customers", "العملاء") },
    { key: "Partner", label: L("Partners", "الشركاء") },
    { key: "Rider", label: L("Riders", "المندوبون") },
  ];

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold mb-2"
              style={{
                backgroundColor: "var(--primary-soft)",
                borderColor: "var(--primary)",
                color: "var(--primary-text-on-soft)",
              }}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{L("Frequently Asked Questions", "الأسئلة الشائعة")}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold" style={{ color: "var(--text-primary)" }}>
              {L("Got questions about Tayebat?", "عندك أي استفسار عن الطيبات؟")}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
              {L(
                "Quick answers for Customers, Restaurant & Pharmacy Partners, and Riders.",
                "إجابات سريعة وواضحة للعملاء وأصحاب المطاعم والصيدليات والمندوبين."
              )}
            </p>
          </div>
        </div>
      )}

      {/* Topic Filter Chips */}
      <div className="flex flex-wrap gap-1.5">
        {topics.map((tp) => {
          const active = topic === tp.key;
          return (
            <button
              key={tp.key}
              type="button"
              onClick={() => setTopic(tp.key)}
              style={{
                backgroundColor: active ? "var(--primary)" : "var(--bg-soft)",
                borderColor: active ? "var(--primary)" : "var(--border-color)",
                color: active ? "#FFFFFF" : "var(--text-primary)",
              }}
              className="btn-micro rounded-full border px-3 py-1 text-xs font-bold cursor-pointer"
            >
              {tp.label}
            </button>
          );
        })}
      </div>

      {/* Accordion Items */}
      <div className="space-y-2.5">
        {visible.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border transition-colors"
              style={{
                backgroundColor: isOpen ? "var(--bg-soft)" : "var(--bg-card)",
                borderColor: isOpen ? "var(--primary)" : "var(--border-color)",
              }}
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start cursor-pointer"
              >
                <span className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                  {isAr ? item.qAr : item.qEn}
                </span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 transition-transform duration-200"
                  style={{
                    color: isOpen ? "var(--primary)" : "var(--text-muted)",
                    transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                />
              </button>
              {isOpen && (
                <div
                  className="border-t px-4 py-3 text-xs sm:text-sm leading-relaxed animate-page-enter"
                  style={{
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-muted)",
                  }}
                >
                  {isAr ? item.aAr : item.aEn}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
