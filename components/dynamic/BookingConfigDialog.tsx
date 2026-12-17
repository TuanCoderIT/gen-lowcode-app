"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { BookingConfig, EntitySpec, FieldSpec } from "@/lib/schemas/appSpecSchema";
import { DEFAULT_PUBLIC_SLOTS } from "@/lib/booking/booking";
import { saveBookingAction } from "@/server/actions/bookingActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function BookingConfigDialog({ appId, entity, timezone }: { appId: string; entity: EntitySpec; timezone: string }) {
  const router = useRouter();
  const dates = entity.fields.filter((field) => field.dataType === "date" && !field.visibleWhen);
  const resources = entity.fields.filter((field) => field.dataType === "string" && !field.visibleWhen &&
    (field.relation || (field.component === "Select" && field.options?.length)));
  const statuses = entity.fields.filter((field) => field.component === "Select" && !field.relation && field.options?.length);
  const initial = (): BookingConfig => entity.booking ?? {
    resourceField: resources[0]?.fieldName ?? "", startField: dates[0]?.fieldName ?? "", endField: dates[1]?.fieldName ?? "",
  };
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  if (!entity.booking && (dates.length < 2 || !resources.length)) return null;
  const status = draft.status;
  const slots = draft.publicSlots;
  const options = statuses.find((field) => field.fieldName === status?.field)?.options ?? [];
  const picker = (label: string, fields: FieldSpec[], value: string, onChange: (name: string) => void, optional = false) => (
    <label className="grid gap-1 text-sm font-medium">{label}
      <select className="h-9 rounded-md border bg-background px-2 text-sm" value={value} disabled={pending}
        onChange={(event) => onChange(event.target.value)}>
        <option value="">{optional ? "Không chọn" : "Chọn trường"}</option>
        {fields.map((field) => <option key={field.fieldName} value={field.fieldName}>{field.label}</option>)}
      </select>
    </label>
  );
  return (
    <Dialog open={open} onOpenChange={(value) => {
      if (pending) return;
      setOpen(value);
      if (value) { setDraft(initial()); setError(""); }
    }}>
      <DialogTrigger asChild><Button type="button" variant="outline" size="sm">Cấu hình lịch</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cấu hình lịch · {entity.displayName}</DialogTitle>
          <DialogDescription>Chọn trường dùng để giữ chỗ. Giờ trên form và lịch dùng múi giờ {timezone}.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {picker("Tài nguyên", resources, draft.resourceField, (resourceField) => setDraft({ ...draft, resourceField }))}
          {picker("Tiêu đề trên lịch", entity.fields.filter((field) => field.dataType === "string" && !field.relation),
            draft.titleField ?? "", (titleField) => setDraft({ ...draft, titleField: titleField || undefined }), true)}
          {picker("Giờ bắt đầu", dates, draft.startField, (startField) => setDraft({ ...draft, startField }))}
          {picker("Giờ kết thúc", dates, draft.endField, (endField) => setDraft({ ...draft, endField }))}
          {picker("Trạng thái đặt lịch", statuses.filter((field) => field.fieldName !== draft.resourceField), status?.field ?? "", (field) => {
            const selected = statuses.find((item) => item.fieldName === field)?.options?.[0]?.value;
            setDraft({ ...draft, status: selected ? { field, initial: selected, blocking: [selected] } : undefined });
          }, true)}
          {status && <label className="grid gap-1 text-sm font-medium">Trạng thái khi khách đặt
            <select className="h-9 rounded-md border bg-background px-2" value={status.initial} disabled={pending}
              onChange={(event) => {
                const initial = event.target.value;
                setDraft({ ...draft, status: { ...status, initial, blocking: [...new Set([...status.blocking, initial])] } });
              }}>
              {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>}
        </div>
        {status && <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-medium">Trạng thái giữ chỗ</legend>
          {options.map((option) => <label key={option.value} className="flex items-center gap-2 text-sm">
            <Checkbox checked={status.blocking.includes(option.value)} disabled={pending || option.value === status.initial}
              onCheckedChange={(checked) => setDraft({ ...draft, status: { ...status, blocking: checked
                ? [...status.blocking, option.value] : status.blocking.filter((value) => value !== option.value) } })} />
            {option.label}
          </label>)}
        </fieldset>}
        <label className="flex items-center gap-2 text-sm font-medium">
          <Checkbox checked={Boolean(slots)} disabled={pending} onCheckedChange={(checked) =>
            setDraft({ ...draft, publicSlots: checked ? DEFAULT_PUBLIC_SLOTS : undefined })} />
          Cho khách chọn giờ trống trên biểu mẫu công khai
        </label>
        {slots && <div className="space-y-3 rounded-md border p-3">
          <fieldset className="flex flex-wrap gap-3">
            <legend className="mb-2 text-sm font-medium">Ngày nhận lịch</legend>
            {["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"].map((label, index) => (
              <label key={label} className="flex items-center gap-1.5 text-sm">
                <Checkbox checked={slots.weekdays.includes(index + 1)} disabled={pending} onCheckedChange={(checked) =>
                  setDraft({ ...draft, publicSlots: { ...slots, weekdays: checked ? [...slots.weekdays, index + 1]
                    : slots.weekdays.filter((day) => day !== index + 1) } })} />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">Giờ mở
              <Input type="time" disabled={pending} value={slots.opensAt}
                onChange={(event) => setDraft({ ...draft, publicSlots: { ...slots, opensAt: event.target.value } })} />
            </label>
            <label className="grid gap-1 text-sm">Giờ đóng
              <Input type="time" disabled={pending} value={slots.closesAt}
                onChange={(event) => setDraft({ ...draft, publicSlots: { ...slots, closesAt: event.target.value } })} />
            </label>
            <label className="grid gap-1 text-sm">Số phút mỗi lịch
              <Input type="number" min={5} max={720} disabled={pending} value={slots.durationMinutes || ""}
                onChange={(event) => setDraft({ ...draft, publicSlots: { ...slots, durationMinutes: Number(event.target.value) } })} />
            </label>
            <label className="grid gap-1 text-sm">Số ngày nhận lịch, kể cả hôm nay
              <Input type="number" min={1} max={60} disabled={pending} value={slots.bookingDays || ""}
                onChange={(event) => setDraft({ ...draft, publicSlots: { ...slots, bookingDays: Number(event.target.value) } })} />
            </label>
          </div>
        </div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="button" disabled={pending} onClick={() => {
          setError("");
          startTransition(async () => {
            const result = await saveBookingAction(appId, entity.entityName, draft);
            if (!result.success) setError(result.error ?? "Không thể lưu cấu hình lịch.");
            else { setOpen(false); router.refresh(); }
          });
        }}>{pending ? "Đang lưu…" : "Lưu cấu hình lịch"}</Button>
      </DialogContent>
    </Dialog>
  );
}
