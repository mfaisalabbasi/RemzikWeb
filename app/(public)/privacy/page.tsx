import Link from "next/link";
import { Lock, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Remzic Protocol",
  description:
    "How Remzic Protocol collects, uses, protects, and retains personal, compliance, and operational data.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft size={16} />
          <span>Back to Remzic Protocol</span>
        </Link>

        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
          <Lock size={14} />
          <span>Data Protection</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          Last updated: December 4, 2026
        </p>

        <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              1. Information We Collect
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              We collect account registration details, organization and role
              metadata, verification or recovery submissions where applicable,
              transaction and distribution activity records, and technical
              diagnostic logs needed to keep the platform secure and reliable.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              2. How We Use Information
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Information is processed to operate platform workflows, enforce
              role-based access controls, support compliance and audit trails,
              process wallet recovery and dispute requests, and communicate
              account or distribution notifications.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              3. Public Blockchain Transparency
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Wallet addresses, token transfers, Merkle roots, and smart
              contract events recorded on public or test blockchain networks are
              inherently transparent and immutably logged according to the
              underlying network&apos;s design.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              4. Security, Retention &amp; Contact
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              We apply technical and organizational safeguards appropriate to
              financial infrastructure and retain records as required for
              operational integrity, auditability, and legal compliance. For
              privacy inquiries or data requests, contact{" "}
              <a
                href="mailto:contact@remzic.io"
                className="font-semibold text-emerald-800 underline"
              >
                contact@remzic.io
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
