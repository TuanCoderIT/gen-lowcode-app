"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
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

interface DynamicTableProps {
  appId?: string;
  locale?: LocaleConfig;
  fields: FieldSpec[];
  data: TableRecord[];
  onEdit?: (record: TableRecord) => void;
  onDelete?: (id: string) => Promise<void> | void;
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

  const loading = externalLoading || isPending;
  const sorting = controlledSorting ?? internalSorting;
  const globalFilter = controlledGlobalFilter ?? internalGlobalFilter;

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
        if (field.component === "NumberInput" || field.dataType === "number") {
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

    // Action Column (Edit / Delete)
    if (onEdit || onDelete) {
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
  }, [tableFields, onEdit, onDelete, deletingId, loading, relationLabels, locale]);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      globalFilter,
    },
    onSortingChange: updateSorting,
    onGlobalFilterChange: updateGlobalFilter,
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

