"use client";

/**
 * Role Guard Wrapper (`RoleGuard`)
 * ---------------------------------------------------------------------------
 * Requirement 3.1(c):
 * "Pages of a user type open only for a signed-in user of that type."
 */

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/apiClient";
import { AppShell } from "./AppShell";
import { Button, LoadingState } from "@/components/ui/Primitives";
import { useThemeLang } from "@/components/providers/ThemeLanguageProvider";
import { ASSETS } from "@/lib/assetMap";
import type { SessionUser, UserRole } from "@/types/database";

const HOME_BY_ROLE: Record<UserRole, string> = {
  Admin: "/admin",
  Partner: "/partner",
  Rider: "/rider",
  Customer: "/customer",
};

export function RoleGuard({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: (user: SessionUser) => React.ReactNode;
}) {
  const { L, t } = useThemeLang();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [dbMode, setDbMode] = useState<"mock" | "mssql">("mock");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get<SessionUser | null>("/api/auth/session").then((res) => {
      if (!active) return;
      if (res.dbMode) setDbMode(res.dbMode);
      setUser(res.data ?? null);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ backgroundColor: "var(--bg-page)" }}
      >
        <div className="w-full max-w-2xl">
          <LoadingState
            label={L("Checking your session...", "بنتأكد من جلسة الدخول...")}
            variant={allowedRole === "Rider" ? "scooter" : "bowl"}
          />
        </div>
      </div>
    );
  }

  if (!user || user.role !== allowedRole) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ backgroundColor: "var(--bg-page)" }}
      >
        <div
          className="max-w-md w-full rounded-2xl border p-8 text-center shadow-lg animate-modal-in"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-color)",
            color: "var(--text-primary)",
          }}
        >
          <img
            src={ASSETS.errors["-3"]}
            alt={L("Access restricted", "الدخول غير مسموح")}
            className="mx-auto mb-4 h-28 w-28 rounded-2xl object-cover border shadow-xs"
            style={{ borderColor: "var(--danger-border)" }}
          />
          <h1 className="text-lg font-extrabold">
            {L("Access Restricted", "الصفحة دي مش متاحة لحسابك")}
          </h1>
          <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
            {!user
              ? L(
                  `Please sign in as a ${allowedRole} to view this page.`,
                  `من فضلك سجّل دخول بحساب ${t(allowedRole)} عشان تفتح الصفحة دي.`
                )
              : L(
                  `You are signed in as a ${user.role}. This section is only available to ${allowedRole} accounts.`,
                  `إنت مسجّل دخول بحساب ${t(user.role)}. القسم ده مخصص لحسابات ${t(allowedRole)} بس.`
                )}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {user ? (
              <Link href={HOME_BY_ROLE[user.role]}>
                <Button>
                  {L(`Go to My ${user.role} Home`, `روح لصفحة ${t(user.role)}`)}
                </Button>
              </Link>
            ) : (
              <Link href="/">
                <Button>{L("Go to Sign In", "روح لتسجيل الدخول")}</Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <AppShell user={user} dbMode={dbMode}>
      {children(user)}
    </AppShell>
  );
}
