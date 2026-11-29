"use client";

import React, { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getPublicFormSettingsAction,
  savePublicFormSettingsAction,
  type PublicFormSettings,
} from "@/server/actions/publicFormActions";

export const PublicFieldSettings: React.FC<{ appId: string }> = ({ appId }) => {
  const [settings, setSettings] = useState<PublicFormSettings | null>(null);
  const [entityName, setEntityName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [isEnabled, setIsEnabled] = useState(false);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const publicNames = (data: PublicFormSettings, name: string) =>
    data.entities
      .find((entity) => entity.entityName === name)
      ?.fields.filter((field) => field.isPublic)
      .map((field) => field.fieldName) ?? [];

  useEffect(() => {
    getPublicFormSettingsAction(appId).then((result) => {
      if (!result.success || !result.settings) {
        setMessage(result.error ?? "Không thể đọc cấu hình chia sẻ.");
        return;
      }
      setSettings(result.settings);
      setEntityName(result.settings.entityName);
      setSelected(publicNames(result.settings, result.settings.entityName));
      setIsEnabled(result.settings.isEnabled);
    });
  }, [appId]);

  if (!settings) {
    return <p className="text-xs text-slate-500">{message || "Đang tải cấu hình..."}</p>;
  }

  const entity = settings.entities.find((item) => item.entityName === entityName);

  const save = (nextEnabled: boolean) => {
    startTransition(async () => {
      const result = await savePublicFormSettingsAction(appId, entityName, selected, nextEnabled);
      if (!result.success) {
        setMessage(result.error ?? "Không thể lưu cấu hình.");
        return;
      }
      setIsEnabled(nextEnabled);
      setMessage(nextEnabled ? "Biểu mẫu công khai đã được bật." : "Biểu mẫu công khai đã tắt.");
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
        }}
        className="h-9 w-full rounded-md border border-slate-200/80 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
      >
        {settings.entities.map((item) => (
          <option key={item.entityName} value={item.entityName}>
            {item.displayName}
          </option>
        ))}
      </select>

      <ul className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-slate-200/80 p-3 dark:border-slate-800">
        {entity?.fields.map((field) => (
          <li key={field.fieldName}>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={selected.includes(field.fieldName)}
                onCheckedChange={(checked) =>
                  setSelected((current) =>
                    checked === true
                      ? [...current, field.fieldName]
                      : current.filter((name) => name !== field.fieldName)
                  )
                }
              />
              {field.label}
              {field.required && <span className="text-xs text-rose-500">(bắt buộc)</span>}
            </label>
          </li>
        ))}
      </ul>

      {message && <p className="text-xs text-slate-600 dark:text-slate-300">{message}</p>}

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
