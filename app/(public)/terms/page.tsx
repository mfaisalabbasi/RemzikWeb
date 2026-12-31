import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing access to and use of the Remzic real-world asset investment and tokenization infrastructure.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsOfServicePage() {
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
          <FileText size={14} />
          <span>Legal &amp; Governance</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          Last updated: December 5, 2026
        </p>

        <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              1. Scope of Infrastructure
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Remzic provides digital infrastructure, workflows, and ownership
              record tooling supporting real-world asset (RWA) onboarding,
              institutional evaluation, product configuration, distribution
              administration, and reporting. Nothing on this platform
              constitutes public solicitation, personalized investment advice,
              or a guarantee of future asset performance or yield.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              2. Eligibility &amp; Account Responsibilities
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Access to specific investment offerings, institutional workspaces,
              or secondary liquidity workflows may require identity
              verification, jurisdictional eligibility checks, and role-based
              authorization. Users are responsible for safeguarding account
              credentials, connected wallets, and signing devices.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              3. Product-Level Terms &amp; On-Chain Records
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Each underlying asset or investment tranche is governed by its own
              applicable offering documentation, legal structure, and Shariah
              review. Where blockchain-based tokenization or Merkle-anchored
              distributions are used, on-chain states reflect smart contract and
              protocol execution rules alongside platform ledger records.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-lg font-bold text-slate-900">
              4. Limitation of Liability
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              To the fullest extent permitted by applicable law, Remzic is not
              liable for indirect or consequential losses, third-party network
              or blockchain congestion, or decisions made without independent
              legal, tax, financial, or Shariah review.
            </p>
          </section>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-slate-700">
            <ShieldCheck
              size={18}
              className="mt-0.5 shrink-0 text-emerald-700"
            />
            <span>
              Questions regarding these Terms of Service can be directed to{" "}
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
