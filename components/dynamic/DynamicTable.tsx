"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  ColumnDef,
  OnChangeFn,
  SortingState,
  RowSelectionState,
} from "@tanstack/react-table";
import { FieldSpec, LocaleConfig } from "@/lib/schemas/appSpecSchema";
import {
  formatCurrency,
  formatDate,
  formatNumber,
} from "@/lib/utils/formatLocale";
import { getRecords } from "@/server/actions/runtimeActions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowUpDown,
  Search,
  Trash2,
  Edit,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

export interface TableRecord {
  id: string;
  [key: string]: unknown;
}
type BatchResult = { success: boolean; error?: string; results?: { id: string; success: boolean; error?: string }[] };

interface DynamicTableProps {
  appId?: string;
  locale?: LocaleConfig;
  fields: FieldSpec[];
  data: TableRecord[];
  onEdit?: (record: TableRecord) => void;
  onDelete?: (id: string) => Promise<void> | void;
  renderRecordActions?: (record: TableRecord) => React.ReactNode;
  printHref?: (record: TableRecord) => string;
  batchActions?: { id: string; label: string }[];
  onRunBatch?: (id: string, records: TableRecord[]) => Promise<BatchResult>;
  loading?: boolean;
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  globalFilter?: string;
  onGlobalFilterChange?: OnChangeFn<string>;
}

export const DynamicTable: React.FC<DynamicTableProps> = ({
  appId,
  locale,
  fields,
  data,
  onEdit,
  onDelete,
  renderRecordActions,
  printHref,
  batchActions,
  onRunBatch,
  loading: externalLoading,
  sorting: controlledSorting,
  onSortingChange: onControlledSortingChange,
  globalFilter: controlledGlobalFilter,
  onGlobalFilterChange: onControlledGlobalFilterChange,
}) => {
  const [internalSorting, setInternalSorting] = useState<SortingState>([]);
  const [internalGlobalFilter, setInternalGlobalFilter] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [batchId, setBatchId] = useState("");
  const [batchResult, setBatchResult] = useState<BatchResult>();
  const [batchFilterField, setBatchFilterField] = useState("");
  const [batchFilterValue, setBatchFilterValue] = useState("");
  const hasBatch = Boolean(batchActions?.length && onRunBatch);

  const loading = externalLoading || isPending;
  const sorting = controlledSorting ?? internalSorting;
  const globalFilter = controlledGlobalFilter ?? internalGlobalFilter;
  const batchFilters = useMemo(() => hasBatch && batchFilterField && batchFilterValue
    ? [{ id: batchFilterField, value: batchFilterValue }] : [], [hasBatch, batchFilterField, batchFilterValue]);

  const updateSorting: OnChangeFn<SortingState> = (updater) => {
    const nextSorting =
      typeof updater === "function" ? updater(sorting) : updater;
    if (onControlledSortingChange) {
      onControlledSortingChange(nextSorting);
    } else {
      setInternalSorting(nextSorting);
    }
  };

  const updateGlobalFilter: OnChangeFn<string> = (updater) => {
    const nextFilter =
      typeof updater === "function" ? updater(globalFilter) : updater;
    if (onControlledGlobalFilterChange) {
      onControlledGlobalFilterChange(nextFilter);
    } else {
      setInternalGlobalFilter(nextFilter);
    }
  };

  // Filter fields that should be displayed in table (and deduplicate by fieldName)
  const tableFields = useMemo(() => {
    const seen = new Set<string>();
    return fields.filter((f) => {
      if (f.displayInTable === false || seen.has(f.fieldName)) return false;
      seen.add(f.fieldName);
      return true;
    });
  }, [fields]);

  const relationFields = useMemo(
    () => tableFields.filter((field) => field.relation),
    [tableFields]
  );
  const [relationLabels, setRelationLabels] = useState<
    Record<string, Record<string, string>>
  >({});

  useEffect(() => {
    let cancelled = false;

    const loadRelations = async () => {
      if (!appId || relationFields.length === 0) {
        setRelationLabels({});
        return;
      }

      const entries = await Promise.all(
        relationFields.map(async (field) => {
          if (!field.relation) return [field.fieldName, {}] as const;
          const result = await getRecords(appId, field.relation.targetEntity);
          if (!result.success || !result.data) {
            return [field.fieldName, {}] as const;
          }

          const labels = Object.fromEntries(
            result.data.map((record) => [
              record.id,
              String(record.data[field.relation!.displayField] ?? record.id),
            ])
          );
          return [field.fieldName, labels] as const;
        })
      );

      if (!cancelled) {
        setRelationLabels(Object.fromEntries(entries));
      }
    };

    void loadRelations();
    return () => {
      cancelled = true;
    };
  }, [appId, relationFields]);

  const columns = useMemo<ColumnDef<TableRecord>[]>(() => {
    const cols: ColumnDef<TableRecord>[] = tableFields.map((field) => ({
      id: field.fieldName,
      accessorFn: (row) => row[field.fieldName],
      filterFn: field.relation ? (row, columnId, value) => row.getValue(columnId) === value : undefined,
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8 text-xs font-semibold uppercase tracking-wider"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {field.label}
          <ArrowUpDown className="ml-1 h-3.5 w-3.5" />
        </Button>
      ),
      cell: ({ getValue }) => {
        const value = getValue();
        if (field.dataType === "line_items") return Array.isArray(value) && value.length ? `${value.length} dòng` : "—";
        if (value === null || value === undefined || value === "") {
          return <span className="italic text-slate-400">-</span>;
        }

        if (field.relation) {
          return (
            <span>
              {relationLabels[field.fieldName]?.[String(value)] ?? String(value)}
            </span>
          );
        }

        // Format dates
        if (field.component === "DatePicker" || field.dataType === "date") {
          try {
            const d = new Date(value as string);
            if (!isNaN(d.getTime())) {
              return <span>{formatDate(d, locale)}</span>;
            }
          } catch {
            return <span>{String(value)}</span>;
          }
        }

        // Format booleans
        if (field.component === "Checkbox" || field.dataType === "boolean") {
          return (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                value
                  ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {value ? "Có" : "Không"}
            </span>
          );
        }

        // Format select options
        if (field.component === "Select" && field.options) {
          const opt = field.options.find((o) => o.value === value);
          if (opt) {
            return (
              <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                {opt.label}
              </span>
            );
          }
        }

        // Format SignaturePad
        if (field.component === "SignaturePad" || field.dataType === "signature") {
          if (typeof value === "string" && value.startsWith("data:image/")) {
            return (
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={value}
                  alt={field.label}
                  className="h-8 w-20 rounded border border-slate-200 bg-white object-contain p-0.5"
                />
              </div>
            );
          }
          return <span className="text-xs text-slate-400">Chưa ký</span>;
        }

        // Format LocationPicker
        if (field.component === "LocationPicker" || field.dataType === "location") {
          const loc =
            typeof value === "object" && value !== null
              ? (value as { lat?: number; lng?: number; address?: string })
              : null;
          if (loc && typeof loc.lat === "number" && typeof loc.lng === "number") {
            const label = loc.address || `${loc.lat}, ${loc.lng}`;
            return (
              <a
                href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=16/${loc.lat}/${loc.lng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-[220px] truncate text-xs text-blue-600 hover:underline"
                title={label}
              >
                📍 {label}
              </a>
            );
          }
          return <span className="max-w-[220px] truncate">{String(value)}</span>;
        }

        // Format VietQRInput
        if (field.component === "VietQRInput" || field.dataType === "vietqr") {
          const qr =
            typeof value === "object" && value !== null
              ? (value as { bankId?: string; accountNo?: string; amount?: number; qrUrl?: string })
              : null;
          if (qr && qr.bankId && qr.accountNo) {
            const summary = `${qr.bankId} • ${qr.accountNo}${
              qr.amount ? ` (${formatCurrency(qr.amount, locale)})` : ""
            }`;
            return qr.qrUrl ? (
              <a
                href={qr.qrUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 hover:underline dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                QR: {summary}
              </a>
            ) : (
              <span className="text-xs font-medium">{summary}</span>
            );
          }
          return <span className="text-xs text-slate-500">{String(value)}</span>;
        }

        // Format numbers
        if (field.component === "NumberInput" || field.dataType === "number" || field.dataType === "currency") {
          const num = Number(value);
          if (!isNaN(num)) {
            return (
              <span className="font-mono">
                {field.component === "CurrencyInput" || field.dataType === "currency"
                  ? formatCurrency(num, locale)
                  : formatNumber(num, locale)}
              </span>
            );
          }
        }

        return <span>{String(value)}</span>;
      },
    }));

    if (hasBatch) {
      cols.unshift({
        id: "selection", enableSorting: false, enableGlobalFilter: false,
        header: ({ table }) => <Checkbox aria-label="Chọn các dòng trên trang" disabled={loading}
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() ? "indeterminate" : false)}
          onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked === true)} />,
        cell: ({ row }) => <Checkbox aria-label={`Chọn dòng ${row.index + 1}`} disabled={loading}
          checked={row.getIsSelected()} onCheckedChange={(checked) => row.toggleSelected(checked === true)} />,
      });
    }
    // Action Column (Edit / Delete)
    if (onEdit || onDelete || renderRecordActions || printHref) {
      cols.push({
        id: "actions",
        header: () => (
          <div className="text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
            Thao tác
          </div>
        ),
        cell: ({ row }) => {
          const record = row.original;
          const isDeletingThis = deletingId === record.id;

          return (
            <div className="flex items-center justify-end gap-1">
              {renderRecordActions?.(record)}
              {printHref && <Button asChild size="sm" variant="outline">
                <Link href={printHref(record)} target="_blank" rel="noopener" prefetch={false}>In</Link>
              </Button>}
              {onEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-500 hover:text-blue-600"
                  onClick={() => onEdit(record)}
                  title="Chỉnh sửa"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-500 hover:text-rose-600"
                  disabled={isDeletingThis || loading}
                  onClick={() => {
                    if (
                      window.confirm("Bạn có chắc chắn muốn xóa bản ghi này?")
                    ) {
                      setDeletingId(record.id);
                      startTransition(async () => {
                        try {
                          await onDelete(record.id);
                        } finally {
                          setDeletingId(null);
                        }
                      });
                    }
                  }}
                  title="Xóa bản ghi"
                >
                  {isDeletingThis ? (
                    <Loader2 className="h-4 w-4 animate-spin text-red-600" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              )}
            </div>
          );
        },
      });
    }

    return cols;
  }, [tableFields, onEdit, onDelete, renderRecordActions, printHref, deletingId, loading, relationLabels, locale, hasBatch]);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
      rowSelection: selection,
      columnFilters: batchFilters,
    },
    onSortingChange: updateSorting,
    onGlobalFilterChange: updateGlobalFilter,
    onRowSelectionChange: setSelection,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });
  const chosen = hasBatch ? table.getFilteredSelectedRowModel().rows : [];
  const filtered = hasBatch ? table.getFilteredRowModel().rows : [];
  const activeBatch = batchActions?.find((action) => action.id === batchId)?.id ?? "";
  const labelField = tableFields.find((field) => field.dataType === "string" && !field.relation && !field.options?.length);
  const batchErrors = batchResult?.results?.filter((item) => !item.success) ?? [];
  const batchRelation = relationFields.find((field) => field.fieldName === batchFilterField)?.relation;
  const relationValues = batchRelation ? [...new Set(data.flatMap((row) => {
    const value = row[batchFilterField];
    return typeof value === "string" && value ? [value] : [];
  }))] : [];

  return (
    <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Header Search & Stats */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Tìm kiếm dữ liệu..."
            value={globalFilter ?? ""}
            onChange={(e) => updateGlobalFilter(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <div className="self-end text-xs text-slate-500 sm:self-center">
          Tổng cộng:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {data.length}
          </span>{" "}
          bản ghi
        </div>
      </div>

      {hasBatch && <div className="space-y-2 rounded-lg border p-3">
        <div className="flex flex-wrap items-center gap-2">
          {relationFields.length > 0 && <select aria-label="Lọc theo liên kết" disabled={loading}
            className="h-8 rounded-md border bg-background px-2 text-sm" value={batchFilterField}
            onChange={(event) => { setBatchFilterField(event.target.value); setBatchFilterValue(""); setSelection({}); }}>
            <option value="">Lọc theo</option>
            {relationFields.map((field) => <option key={field.fieldName} value={field.fieldName}>{field.label}</option>)}
          </select>}
          {batchRelation && <select aria-label="Giá trị liên kết" disabled={loading}
            className="h-8 rounded-md border bg-background px-2 text-sm" value={batchFilterValue}
            onChange={(event) => { setBatchFilterValue(event.target.value); setSelection({}); }}>
            <option value="">Tất cả</option>
            {relationValues.map((value) => <option key={value} value={value}>{relationLabels[batchFilterField]?.[value] ?? value}</option>)}
          </select>}
          <span className="text-sm font-medium">Đã chọn {chosen.length} dòng</span>
          <Button type="button" size="sm" variant="outline" disabled={loading || filtered.length === 0 || filtered.length > 100}
            onClick={() => setSelection(Object.fromEntries(filtered.map((row) => [row.id, true])))}>Chọn các dòng đang lọc</Button>
          <Button type="button" size="sm" variant="ghost" disabled={loading || Object.keys(selection).length === 0}
            onClick={() => setSelection({})}>Bỏ chọn</Button>
          <select aria-label="Hành động hàng loạt" className="h-8 rounded-md border bg-background px-2 text-sm" disabled={loading}
            value={activeBatch} onChange={(event) => setBatchId(event.target.value)}>
            <option value="">Chọn hành động</option>
            {batchActions?.map((action) => <option key={action.id} value={action.id}>{action.label}</option>)}
          </select>
          <Button type="button" size="sm" disabled={loading || !activeBatch || chosen.length === 0 || chosen.length > 100}
            onClick={() => startTransition(async () => {
              if (!onRunBatch) return;
              setBatchResult(undefined);
              const result = await onRunBatch(activeBatch, chosen.map((row) => row.original));
              setBatchResult(result);
              if (result.results) setSelection(Object.fromEntries(result.results.filter((item) => !item.success).map((item) => [item.id, true])));
            })}>Thực hiện</Button>
        </div>
        {batchResult && <div role="status" className="space-y-1 text-sm">
          {!batchResult.success && <p className="text-destructive">{batchResult.error}</p>}
          {batchResult.results && <p>Thành công {batchResult.results.length - batchErrors.length}/{batchResult.results.length} dòng.</p>}
          {batchErrors.map((item) => <p className="text-destructive" key={item.id}>
            {String((labelField && data.find((row) => row.id === item.id)?.[labelField.fieldName]) || item.id)} · {item.error}
          </p>)}
        </div>}
      </div>}

      {/* Table Content */}
      <div className="overflow-hidden rounded-lg border border-slate-100 dark:border-slate-800">
        <Table>
          <TableHeader className="bg-slate-50/70 dark:bg-slate-800/50">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-32 text-center text-slate-500"
                >
                  Chưa có dữ liệu nào. Hãy thêm mới bản ghi đầu tiên!
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-slate-500">
            Trang {table.getState().pagination.pageIndex + 1} /{" "}
            {table.getPageCount()}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="h-8"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="h-8"
            >
              Sau
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

