"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, QrCode } from "lucide-react";
import { FieldSpec } from "@/lib/schemas/appSpecSchema";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface VietQRValue {
  bankId: string;
  accountNo: string;
  accountName?: string;
  amount: number;
  addInfo?: string;
  qrUrl: string;
}

interface VietQRInputProps {
  id?: string;
  field: FieldSpec;
  value?: unknown;
  watchedValues?: Record<string, unknown>;
  onChange: (value: VietQRValue | string) => void;
  disabled?: boolean;
}

const POPULAR_BANKS = [
  { code: "MB", name: "MB Bank (Quân Đội)" },
  { code: "VCB", name: "Vietcombank" },
  { code: "TCB", name: "Techcombank" },
  { code: "ACB", name: "ACB" },
  { code: "BIDV", name: "BIDV" },
  { code: "CTG", name: "VietinBank" },
  { code: "VPB", name: "VPBank" },
  { code: "TPB", name: "TPBank" },
  { code: "STB", name: "Sacombank" },
  { code: "VIB", name: "VIB" },
  { code: "HDB", name: "HDBank" },
  { code: "OCB", name: "OCB" },
];

function parseInitialValue(
  value: unknown,
  config?: FieldSpec["vietqrConfig"]
): Partial<VietQRValue> {
  if (value && typeof value === "object") {
    return value as Partial<VietQRValue>;
  }
  if (typeof value === "string" && value.trim().startsWith("{")) {
    try {
      return JSON.parse(value) as Partial<VietQRValue>;
    } catch {
      // ignore invalid JSON
    }
  }
  return {
    bankId: config?.bankId || "MB",
    accountNo: config?.accountNo || "",
    accountName: config?.accountName || "",
  };
}

function parseNumericAmount(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.max(0, Math.round(raw));
  if (typeof raw === "string") {
    const cleaned = Number(raw.replace(/[^\d.-]/g, ""));
    if (Number.isFinite(cleaned)) return Math.max(0, Math.round(cleaned));
  }
  return 0;
}

export const VietQRInput: React.FC<VietQRInputProps> = ({
  id,
  field,
  value,
  watchedValues,
  onChange,
  disabled = false,
}) => {
  const initial = useMemo(
    () => parseInitialValue(value, field.vietqrConfig),
    [value, field.vietqrConfig]
  );

  const [bankId, setBankId] = useState(
    initial.bankId || field.vietqrConfig?.bankId || "MB"
  );
  const [accountNo, setAccountNo] = useState(
    initial.accountNo || field.vietqrConfig?.accountNo || ""
  );
  const [accountName, setAccountName] = useState(
    initial.accountName || field.vietqrConfig?.accountName || ""
  );
  const [manualAmount, setManualAmount] = useState<number>(initial.amount || 0);
  const [manualAddInfo, setManualAddInfo] = useState<string>(
    initial.addInfo || ""
  );
  const [copied, setCopied] = useState(false);

  const linkedAmount = useMemo(() => {
    const amountField = field.vietqrConfig?.amountField;
    if (amountField && watchedValues) {
      return parseNumericAmount(watchedValues[amountField]);
    }
    return null;
  }, [field.vietqrConfig?.amountField, watchedValues]);

  const linkedAddInfo = useMemo(() => {
    const descField = field.vietqrConfig?.descriptionField;
    if (descField && watchedValues && watchedValues[descField]) {
      return String(watchedValues[descField]);
    }
    return null;
  }, [field.vietqrConfig?.descriptionField, watchedValues]);

  const effectiveAmount = linkedAmount !== null ? linkedAmount : manualAmount;
  const effectiveAddInfo = linkedAddInfo !== null ? linkedAddInfo : manualAddInfo;

  const qrUrl = useMemo(() => {
    const cleanBank = bankId.trim();
    const cleanAccount = accountNo.replace(/\s+/g, "");
    if (!cleanBank || !cleanAccount) return "";

    const params = new URLSearchParams();
    if (effectiveAmount > 0) params.set("amount", String(effectiveAmount));
    if (effectiveAddInfo.trim()) params.set("addInfo", effectiveAddInfo.trim());
    if (accountName.trim()) params.set("accountName", accountName.trim());
    const query = params.toString();
    return `https://img.vietqr.io/image/${encodeURIComponent(cleanBank)}-${encodeURIComponent(cleanAccount)}-compact2.png${query ? `?${query}` : ""}`;
  }, [bankId, accountNo, accountName, effectiveAmount, effectiveAddInfo]);

  useEffect(() => {
    if (!accountNo.trim()) return;
    const payload: VietQRValue = {
      bankId,
      accountNo: accountNo.trim(),
      accountName: accountName.trim() || undefined,
      amount: effectiveAmount,
      addInfo: effectiveAddInfo.trim() || undefined,
      qrUrl,
    };
    onChange(payload);
    // Chỉ sync khi thông tin QR thay đổi thực sự
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankId, accountNo, accountName, effectiveAmount, effectiveAddInfo, qrUrl]);

  const handleCopyAccount = async () => {
    if (!accountNo) return;
    try {
      await navigator.clipboard.writeText(accountNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div
      id={id}
      className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Select
          value={bankId}
          onValueChange={setBankId}
          disabled={disabled}
        >
          <SelectTrigger className="h-9 bg-white text-xs dark:bg-slate-900">
            <SelectValue placeholder="Chọn ngân hàng" />
          </SelectTrigger>
          <SelectContent>
            {POPULAR_BANKS.map((bank) => (
              <SelectItem key={bank.code} value={bank.code}>
                {bank.code} — {bank.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex gap-1.5">
          <Input
            value={accountNo}
            onChange={(e) => setAccountNo(e.target.value)}
            placeholder="Số tài khoản nhận"
            disabled={disabled}
            className="h-9 bg-white text-xs dark:bg-slate-900"
          />
          {accountNo && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleCopyAccount}
              className="h-9 w-9 shrink-0"
              title="Sao chép số tài khoản"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
        </div>

        <Input
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          placeholder="Tên chủ tài khoản (không bắt buộc)"
          disabled={disabled}
          className="h-9 bg-white text-xs dark:bg-slate-900"
        />

        <Input
          type="number"
          min={0}
          value={effectiveAmount || ""}
          onChange={(e) => setManualAmount(parseNumericAmount(e.target.value))}
          placeholder="Số tiền (VNĐ)"
          disabled={disabled || linkedAmount !== null}
          className="h-9 bg-white text-xs dark:bg-slate-900"
        />
      </div>

      <Input
        value={effectiveAddInfo}
        onChange={(e) => setManualAddInfo(e.target.value)}
        placeholder="Nội dung chuyển khoản (VD: Thanh toan don hang)"
        disabled={disabled || linkedAddInfo !== null}
        className="h-9 bg-white text-xs dark:bg-slate-900"
      />

      {qrUrl ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrUrl}
            alt={`Mã VietQR ${bankId} - ${accountNo}`}
            className="h-48 w-auto rounded object-contain"
          />
          <p className="text-center text-[11px] text-slate-500">
            Quét bằng ứng dụng ngân hàng để chuyển khoản nhanh NAPAS 247
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white py-5 text-xs text-slate-400 dark:border-slate-700 dark:bg-slate-900">
          <QrCode className="h-4 w-4" />
          <span>Nhập số tài khoản để tự động sinh mã VietQR</span>
        </div>
      )}
    </div>
  );
};

