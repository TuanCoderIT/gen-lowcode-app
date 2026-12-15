"use client";

import React, { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getPublicFormSettingsAction,
  savePublicFormSettingsAction,
  type PublicFormSettings,
} from "@/server/actions/publicFormActions";

interface PublicFieldSettingsProps {
  appId: string;
  onStatusChange?: (enabled: boolean) => void;
}

export const PublicFieldSettings: React.FC<PublicFieldSettingsProps> = ({
  appId,
  onStatusChange,
}) => {
  const [settings, setSettings] = useState<PublicFormSettings | null>(null);
  const [entityName, setEntityName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [isEnabled, setIsEnabled] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  const publicNames = (data: PublicFormSettings, name: string) =>
    data.entities
      .find((entity) => entity.entityName === name)
      ?.fields.filter((field) => field.isPublic)
      .map((field) => field.fieldName) ?? [];

  useEffect(() => {
    getPublicFormSettingsAction(appId).then((result) => {
      if (!result.success || !result.settings) {
        setErrorMsg(result.error ?? "Không thể đọc cấu hình chia sẻ.");
        return;
      }
      setSettings(result.settings);
      setEntityName(result.settings.entityName);
      setSelected(publicNames(result.settings, result.settings.entityName));
      setIsEnabled(result.settings.isEnabled);
      onStatusChange?.(result.settings.isEnabled);
    });
  }, [appId, onStatusChange]);

  if (!settings) {
    return (
      <p className={`text-xs ${errorMsg ? "text-rose-600" : "text-slate-500"}`}>
        {errorMsg || "Đang tải cấu hình..."}
      </p>
    );
  }

  const entity = settings.entities.find((item) => item.entityName === entityName);

  const save = (nextEnabled: boolean) => {
    setMessage("");
    setErrorMsg("");
    startTransition(async () => {
      const result = await savePublicFormSettingsAction(appId, entityName, selected, nextEnabled);
      if (!result.success) {
        setErrorMsg(result.error ?? "Không thể lưu cấu hình.");
        return;
      }
      setIsEnabled(nextEnabled);
      onStatusChange?.(nextEnabled);
      setMessage(nextEnabled ? "Biểu mẫu công khai đã được bật và lưu." : "Biểu mẫu công khai đã tắt.");
    });
  };

  return (
    <div className="space-y-3">
      <p className="text-xs leading-5 text-slate-500">
        Trạng thái: <strong>{isEnabled ? "Đang mở" : "Đang tắt"}</strong>. Chỉ các trường được chọn
        dưới đây xuất hiện trên biểu mẫu công khai.
      </p>

      <select
        aria-label="Dữ liệu cần thu thập"
        value={entityName}
        onChange={(event) => {
          setEntityName(event.target.value);
          setSelected(publicNames(settings, event.target.value));
          setMessage("");
          setErrorMsg("");
        }}
        className="h-9 w-full rounded-md border border-slate-200/80 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
      >
        {settings.entities.map((item) => {
          const roleHint =
            item.publicRole === "intake"
              ? " (Khuyên dùng cho khách ngoài)"
              : item.publicRole === "internal"
                ? " (Bảng nội bộ)"
                : "";
          return (
            <option key={item.entityName} value={item.entityName}>
              {item.displayName}
              {roleHint}
            </option>
          );
        })}
      </select>

      {entity?.publicRole === "internal" && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          Đây là bảng dữ liệu nội bộ. Chỉ bật chia sẻ nếu bạn thực sự muốn người bên ngoài tự nhập dữ liệu vào bảng này.
        </p>
      )}

      <ul className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-slate-200/80 p-3 dark:border-slate-800">
        {entity?.fields.map((field) => {
          const lockedRequired = field.required && !field.hasDefaultValue;
          return (
            <li key={field.fieldName}>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={selected.includes(field.fieldName)}
                  disabled={lockedRequired}
                  onCheckedChange={(checked) =>
                    setSelected((current) =>
                      checked === true
                        ? [...current, field.fieldName]
                        : current.filter((name) => name !== field.fieldName)
                    )
                  }
                />
                <span>{field.label}</span>
                {field.isInternalOnly && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Nội bộ
                  </span>
                )}
                {lockedRequired && <span className="text-xs text-rose-500">(bắt buộc)</span>}
                {field.required && field.hasDefaultValue && (
                  <span className="text-xs text-slate-400">(tự điền mặc định nếu ẩn)</span>
                )}
              </label>
            </li>
          );
        })}
      </ul>

      {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}
      {message && <p className="text-xs font-medium text-emerald-600">{message}</p>}

      <div className="flex gap-2">
        <Button type="button" className="flex-1" disabled={isPending} onClick={() => save(true)}>
          Xác nhận và bật chia sẻ
        </Button>
        <Button type="button" variant="outline" disabled={isPending || !isEnabled} onClick={() => save(false)}>
          Tắt
        </Button>
      </div>
    </div>
  );
};
