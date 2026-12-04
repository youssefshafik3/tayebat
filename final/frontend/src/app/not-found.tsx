import Link from "next/link";
import { ASSETS } from "@/lib/assetMap";

export default function NotFound() {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ backgroundColor: "var(--bg-page)", color: "var(--text-primary)" }}
    >
      <div
        className="max-w-md w-full rounded-3xl border p-8 text-center shadow-lg"
        style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border-color)" }}
      >
        <img
          src={ASSETS.errors["404"]}
          alt="Page not found"
          className="mx-auto mb-5 h-44 w-full rounded-2xl object-cover border"
          style={{ borderColor: "var(--border-color)" }}
        />
        <h1 className="text-2xl font-extrabold">Page Not Found</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          We couldn&apos;t find the page you were looking for. Head back to the Tayebat portal to continue navigating.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold text-white"
          style={{ backgroundColor: "var(--primary)" }}
        >
          Back to Tayebat Start Page
        </Link>
      </div>
    </div>
  );
}
