"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { wallTime, wallTimeToIso } from "@/lib/booking/booking";
import type { EntitySpec } from "@/lib/schemas/appSpecSchema";
import { getBookingCalendarAction } from "@/server/actions/bookingActions";
import { Button } from "@/components/ui/button";

function addDays(day: string, count: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}

function currentWeek(timezone: string) {
  const today = wallTime(new Date(), timezone).slice(0, 10);
  const day = new Date(`${today}T00:00Z`).getUTCDay();
  return addDays(today, -((day + 6) % 7));
}

const heading = new Intl.DateTimeFormat("vi-VN", { weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC" });

export function DynamicBookingCalendar({ appId, entity, timezone, revision }: {
  appId: string; entity: EntitySpec; timezone: string; revision: unknown;
}) {
  const [monday, setMonday] = useState(() => currentWeek(timezone));
  const [result, setResult] = useState<Awaited<ReturnType<typeof getBookingCalendarAction>>>();
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const config = entity.booking;
  const statuses = entity.fields.find((field) => field.fieldName === config?.status?.field)?.options;
  useEffect(() => {
    let active = true;
    const from = wallTimeToIso(`${monday}T00:00`, timezone);
    const to = wallTimeToIso(`${addDays(monday, 7)}T00:00`, timezone);
    if (from && to) {
      void getBookingCalendarAction(appId, entity.entityName, from, to).then((response) => {
        if (active) setResult(response);
      }).catch(() => { if (active) setResult({ success: false, error: "Không thể tải lịch." }); });
    }
    return () => { active = false; };
  }, [appId, entity.entityName, monday, timezone, revision, config]);
  const navigate = (date: string) => { if (date !== monday) { setResult(undefined); setMonday(date); } };
  return (
    <section className="space-y-3" aria-label="Lịch theo tuần">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          {monday.split("-").reverse().join("/")} – {days[6].split("-").reverse().join("/")}
          <span className="ml-2 text-xs font-normal text-muted-foreground">{timezone}</span>
        </p>
        <div className="flex gap-1">
          <Button type="button" variant="outline" size="icon" aria-label="Tuần trước" onClick={() => navigate(addDays(monday, -7))}><ChevronLeft /></Button>
          <Button type="button" variant="outline" onClick={() => navigate(currentWeek(timezone))}>Tuần này</Button>
          <Button type="button" variant="outline" size="icon" aria-label="Tuần sau" onClick={() => navigate(addDays(monday, 7))}><ChevronRight /></Button>
        </div>
      </div>
      {!result && <p role="status" className="text-sm text-muted-foreground">Đang tải lịch…</p>}
      {result && !result.success && <p role="alert" className="text-sm text-destructive">{result.error}</p>}
      {result?.success && <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-7">
        {days.map((day) => {
          const entries = (result.entries ?? []).filter((entry) => {
            const start = wallTime(new Date(entry.start), timezone);
            const end = wallTime(new Date(entry.end), timezone);
            return start < `${addDays(day, 1)}T00:00` && end > `${day}T00:00`;
          }).sort((a, b) => a.start.localeCompare(b.start));
          return <div className="min-w-0 rounded-lg border bg-card p-2" key={day}>
            <h3 className="mb-2 text-sm font-semibold">{heading.format(new Date(`${day}T00:00Z`))}</h3>
            {entries.length === 0 && <p className="py-2 text-xs text-muted-foreground">Trống</p>}
            {entries.map((entry) => {
              const start = wallTime(new Date(entry.start), timezone);
              const end = wallTime(new Date(entry.end), timezone);
              const status = statuses?.find((option) => option.value === entry.status);
              return <div key={entry.id} className="mb-2 space-y-1 rounded-md border bg-muted/50 p-2 text-xs">
                <p className="tabular-nums">{start.startsWith(day) ? start.slice(11) : "00:00"} – {end.startsWith(day) ? end.slice(11) : "24:00"}</p>
                <p className="break-words font-medium">{entry.title}</p>
                <p className="break-words text-muted-foreground">{entry.resourceLabel}{status && ` · ${status.label}`}</p>
              </div>;
            })}
          </div>;
        })}
      </div>}
    </section>
  );
}
