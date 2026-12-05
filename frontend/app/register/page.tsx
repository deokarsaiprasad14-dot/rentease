"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Home,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#f8faf9] text-slate-900">
      {/* Background decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-emerald-100/70 blur-3xl" />

        <div className="absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20">
              <Home className="h-5 w-5" />
            </div>

            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">
                RentEase
              </p>

              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-emerald-600">
                Smart Rental Management
              </p>
            </div>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-600"
          >
            Already have an account?
            <span className="text-emerald-600">
              Sign in
            </span>
          </Link>
        </div>
      </header>

      {/* Main */}
      <section className="relative z-10 flex min-h-[calc(100vh-80px)] items-center px-6 py-14 lg:px-8">
        <div className="mx-auto w-full max-w-5xl">
          {/* Heading */}
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
              <Sparkles className="h-4 w-4" />
              Get started with RentEase
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              Create your account
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-500 sm:text-lg">
              Choose how you want to use RentEase and
              create an account that fits your needs.
            </p>
          </div>

          {/* Account cards */}
          <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
            {/* Tenant */}
            <button
              type="button"
              onClick={() =>
                router.push("/register/tenant")
              }
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 text-left shadow-lg shadow-slate-900/5 transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-900/10 sm:p-8"
            >
              {/* Accent */}
              <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-emerald-50 blur-2xl transition group-hover:bg-emerald-100" />

              <div className="relative">
                <div className="mb-7 flex items-center justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100">
                    <Home className="h-7 w-7" />
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-400 transition group-hover:border-emerald-200 group-hover:bg-emerald-50 group-hover:text-emerald-600">
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </div>
                </div>

                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-emerald-600">
                  For tenants
                </p>

                <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                  I'm a Tenant
                </h2>

                <p className="mt-3 min-h-[56px] text-sm leading-6 text-slate-500">
                  Find rental properties, request a unit,
                  manage your agreement, pay rent and submit
                  maintenance requests.
                </p>

                <div className="mt-7 space-y-3">
                  <Feature text="Find available rental units" />
                  <Feature text="Manage rent and agreements" />
                  <Feature text="Submit maintenance requests" />
                </div>

                <div className="mt-8 flex items-center gap-2 text-sm font-bold text-emerald-600">
                  Create Tenant Account
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </div>
            </button>

            {/* Owner */}
            <button
              type="button"
              onClick={() =>
                router.push("/register/owner")
              }
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 text-left shadow-lg shadow-slate-900/5 transition duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-900/10 sm:p-8"
            >
              {/* Accent */}
              <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-teal-50 blur-2xl transition group-hover:bg-emerald-100" />

              <div className="relative">
                <div className="mb-7 flex items-center justify-between">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100">
                    <Building2 className="h-7 w-7" />
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-400 transition group-hover:border-emerald-200 group-hover:bg-emerald-50 group-hover:text-emerald-600">
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </div>
                </div>

                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-emerald-600">
                  For property owners
                </p>

                <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                  I'm an Owner
                </h2>

                <p className="mt-3 min-h-[56px] text-sm leading-6 text-slate-500">
                  Manage properties, units, tenants, rental
                  agreements, invoices, payments and
                  maintenance.
                </p>

                <div className="mt-7 space-y-3">
                  <Feature text="Manage properties and units" />
                  <Feature text="Track rent and payments" />
                  <Feature text="Manage tenants and agreements" />
                </div>

                <div className="mt-8 flex items-center gap-2 text-sm font-bold text-emerald-600">
                  Create Owner Account
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </div>
            </button>
          </div>

          {/* Trust section */}
          <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur">
            <div className="flex flex-col items-center justify-center gap-4 text-center sm:flex-row sm:text-left">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </div>

              <div className="flex-1">
                <p className="text-sm font-bold text-slate-900">
                  Simple and secure rental management
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Your account gives you access to the RentEase
                  features designed specifically for your role.
                </p>
              </div>

              <div className="hidden items-center gap-1.5 sm:flex">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span className="text-xs font-semibold text-emerald-700">
                  Secure access
                </span>
              </div>
            </div>
          </div>

          {/* Bottom navigation */}
          <div className="mt-8 flex justify-center">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to RentEase
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-200 bg-white px-6 py-5 text-center text-xs text-slate-400">
        © 2026 RentEase · Smart Rental Management
      </footer>
    </main>
  );
}

function Feature({
  text,
}: {
  text: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
      </div>

      <span className="text-sm font-medium text-slate-600">
        {text}
      </span>
    </div>
  );
}