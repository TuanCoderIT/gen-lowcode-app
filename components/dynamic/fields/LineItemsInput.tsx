"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { FieldSpec } from "@/lib/schemas/appSpecSchema";
import { lineItemLimit, readLineItemSourceValue } from "@/lib/validation/documentFields";
import { getRecords } from "@/server/actions/runtimeActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Row = Record<string, unknown> & { id: string };
type Option = { id: string; label: string; copiedValues: Record<string, number | undefined> };

export function LineItemsInput({ appId, field, value, preview, onChange, disabled }: {
  appId?: string;
  field: FieldSpec;
  value: unknown;
  preview: unknown;
  onChange: (rows: Row[]) => void;
  disabled?: boolean;
}) {
  const [options, setOptions] = useState<Record<string, Option[]>>({});
  const columns = field.lineItems?.columns;
  useEffect(() => {
    if (!appId || !columns) return;
    let active = true;
    const linkedColumns = columns.filter((column) => column.relation);
    const requests = new Map<string, ReturnType<typeof getRecords>>();
    for (const { relation } of linkedColumns) {
      if (relation && !requests.has(relation.targetEntity)) requests.set(relation.targetEntity, getRecords(appId, relation.targetEntity));
    }
    void Promise.all(linkedColumns.map(async ({ fieldName, relation }) => {
      if (!relation) return [fieldName, []] as const;
      const response = await requests.get(relation.targetEntity);
      const destinations = columns.flatMap((column) => column.valueFrom?.relationColumn === fieldName
        ? [{ column, sourceField: column.valueFrom.sourceField }]
        : []);
      return [fieldName, (response?.data ?? []).map((row) => ({
        id: row.id, label: String(row.data[relation.displayField] ?? row.id),
        copiedValues: Object.fromEntries(destinations.map(({ column, sourceField }) => [
          column.fieldName, readLineItemSourceValue(column, row.data[sourceField]),
        ])),
      }))] as const;
    })).then((entries) => {
      if (active) setOptions(Object.fromEntries(entries));
    });
    return () => { active = false; };
  }, [appId, columns]);

  if (!columns) return null;
  const rows = Array.isArray(value) ? value as Row[] : [];
  const calculated = Array.isArray(preview) ? preview as Row[] : [];
  const computed = new Map(calculated.map((row) => [row.id, row]));
  const limit = lineItemLimit(field);
  return (
    <div className="space-y-2">
      <div className="rounded-md border">
        <Table aria-label={field.label}>
          <TableHeader><TableRow>
            {columns.map((column) => <TableHead key={column.fieldName}>{column.label}{column.required && " *"}</TableHead>)}
            <TableHead className="w-12"><span className="sr-only">Thao tác</span></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 && <TableRow><TableCell colSpan={columns.length + 1} className="text-center text-muted-foreground">Chưa có dòng nào.</TableCell></TableRow>}
            {rows.map((row, index) => (
              <TableRow key={row.id}>
                {columns.map((column) => {
                  const key = column.fieldName;
                  const label = `Dòng ${index + 1}, ${column.label}`;
                  const selected = typeof row[key] === "string" || typeof row[key] === "number" ? String(row[key]) : "";
                  const choices = options[key] ?? [];
                  const update = (next: string) => {
                    const choice = choices.find((option) => option.id === next);
                    const copiedValues = Object.fromEntries(columns.filter((item) => item.valueFrom?.relationColumn === key)
                      .map((item) => [item.fieldName, choice?.copiedValues[item.fieldName] ?? ""]));
                    onChange(rows.map((item) => item.id === row.id ? { ...item, [key]: next, ...copiedValues } : item));
                  };
                  return <TableCell key={key} className="min-w-28 p-2">
                    {column.formula ? <output aria-label={label}>{typeof computed.get(row.id)?.[key] === "number" ? Number(computed.get(row.id)?.[key]).toLocaleString("vi-VN", { maximumFractionDigits: 6 }) : "—"}</output>
                      : column.valueFrom ? <output aria-label={label}>
                        {selected !== "" ? Number(selected).toLocaleString("vi-VN", { maximumFractionDigits: 6 })
                          : row[column.valueFrom.relationColumn] ? "Chưa có giá trị hợp lệ" : "—"}
                      </output>
                      : column.relation ? <select aria-label={label} className="h-9 w-full rounded-md border bg-background px-2 text-sm" disabled={disabled} value={selected} onChange={(event) => update(event.target.value)}>
                        <option value="">Chọn {column.label.toLowerCase()}</option>
                        {selected && !choices.some((choice) => choice.id === selected) && <option value={selected}>{selected}</option>}
                        {choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.label}</option>)}
                      </select>
                        : <Input aria-label={label} value={selected} disabled={disabled}
                          type={column.dataType === "string" ? "text" : "number"} step="any"
                          min={column.min} max={column.max} onChange={(event) => update(event.target.value)} />}
                  </TableCell>;
                })}
                <TableCell className="p-2">
                  <Button type="button" variant="ghost" size="icon" aria-label={`Xóa dòng ${index + 1}`} disabled={disabled}
                    onClick={() => onChange(rows.filter((item) => item.id !== row.id))}><Trash2 /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Button type="button" size="sm" variant="outline" disabled={disabled || rows.length >= limit}
        onClick={() => onChange([...rows, { id: crypto.randomUUID() }])}><Plus /> Thêm dòng</Button>
    </div>
  );
}
