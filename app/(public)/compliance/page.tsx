import type { Metadata } from "next";
import Link from "next/link";
import { Scale, ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Regulatory Compliance & Shariah Governance",
  description:
    "Institutional governance, jurisdictional eligibility, and product-level Shariah alignment framework for Remzic.",
  alternates: {
    canonical: "/compliance",
  },
};

export default function RegulatoryCompliancePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft size={16} />
          <span>Back to Remzic</span>
        </Link>

        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
          <Scale size={14} />
          <span>Governance &amp; Oversight</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Regulatory Compliance &amp; Shariah Governance
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          Last updated: December 5, 2026
        </p>

        <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              1. Institutional &amp; Jurisdictional Alignment
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Remzic provides technology infrastructure designed to support
              authorized financial institutions, asset originators, and eligible
              investors. Availability of specific offerings or features depends
              on applicable local laws, licensing regimes, and investor
              eligibility rules in each jurisdiction.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              2. Identity, Access Controls &amp; Auditability
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Platform operations incorporate verification workflows,
              organization-level role permissions, dispute and recovery review
              controls, and audit logging to support accountability across asset
              onboarding, distributions, and settlement.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              3. Product-Level Shariah Governance
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Shariah alignment—including interest-free structuring, real-asset
              backing, contractual clarity, and screening of underlying asset
              activities—is evaluated at the product and offering level through
              qualified Shariah review and participating institutions.
            </p>
          </section>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-slate-700">
            <ShieldCheck
              size={18}
              className="mt-0.5 shrink-0 text-emerald-700"
            />
            <span>
              Platform infrastructure documentation only. Specific investment
              offerings are governed by separate offering documents issued by
              authorized partners. For institutional onboarding, compliance
              documentation, or governance inquiries, reach out to{" "}
              <a
                href="mailto:contact@remzic.com"
                className="font-semibold text-emerald-800 underline"
              >
                remzic.info@gmail.com
              </a>
              .
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
