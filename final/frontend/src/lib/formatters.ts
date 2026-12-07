/**
 * Display formatters & utilities
 * - Fixes "00:00 – 00:00" to "Open 24h" (BR-6: equal hours mean 24 hours).
 * - Fixes singular/plural ("1 delivery" vs "2 deliveries").
 * - CSV export helper for Admin / Partner / Rider data tables.
 */

export function formatOperatingHours(
  opening?: string | null,
  closing?: string | null,
  lang: "en" | "ar" = "en"
): string {
  if (!opening || !closing) return "—";
  const openShort = opening.slice(0, 5);
  const closeShort = closing.slice(0, 5);
  if (openShort === closeShort) {
    return lang === "ar" ? "مفتوح 24 ساعة" : "Open 24h";
  }
  return `${openShort} – ${closeShort}`;
}

export function pluralize(
  count: number,
  singular: string,
  plural?: string
): string {
  const p = plural ?? `${singular}s`;
  return `${count} ${count === 1 ? singular : p}`;
}

export function formatDeliveries(count: number, lang: "en" | "ar" = "en"): string {
  if (lang === "ar") {
    return count === 1 ? "توصيلة واحدة" : `${count} توصيلات`;
  }
  return pluralize(count, "delivery", "deliveries");
}

export function formatReviews(count: number, lang: "en" | "ar" = "en"): string {
  if (lang === "ar") {
    return count === 1 ? "تقييم واحد" : `${count} تقييمات`;
  }
  return pluralize(count, "review", "reviews");
}

export function getPasswordStrength(password: string): {
  score: number;
  label: "Weak" | "Fair" | "Good" | "Strong";
  labelAr: string;
  color: string;
} {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return { score: 1, label: "Weak", labelAr: "ضعيفة", color: "var(--danger)" };
  }
  if (score === 2) {
    return { score: 2, label: "Fair", labelAr: "متوسطة", color: "var(--honey)" };
  }
  if (score === 3) {
    return { score: 3, label: "Good", labelAr: "جيدة", color: "var(--primary)" };
  }
  return { score: 4, label: "Strong", labelAr: "قوية", color: "var(--primary)" };
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const escapeCell = (val: string | number | boolean | null | undefined): string => {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
