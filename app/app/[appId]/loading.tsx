import React from "react";

export default function AppLoading() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Skeleton */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-8 w-24 rounded-lg bg-slate-200 animate-pulse" />
            <div className="h-5 w-px bg-slate-200" />
            <div className="h-6 w-40 rounded bg-slate-200/80 animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-24 rounded-md bg-slate-100 animate-pulse" />
            <div className="h-8 w-8 rounded-full bg-slate-100 animate-pulse" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
        {/* Navigation Tabs Skeleton */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <div className="h-8 w-28 rounded-lg bg-slate-200 animate-pulse" />
          <div className="h-8 w-28 rounded-lg bg-slate-100 animate-pulse" />
          <div className="h-8 w-28 rounded-lg bg-slate-100 animate-pulse" />
        </div>

        {/* Toolbar Skeleton */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-9 w-64 rounded-lg bg-slate-200/70 animate-pulse" />
          <div className="flex items-center gap-2">
            <div className="h-9 w-28 rounded-lg bg-slate-200/80 animate-pulse" />
            <div className="h-9 w-32 rounded-lg bg-slate-900/20 animate-pulse" />
          </div>
        </div>

        {/* Main Table Skeleton */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
          <div className="h-6 w-36 rounded bg-slate-200 animate-pulse" />
          <div className="space-y-3 pt-3">
            {[1, 2, 3, 4, 6].map((i) => (
              <div
                key={i}
                className="h-11 w-full rounded-lg bg-slate-100/90 animate-pulse"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

