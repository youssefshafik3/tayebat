"use client";

/**
 * Rider Home & Active Deliveries (Requirements 3.4e & 3.4f)
 * ---------------------------------------------------------------------------
 * - Availability switch & rider profile card with custom scooter artwork.
 * - Animated journey progress bar with moving scooter icon on each active delivery!
 */

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, PackageCheck } from "lucide-react";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { api } from "@/lib/apiClient";
import { useFeedback } from "@/components/ui/FeedbackBanner";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/Primitives";
import { ASSETS } from "@/lib/assetMap";
import type { ActiveDelivery, RiderProfile } from "@/types/database";

function RiderHomeContent() {
  const { notifyResult } = useFeedback();

  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [deliveries, setDeliveries] = useState<ActiveDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    const [profRes, delRes] = await Promise.all([
      api.get<RiderProfile>("/api/rider/profile"),
      api.get<ActiveDelivery[]>("/api/rider/deliveries"),
    ]);
    if (profRes.ok && profRes.data) setProfile(profRes.data);
    if (delRes.ok && delRes.data) setDeliveries(delRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function toggleAvailability() {
    if (!profile) return;
    setBusy(true);
    const res = await api.post("/api/rider/profile", {
      is_available: !profile.is_available,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  async function handleDeliveryAction(deliveryId: number, action: "picked_up" | "delivered") {
    setBusy(true);
    const res = await api.post("/api/rider/deliveries", {
      delivery_id: deliveryId,
      action,
    });
    setBusy(false);
    notifyResult(res);
    if (res.ok) loadData();
  }

  if (loading) return <LoadingState label="Loading your rider dashboard..." variant="scooter" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${profile?.rider_name ?? "Rider"}`}
        description="Switch your availability and complete your assigned deliveries step by step."
        actions={
          <Link href="/rider/performance">
            <Button variant="outline" size="sm">
              Earnings & Ratings
            </Button>
          </Link>
        }
      />

      {/* Profile & Availability Card */}
      {profile && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={ASSETS.loading.scooter}
                alt="Rider"
                className="h-14 w-14 rounded-2xl object-cover border shadow-xs"
                style={{ borderColor: "var(--primary)" }}
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold">{profile.rider_name}</h2>
                  <StatusBadge status={profile.is_available ? "Available" : "Unavailable"} />
                </div>
                <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                  Zone: <strong>{profile.zone_name}</strong> · Vehicle: {profile.vehicle_type} (
                  {profile.plate_no})
                </p>
              </div>
            </div>

            <Button
              variant={profile.is_available ? "outline" : "primary"}
              loading={busy}
              onClick={toggleAvailability}
            >
              {profile.is_available ? "Go Offline (Unavailable)" : "Go Online (Available)"}
            </Button>
          </div>
        </Card>
      )}

      {/* Active Deliveries */}
      <Card>
        <CardHeader
          title={`My Active Deliveries (${deliveries.length})`}
          subtitle="What do I do next? Follow each delivery's step and mark Picked Up or Delivered."
        />
        <div className="p-5">
          {deliveries.length === 0 ? (
            <EmptyState
              image={ASSETS.loading.scooter}
              title="No active deliveries right now"
              description="Make sure your availability is set to Available so new zone orders can be assigned to you."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {deliveries.map((d, idx) => {
                const progress = d.status === "Picked Up" ? 68 : 24;
                return (
                  <div
                    key={d.delivery_id}
                    style={{
                      animationDelay: `${idx * 50}ms`,
                      backgroundColor: "var(--bg-soft)",
                      borderColor: "var(--border-color)",
                    }}
                    className="animate-stagger flex flex-col justify-between rounded-2xl border p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                          Order #{d.order_id} · SubOrder #{d.suborder_id}
                        </span>
                        <StatusBadge status={d.status} />
                      </div>

                      <h3 className="mt-2 text-base font-extrabold">{d.business_name}</h3>
                      <p className="mt-1 text-sm">
                        Deliver to: <strong>{d.customer_name}</strong>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                        <MapPin className="h-3.5 w-3.5" style={{ color: "var(--primary)" }} />
                        {d.address_description} ({d.zone_name})
                      </p>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                        Assigned at: {d.assigned_at}
                      </p>

                      {/* Animated Scooter Journey Stepper */}
                      <div className="mt-5 pb-1">
                        <div className="relative h-2 rounded-full" style={{ backgroundColor: "var(--bg-card)" }}>
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${progress}%`, backgroundColor: "var(--primary)" }}
                          />
                          <img
                            src={ASSETS.loading.scooter}
                            alt="Scooter"
                            className="absolute -top-3.5 h-8 w-8 rounded-full object-cover border-2"
                            style={{
                              insetInlineStart: `calc(${progress}% - 16px)`,
                              borderColor: "var(--primary)",
                              backgroundColor: "var(--bg-card)",
                            }}
                          />
                        </div>
                        <div className="mt-2.5 flex justify-between text-[11px] font-bold">
                          <span style={{ color: "var(--primary)" }}>1. Assigned</span>
                          <span
                            style={{
                              color: d.status === "Picked Up" ? "var(--primary)" : "var(--text-muted)",
                            }}
                          >
                            2. Picked Up
                          </span>
                          <span style={{ color: "var(--text-muted)" }}>3. Delivered</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                      {d.status === "Assigned" ? (
                        <Button
                          className="w-full"
                          loading={busy}
                          onClick={() => handleDeliveryAction(d.delivery_id, "picked_up")}
                        >
                          <PackageCheck className="h-4 w-4" /> Next Step: Mark Picked Up
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          className="w-full"
                          loading={busy}
                          onClick={() => handleDeliveryAction(d.delivery_id, "delivered")}
                        >
                          <CheckCircle2 className="h-4 w-4" /> Next Step: Mark Delivered
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function RiderHomePage() {
  return <RoleGuard allowedRole="Rider">{() => <RiderHomeContent />}</RoleGuard>;
}
