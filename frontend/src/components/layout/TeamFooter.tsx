"use client";

import React from "react";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";

const TEAM_MEMBERS: { shortName: string; fullName: string; id: string }[] = [
  { shortName: "Ziad Baraka", fullName: "Ziad Yasser Ibrahim Baraka", id: "65-33790" },
  { shortName: "Ahmed Elrefai", fullName: "Ahmed Waid Yousry Elrefai", id: "64-25319" },
  { shortName: "Omar El-sayed", fullName: "Omar Waleed El-sayed", id: "64-29234" },
  { shortName: "Martin Elabd", fullName: "Martin Joseph Adly Elabd", id: "64-27346" },
  { shortName: "Youssef Shafik", fullName: "Youssef Sameh Emil Shafik", id: "64-10650" },
];

export function TeamFooter() {
  const { L, t } = useThemeLang();

  return (
    <footer
      className="no-print mt-10 border-t transition-colors"
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: "var(--border-color)",
      }}
    >
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-3 sm:px-16">
        <div className="flex items-center gap-2 shrink-0">
          <img
            src={ASSETS.appLogo}
            alt={t("brandName")}
            className="h-5 w-5 rounded-md object-cover border"
            style={{ borderColor: "var(--border-color)" }}
          />
          <span className="text-xs font-extrabold" style={{ color: "var(--text-primary)" }}>
            {t("brandName")}
          </span>
          <span className="hidden sm:inline text-[11px]" style={{ color: "var(--text-muted)" }}>
            · {L("CSEN501 Team", "فريق CSEN501")}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {TEAM_MEMBERS.map((m) => (
            <span
              key={m.id}
              title={m.fullName}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px]"
              style={{
                backgroundColor: "var(--bg-soft)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <span className="font-semibold">{m.shortName}</span>
              <span
                dir="ltr"
                className="font-mono text-[10px] font-bold"
                style={{ color: "var(--primary-text-on-soft)" }}
              >
                {m.id}
              </span>
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}
