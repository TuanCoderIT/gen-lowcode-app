"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Loader2, Plus } from "lucide-react";
import type { EntitySpec, FieldSpec } from "@/lib/schemas/appSpecSchema";
import { createRecord, getRecords } from "@/server/actions/runtimeActions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const LazyDynamicForm = dynamic(
  () => import("@/components/dynamic/DynamicForm").then((mod) => mod.DynamicForm),
  { ssr: false }
);

interface RelationSelectProps {
  appId: string;
  entityName?: string;
  fieldName?: string;
  targetEntity: string;
  targetDisplayName?: string;
  targetFields?: FieldSpec[];
  entities?: EntitySpec[];
  displayField: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

type RelationOption = {
  id: string;
  label: string;
};

export const RelationSelect: React.FC<RelationSelectProps> = ({
  appId,
  targetEntity,
  targetDisplayName,
  targetFields,
  entities,
  displayField,
  value,
  onChange,
  placeholder = "-- Chọn liên kết --",
  disabled = false,
}) => {
  const [options, setOptions] = useState<RelationOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickCreateError, setQuickCreateError] = useState<string | null>(null);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await getRecords(appId, targetEntity);

    if (!result.success || !result.data) {
      setOptions([]);
      setError(result.error || "Không thể tải danh sách liên kết");
      setLoading(false);
      return;
    }

    setOptions(
      result.data.map((record) => ({
        id: record.id,
        label: String(record.data[displayField] ?? record.id),
      }))
    );
    setLoading(false);
  }, [appId, displayField, targetEntity]);

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  const canQuickCreate = Boolean(
    appId && targetFields && targetFields.length > 0 && !disabled
  );

  const handleQuickCreate = async (data: Record<string, unknown>) => {
    setQuickCreateError(null);
    const res = await createRecord(appId, targetEntity, data);
    if (!res.success || !res.id) {
      setQuickCreateError(res.error || "Không thể tạo bản ghi liên kết");
      return;
    }

    await loadOptions();
    onChange(res.id);
    setQuickCreateOpen(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <div className="flex-1">
          <Select
            value={value || ""}
            onValueChange={onChange}
            disabled={disabled || loading}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={loading ? "Đang tải danh sách..." : placeholder}
              />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {canQuickCreate && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setQuickCreateError(null);
              setQuickCreateOpen(true);
            }}
            className="h-9 shrink-0 px-2.5 text-xs"
            title={`Tạo nhanh ${targetDisplayName || targetEntity}`}
          >
            <Plus className="mr-1 h-3.5 w-3.5" />
            Tạo nhanh
          </Button>
        )}
      </div>

      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!loading && !error && options.length === 0 && (
        <p className="text-xs text-slate-500">
          Chưa có dữ liệu ở bảng {targetDisplayName || targetEntity}.
          {canQuickCreate ? ' Bấm "+ Tạo nhanh" để thêm ngay.' : ""}
        </p>
      )}

      {canQuickCreate && (
        <Dialog open={quickCreateOpen} onOpenChange={setQuickCreateOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Tạo nhanh {targetDisplayName || targetEntity}
              </DialogTitle>
            </DialogHeader>
            {quickCreateError && (
              <p className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-600">
                {quickCreateError}
              </p>
            )}
            <LazyDynamicForm
              appId={appId}
              entities={entities}
              fields={targetFields || []}
              onSubmit={handleQuickCreate}
              submitText={`Lưu ${targetDisplayName || targetEntity}`}
              onCancel={() => setQuickCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
