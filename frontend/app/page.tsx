"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  Home,
  ShieldCheck,
  Sparkles,
  Users,
  WalletCards,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#f8faf9] text-slate-900">
      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20">
              <Home className="h-5 w-5" />
            </div>

            <div>
              <div className="text-lg font-bold tracking-tight text-slate-900">
                RentEase
              </div>
              <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-emerald-600">
                Smart Rental Management
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-8 md:flex">
            <a
              href="#features"
              className="text-sm font-medium text-slate-600 transition hover:text-emerald-600"
            >
              Features
            </a>

            <a
              href="#how-it-works"
              className="text-sm font-medium text-slate-600 transition hover:text-emerald-600"
            >
              How it works
            </a>

            <a
              href="#roles"
              className="text-sm font-medium text-slate-600 transition hover:text-emerald-600"
            >
              For Owners & Tenants
            </a>
          </nav>

          {/* Login */}
          <Link
            href="/login"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        {/* Background decoration */}
        <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 top-10 h-96 w-96 rounded-full bg-teal-200/30 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 pb-20 pt-16 lg:grid-cols-2 lg:px-8 lg:pb-28 lg:pt-24">
          {/* Left */}
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
              <Sparkles className="h-4 w-4" />
              Simple. Smart. Stress-free.
            </div>

            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
              Rental management,
              <span className="block text-emerald-600">
                made effortless.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">
              RentEase brings properties, tenants, rent payments, agreements
              and maintenance together in one simple platform.
            </p>

            {/* CTA */}
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
              >
                Get started
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>

              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
              >
                I already have an account
              </Link>
            </div>

            {/* Trust points */}
            <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                "Rent tracking",
                "Online payments",
                "Tenant management",
                "Maintenance",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 text-xs font-medium text-slate-600"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          {/* Dashboard preview */}
          <div className="relative">
            <div className="absolute -inset-5 rounded-[2rem] bg-emerald-100/50 blur-2xl" />

            <div className="relative rounded-[2rem] border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-900/10">
              {/* Window top */}
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                </div>

                <div className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-semibold text-emerald-700">
                  Live dashboard
                </div>
              </div>

              {/* Dashboard */}
              <div className="rounded-b-[1.5rem] bg-[#f8faf9] p-5">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      OWNER DASHBOARD
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-slate-900">
                      Overview
                    </h3>
                  </div>

                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                    <Building2 className="h-4 w-4" />
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <DashboardCard
                    label="Properties"
                    value="04"
                    icon={<Building2 className="h-4 w-4" />}
                  />

                  <DashboardCard
                    label="Occupied"
                    value="04"
                    icon={<Home className="h-4 w-4" />}
                  />

                  <DashboardCard
                    label="Tenants"
                    value="04"
                    icon={<Users className="h-4 w-4" />}
                  />

                  <DashboardCard
                    label="Rent collected"
                    value="₹44K"
                    icon={<WalletCards className="h-4 w-4" />}
                  />
                </div>

                {/* Property */}
                <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Sai Residency
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        4 units · 4 occupied
                      </p>
                    </div>

                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                      Active
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-full rounded-full bg-emerald-500" />
                  </div>

                  <div className="mt-2 flex justify-between text-[10px] text-slate-500">
                    <span>Occupancy</span>
                    <span className="font-semibold text-emerald-700">
                      100%
                    </span>
                  </div>
                </div>

                {/* Payment */}
                <div className="absolute -left-7 top-28 hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:block">
                  <p className="text-[10px] font-medium text-slate-500">
                    Payment
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-600">
                    ₹7,000
                  </p>
                  <p className="text-[10px] text-slate-500">Successful</p>
                </div>

                {/* Occupancy floating card */}
                <div className="absolute -bottom-5 -right-5 hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:block">
                  <p className="text-[10px] font-medium text-slate-500">
                    Occupancy
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">100%</p>

                  <div className="mt-2 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-full rounded-full bg-emerald-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Roles */}
      <section id="roles" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-emerald-600">
              Built for both sides
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              One platform. Two simple experiences.
            </h2>

            <p className="mt-4 text-slate-600">
              Whether you manage rental properties or rent a home, RentEase
              keeps everything organized.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
            {/* Tenant */}
            <Link
              href="/register/tenant"
              className="group rounded-2xl border border-slate-200 bg-[#f8faf9] p-7 transition hover:-translate-y-1 hover:border-emerald-200 hover:bg-emerald-50/40 hover:shadow-xl hover:shadow-emerald-900/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Home className="h-6 w-6" />
              </div>

              <h3 className="mt-6 text-xl font-bold text-slate-900">
                I&apos;m a Tenant
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Find rental properties, manage your tenancy, view agreements,
                pay rent and raise maintenance requests.
              </p>

              <div className="mt-6 flex items-center gap-1 text-sm font-bold text-emerald-600">
                Create tenant account
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </div>
            </Link>

            {/* Owner */}
            <Link
              href="/register/owner"
              className="group rounded-2xl border border-slate-200 bg-[#f8faf9] p-7 transition hover:-translate-y-1 hover:border-emerald-200 hover:bg-emerald-50/40 hover:shadow-xl hover:shadow-emerald-900/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Building2 className="h-6 w-6" />
              </div>

              <h3 className="mt-6 text-xl font-bold text-slate-900">
                I&apos;m an Owner
              </h3>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Manage properties, units, tenants, rent, deposits, agreements,
                payments and maintenance from one place.
              </p>

              <div className="mt-6 flex items-center gap-1 text-sm font-bold text-emerald-600">
                Create owner account
                <ChevronRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-[#f8faf9]">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-widest text-emerald-600">
              Everything in one place
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Less paperwork. More control.
            </h2>

            <p className="mt-4 text-slate-600">
              RentEase simplifies the everyday tasks involved in managing a
              rental property.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Building2 className="h-5 w-5" />}
              title="Property management"
              description="Keep properties, units, rent and availability organized."
            />

            <FeatureCard
              icon={<WalletCards className="h-5 w-5" />}
              title="Rent & payments"
              description="Track invoices, payments, pending rent and payment history."
            />

            <FeatureCard
              icon={<Users className="h-5 w-5" />}
              title="Tenant management"
              description="Manage tenants, agreements and rental information easily."
            />

            <FeatureCard
              icon={<ShieldCheck className="h-5 w-5" />}
              title="Secure & organized"
              description="Keep important rental information in one secure platform."
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-emerald-600">
              How it works
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Get started in three simple steps
            </h2>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            <StepCard
              number="01"
              title="Create your account"
              description="Choose whether you are an owner or tenant and create your RentEase account."
            />

            <StepCard
              number="02"
              title="Set up your rental"
              description="Owners can add properties and units while tenants can find and request available rentals."
            />

            <StepCard
              number="03"
              title="Manage everything"
              description="Handle rent, agreements, payments, maintenance and notifications from one dashboard."
            />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-emerald-700">
        <div className="mx-auto max-w-5xl px-6 py-20 text-center lg:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-white">
            <Home className="h-7 w-7" />
          </div>

          <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to make renting easier?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-emerald-100">
            Join RentEase and bring your rental management into one simple,
            organized platform.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-emerald-700 shadow-lg transition hover:bg-emerald-50"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/15"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">
              R
            </div>

            <span className="font-semibold text-slate-700">RentEase</span>
          </div>

          <p>© 2026 RentEase · Smart Rental Management</p>

          <div className="flex gap-5">
            <Link
              href="/login"
              className="transition hover:text-emerald-600"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="transition hover:text-emerald-600"
            >
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

/* ---------------- Components ---------------- */

function DashboardCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-medium text-slate-500">{label}</p>

        <div className="text-emerald-600">{icon}</div>
      </div>

      <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-900/5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
        {icon}
      </div>

      <h3 className="mt-5 font-bold text-slate-900">{title}</h3>

      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

function StepCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="relative rounded-2xl border border-slate-200 bg-[#f8faf9] p-7">
      <div className="text-sm font-bold text-emerald-600">{number}</div>

      <h3 className="mt-5 text-xl font-bold text-slate-900">{title}</h3>

      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}