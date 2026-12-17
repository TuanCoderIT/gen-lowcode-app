"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { EntitySpec, GroupAccess } from "@/lib/schemas/appSpecSchema";
import { saveGroupAccessAction } from "@/server/actions/groupAccessActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const empty: GroupAccess = { groupField: "", membershipEntity: "", membershipGroupField: "", membershipUserField: "", restrictEditors: false };

export function GroupAccessDialog({ appId, entity, entities }: { appId: string; entity: EntitySpec; entities: EntitySpec[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(entity.groupAccess ?? empty);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const registries = entities.filter((item) => item.entityName !== entity.entityName && !item.groupAccess &&
    !item.booking && item.business?.access?.assignmentField && item.fields.some((field) => field.relation));
  const choices = [{ value: "id", label: "Mỗi bản ghi là một nhóm" }, ...entity.fields.flatMap((field) =>
    field.relation ? [{ value: field.fieldName, label: field.label }] : [])];
  if (!registries.length && !entity.groupAccess) return null;
  const registry = registries.find((item) => item.entityName === draft.membershipEntity);
  const groupTarget = draft.groupField === "id" ? entity.entityName
    : entity.fields.find((field) => field.fieldName === draft.groupField)?.relation?.targetEntity;
  const picker = (label: string, options: { value: string; label: string }[], value: string, change: (value: string) => void) => (
    <label className="grid gap-1 text-sm font-medium">{label}
      <select className="h-9 rounded-md border bg-background px-2" value={value} disabled={pending} onChange={(event) => change(event.target.value)}>
        <option value="">Chọn</option>
        {options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </label>
  );
  return (
    <Dialog open={open} onOpenChange={(value) => {
      if (pending) return;
      setOpen(value);
      if (value) { setDraft(entity.groupAccess ?? empty); setError(""); }
    }}>
      <DialogTrigger asChild><Button type="button" size="sm" variant="outline">Quyền theo nhóm</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Quyền theo nhóm · {entity.displayName}</DialogTitle>
          <DialogDescription>Người xem chỉ truy cập dữ liệu của nhóm đã ghi danh. Bảng ghi danh do quản trị viên quản lý.</DialogDescription>
        </DialogHeader>
        {picker("Nhóm của bản ghi", choices, draft.groupField, (groupField) => setDraft({
          ...draft, groupField, membershipGroupField: "", restrictEditors: groupField !== "id" && draft.restrictEditors,
        }))}
        {picker("Bảng ghi danh", registries.map((item) => ({ value: item.entityName, label: item.displayName })), draft.membershipEntity, (membershipEntity) => {
          const selected = registries.find((item) => item.entityName === membershipEntity);
          setDraft({ ...draft, membershipEntity, membershipUserField: selected?.business?.access?.assignmentField ?? "",
            membershipGroupField: selected?.fields.find((field) => field.relation?.targetEntity === groupTarget)?.fieldName ?? "" });
        })}
        {picker("Trường nhóm trong bảng ghi danh", (registry?.fields ?? []).flatMap((field) =>
          field.relation?.targetEntity === groupTarget && field.relation ? [{ value: field.fieldName, label: field.label }] : []),
        draft.membershipGroupField, (membershipGroupField) => setDraft({ ...draft, membershipGroupField }))}
        {draft.groupField !== "id" && <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={draft.restrictEditors} disabled={pending} onCheckedChange={(checked) =>
            setDraft({ ...draft, restrictEditors: checked === true })} />
          Người chỉnh sửa cũng chỉ được làm việc trong nhóm được giao
        </label>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="button" disabled={pending} onClick={() => {
          setError("");
          startTransition(async () => {
            const result = await saveGroupAccessAction(appId, entity.entityName, draft);
            if (!result.success) setError(result.error ?? "Không thể lưu quyền theo nhóm.");
            else { setOpen(false); router.refresh(); }
          });
        }}>{pending ? "Đang lưu…" : "Lưu quyền theo nhóm"}</Button>
      </DialogContent>
    </Dialog>
  );
}
