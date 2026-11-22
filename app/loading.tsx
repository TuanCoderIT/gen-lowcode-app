import React from "react";

export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-5">
          <div className="space-y-2">
            <div className="h-6 w-48 rounded-lg bg-slate-200/80 animate-pulse" />
            <div className="h-4 w-72 rounded-md bg-slate-200/50 animate-pulse" />
          </div>
          <div className="h-9 w-28 rounded-lg bg-slate-200/70 animate-pulse" />
        </div>

        {/* Content Skeleton */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3"
            >
              <div className="h-4 w-20 rounded bg-slate-200 animate-pulse" />
              <div className="h-7 w-32 rounded bg-slate-200/70 animate-pulse" />
            </div>
          ))}
        </div>

        {/* Table Skeleton */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-8 w-44 rounded-lg bg-slate-200 animate-pulse" />
            <div className="h-8 w-24 rounded-lg bg-slate-200/60 animate-pulse" />
          </div>
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                className="h-10 w-full rounded-md bg-slate-100 animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

