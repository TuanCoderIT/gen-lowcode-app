"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { PublicSlotConfig } from "@/lib/schemas/appSpecSchema";
import { publicDateBounds, wallTime, type TimeSlot } from "@/lib/booking/booking";
import { getPublicBookingSlotsAction } from "@/server/actions/bookingActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PublicBookingSlots({ appId, entityName, resource, timezone, config, selectedStart, onSelect, revision, disabled }: {
  appId: string;
  entityName: string;
  resource: string;
  timezone: string;
  config: PublicSlotConfig;
  selectedStart?: string;
  onSelect: (slot?: TimeSlot) => void;
  revision: number;
  disabled: boolean;
}) {
  const [bounds] = useState(() => publicDateBounds(timezone, config.bookingDays));
  const [day, setDay] = useState(bounds.min);
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState<{ key: string; slots: TimeSlot[]; error?: string }>();
  const key = JSON.stringify([resource, day, revision, refresh]);
  useEffect(() => {
    onSelect();
    if (!resource || !day) return;
    let active = true;
    void getPublicBookingSlotsAction(appId, entityName, resource, day).then((result) => {
      if (active) setState({ key, slots: result.slots ?? [], error: result.success ? undefined : result.error });
    }).catch(() => {
      if (active) setState({ key, slots: [], error: "Không thể tải giờ trống. Vui lòng thử lại." });
    });
    return () => { active = false; };
  }, [appId, entityName, resource, day, key, onSelect]);
  const current = state?.key === key ? state : undefined;
  return (
    <fieldset className="space-y-3 rounded-lg border p-3">
      <legend className="px-1 text-sm font-semibold">Chọn khung giờ</legend>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">
          Ngày hẹn
          <Input type="date" min={bounds.min} max={bounds.max} value={day} disabled={disabled}
            onChange={(event) => { onSelect(); setDay(event.target.value); }} />
        </label>
        <Button type="button" variant="outline" size="icon" aria-label="Cập nhật giờ trống" disabled={!resource || !day || disabled || !current}
          onClick={() => setRefresh((value) => value + 1)}><RefreshCw /></Button>
      </div>
      <p className="text-xs text-muted-foreground">{timezone} · {config.durationMinutes} phút mỗi lịch</p>
      {!resource || !day ? <p className="text-sm text-muted-foreground">Chọn tài nguyên và ngày để xem giờ trống.</p>
        : !current ? <p role="status" className="text-sm text-muted-foreground">Đang tải giờ trống…</p>
        : current.error ? <p role="alert" className="text-sm text-destructive">{current.error}</p>
        : current.slots.length === 0 ? <p role="status" className="text-sm text-muted-foreground">Ngày này không còn giờ trống. Hãy chọn ngày khác.</p>
        : <div className="flex flex-wrap gap-2">{current.slots.map((slot) => {
          const selected = selectedStart === slot.start;
          return <Button key={slot.start} type="button" size="sm" variant={selected ? "default" : "outline"}
            aria-pressed={selected} disabled={disabled} onClick={() => onSelect(slot)}>
            {wallTime(new Date(slot.start), timezone).slice(11)} – {wallTime(new Date(slot.end), timezone).slice(11)}
          </Button>;
        })}</div>}
    </fieldset>
  );
}
