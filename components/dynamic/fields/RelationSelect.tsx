"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getRecords } from "@/server/actions/runtimeActions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RelationSelectProps {
  appId: string;
  entityName?: string;
  fieldName?: string;
  targetEntity: string;
  targetDisplayName?: string;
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
  displayField,
  value,
  onChange,
  placeholder = "-- Chọn liên kết --",
  disabled = false,
}) => {
  const [options, setOptions] = useState<RelationOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="space-y-1.5">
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
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!loading && !error && options.length === 0 && (
        <p className="text-xs text-slate-500">
          Chưa có dữ liệu ở bảng {targetDisplayName || targetEntity}.
        </p>
      )}
    </div>
  );
};
