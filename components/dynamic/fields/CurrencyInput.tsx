"use client";

import React from "react";
import { Input } from "@/components/ui/input";

function parseCurrency(value: string) {
  const digits = value.replace(/[^\d-]/g, "");
  return digits ? Number(digits) : "";
}

function formatCurrency(value: unknown) {
  if (value === "" || value === null || value === undefined) return "";
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("vi-VN") : "";
}

interface CurrencyInputProps {
  value: unknown;
  onChange: (value: number | string) => void;
  onBlur?: () => void;
  name?: string;
  id?: string;
  placeholder?: string;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onChange,
  onBlur,
  name,
  id,
  placeholder = "Nhập số tiền",
}) => (
  <div className="relative">
    <Input
      id={id}
      name={name}
      inputMode="numeric"
      value={formatCurrency(value)}
      placeholder={placeholder}
      onChange={(event) => onChange(parseCurrency(event.target.value))}
      onBlur={onBlur}
      className="pr-10"
    />
    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400">
      ₫
    </span>
  </div>
);
