"use client";

import React from "react";
import { FieldSpec } from "@/lib/schemas/appSpecSchema";

interface MultiSelectProps {
  field: FieldSpec;
  value: unknown;
  onChange: (value: string[]) => void;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  field,
  value,
  onChange,
}) => {
  const selected = Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

  const toggle = (optionValue: string) => {
    onChange(
      selected.includes(optionValue)
        ? selected.filter((item) => item !== optionValue)
        : [...selected, optionValue]
    );
  };

  return (
    <div className="grid grid-cols-1 gap-2 rounded-md border border-slate-200/80 bg-white p-3 sm:grid-cols-2 dark:border-slate-700 dark:bg-slate-900">
      {field.options?.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
        >
          <input
            type="checkbox"
            checked={selected.includes(option.value)}
            onChange={() => toggle(option.value)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
          />
          {option.label}
        </label>
      ))}
      {!field.options?.length && (
        <p className="text-xs text-slate-400">Chưa có lựa chọn.</p>
      )}
    </div>
  );
};
