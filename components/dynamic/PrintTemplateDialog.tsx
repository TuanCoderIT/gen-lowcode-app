"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { EntitySpec } from "@/lib/schemas/appSpecSchema";
import { canPrintField, canPrintTotal, defaultPrintTemplate, validatePrintTemplate } from "@/lib/print/printTemplate";
import { savePrintTemplateAction } from "@/server/actions/printTemplateActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Choice = { fieldName: string; label: string };
const toggle = (values: string[], field: string, checked: boolean) =>
  checked ? [...values, field] : values.filter((name) => name !== field);

function Choices({ title, fields, value, onChange, disabled }: {
  title: string; fields: Choice[]; value: string[]; onChange: (values: string[]) => void; disabled: boolean;
}) {
  if (!fields.length) return null;
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{title}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {fields.map((field) => (
          <label key={field.fieldName} className="flex items-start gap-2 text-sm">
            <Checkbox disabled={disabled} checked={value.includes(field.fieldName)} onCheckedChange={(checked) =>
              onChange(toggle(value, field.fieldName, checked === true))} />
            <span>{field.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PrintTemplateDialog({ appId, entity }: { appId: string; entity: EntitySpec }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState(() => entity.printTemplate ?? defaultPrintTemplate(entity));
  const [error, setError] = useState("");
  const list = entity.fields.find((field) => field.fieldName === draft.lineItems?.field)?.lineItems;

  const save = () => {
    const issue = validatePrintTemplate(entity, draft);
    if (issue) { setError(issue); return; }
    setError("");
    startTransition(async () => {
      const result = await savePrintTemplateAction(appId, entity.entityName, draft);
      if (!result.success) setError(result.error ?? "Không thể lưu mẫu in.");
      else { setOpen(false); router.refresh(); }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (pending) return;
      setOpen(next);
      if (next) { setDraft(entity.printTemplate ?? defaultPrintTemplate(entity)); setError(""); }
    }}>
      <DialogTrigger asChild><Button variant="outline" size="sm" type="button">Mẫu in</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Mẫu in · {entity.displayName}</DialogTitle>
          <DialogDescription>Chọn thông tin hiển thị trên phiếu in của bảng này.</DialogDescription>
        </DialogHeader>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={draft.enabled} disabled={pending} onCheckedChange={(checked) => setDraft({ ...draft, enabled: checked === true })} />
          Cho phép in chứng từ
        </label>
        {draft.enabled && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="print-title">Tiêu đề phiếu</Label>
                <Input id="print-title" disabled={pending} maxLength={100} value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="print-paper">Khổ giấy</Label>
                <select id="print-paper" disabled={pending} className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={draft.paper}
                  onChange={(event) => setDraft({ ...draft, paper: event.target.value === "receipt80" ? "receipt80" : "a4" })}>
                  <option value="a4">A4</option><option value="receipt80">Phiếu 80 mm</option>
                </select>
              </div>
            </div>
            <Choices title="Thông tin chứng từ" fields={entity.fields.filter(canPrintField)} value={draft.headerFields} disabled={pending}
              onChange={(headerFields) => setDraft({ ...draft, headerFields, totalFields: draft.totalFields.filter((name) => !headerFields.includes(name)) })} />
            {entity.fields.some((field) => field.lineItems) && (
              <div className="space-y-2">
                <Label htmlFor="print-rows">Bảng dòng cần in</Label>
                <select id="print-rows" className="h-9 w-full rounded-md border bg-background px-2 text-sm" disabled={pending}
                  value={draft.lineItems?.field ?? ""} onChange={(event) => {
                    const field = entity.fields.find((item) => item.fieldName === event.target.value && item.lineItems);
                    setDraft({ ...draft, lineItems: field?.lineItems
                      ? { field: field.fieldName, columns: field.lineItems.columns.map((column) => column.fieldName) } : undefined });
                  }}>
                  <option value="">Ẩn bảng dòng</option>
                  {entity.fields.filter((field) => field.lineItems).map((field) => <option value={field.fieldName} key={field.fieldName}>{field.label}</option>)}
                </select>
                {draft.lineItems && list && <Choices title="Cột trong bảng dòng" fields={list.columns} value={draft.lineItems.columns} disabled={pending}
                  onChange={(columns) => setDraft({ ...draft, lineItems: { field: draft.lineItems!.field, columns } })} />}
              </div>
            )}
            <Choices title="Tổng kết" fields={entity.fields.filter(canPrintTotal)} value={draft.totalFields} disabled={pending}
              onChange={(totalFields) => setDraft({ ...draft, totalFields, headerFields: draft.headerFields.filter((name) => !totalFields.includes(name)) })} />
            <div className="space-y-2">
              <Label htmlFor="print-footer">Ghi chú cuối phiếu</Label>
              <textarea id="print-footer" rows={2} maxLength={500} disabled={pending} value={draft.footer ?? ""}
                className="w-full rounded-md border bg-background p-2 text-sm"
                onChange={(event) => setDraft({ ...draft, footer: event.target.value })} />
            </div>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end">
          <Button type="button" disabled={pending} onClick={save}>{pending ? "Đang lưu…" : "Lưu mẫu in"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
