"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import { Check, Download, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FieldSpec,
  SavedView,
  SavedViewsConfig,
  ViewMode,
} from "@/lib/schemas/appSpecSchema";
import {
  deleteSavedViewAction,
  saveSavedViewAction,
  setDefaultSavedViewAction,
} from "@/server/actions/savedViewActions";
import {
  downloadRecordsAsCsv,
  downloadRecordsAsJson,
} from "@/lib/utils/exportRecords";
import { TableRecord } from "@/components/dynamic/DynamicTable";

interface SavedViewsBarProps {
  appId: string;
  entityName: string;
  records: TableRecord[];
  fields?: FieldSpec[];
  currentFilter: string;
  currentSort: SavedView["sort"];
  currentViewMode: ViewMode;
  savedViews?: SavedViewsConfig;
  onSelectView: (view: SavedView) => void;
  onSavedViewsChange?: (savedViews: SavedViewsConfig) => void;
}

const emptySavedViews: SavedViewsConfig = {
  defaultView: "table",
  items: [],
};

const viewModeLabels: Record<ViewMode, string> = {
  table: "Bảng dữ liệu",
  dashboard: "Thống kê",
  kanban: "Kanban",
};

function createViewId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `view_${Date.now().toString(36)}`;
}

export const SavedViewsBar: React.FC<SavedViewsBarProps> = ({
  appId,
  entityName,
  records,
  fields = [],
  currentFilter,
  currentSort,
  currentViewMode,
  savedViews,
  onSelectView,
  onSavedViewsChange,
}) => {
  const [localSavedViews, setLocalSavedViews] = useState<SavedViewsConfig>(
    savedViews ?? emptySavedViews
  );
  const [viewName, setViewName] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setLocalSavedViews(savedViews ?? emptySavedViews);
  }, [savedViews]);

  const entityViews = useMemo(
    () =>
      localSavedViews.items.filter((view) => view.entityName === entityName),
    [entityName, localSavedViews.items]
  );

  const applySavedViews = (next: SavedViewsConfig) => {
    setLocalSavedViews(next);
    onSavedViewsChange?.(next);
  };

  const handleSave = () => {
    const name = viewName.trim();
    if (!name) {
      setMessage("Vui lòng nhập tên chế độ xem.");
      return;
    }

    const view: SavedView = {
      viewId: createViewId(),
      name,
      entityName,
      filter: currentFilter,
      sort: currentSort,
      viewMode: currentViewMode,
    };

    setMessage(null);
    startTransition(async () => {
      const result = await saveSavedViewAction(appId, view, makeDefault);
      if (!result.success || !result.savedViews) {
        setMessage(result.error || "Không thể lưu chế độ xem.");
        return;
      }
      applySavedViews(result.savedViews);
      setViewName("");
      setMakeDefault(false);
      setMessage("Đã lưu chế độ xem.");
    });
  };

  const handleDelete = (viewId: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await deleteSavedViewAction(appId, viewId);
      if (!result.success || !result.savedViews) {
        setMessage(result.error || "Không thể xóa chế độ xem.");
        return;
      }
      applySavedViews(result.savedViews);
      setMessage("Đã xóa chế độ xem.");
    });
  };

  const handleSetDefault = (view: SavedView) => {
    startTransition(async () => {
      const result = await setDefaultSavedViewAction(appId, view.viewMode);
      if (!result.success || !result.savedViews) {
        setMessage(result.error || "Không thể đặt chế độ xem mặc định.");
        return;
      }
      applySavedViews(result.savedViews);
      setMessage(
        `Đã đặt chế độ ${viewModeLabels[view.viewMode]} làm mặc định.`
      );
    });
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
          <Input
            value={viewName}
            onChange={(event) => setViewName(event.target.value)}
            placeholder="Tên chế độ xem"
            className="h-8 text-xs shadow-none"
            disabled={isPending}
          />
          <label className="inline-flex shrink-0 items-center gap-2 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={makeDefault}
              onChange={(event) => setMakeDefault(event.target.checked)}
              disabled={isPending}
              className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
            />
            Đặt làm mặc định
          </label>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isPending || !viewName.trim()}
            className="h-8 bg-slate-900 text-xs text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            <Save className="h-3.5 w-3.5" />
            Lưu chế độ xem
          </Button>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <select
            aria-label="Chọn chế độ xem đã lưu"
            defaultValue=""
            onChange={(event) => {
              const view = entityViews.find(
                (item) => item.viewId === event.target.value
              );
              if (view) onSelectView(view);
              event.currentTarget.value = "";
            }}
            className="h-8 max-w-48 rounded-md border border-slate-200/80 bg-white px-2 text-xs text-slate-600 shadow-none outline-none focus:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="">Mở chế độ xem đã lưu</option>
            {entityViews.map((view) => (
              <option key={view.viewId} value={view.viewId}>
                {view.name}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              downloadRecordsAsCsv(
                records,
                fields,
                `${entityName.toLowerCase()}-du-lieu.csv`
              )
            }
            className="h-8 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              downloadRecordsAsJson(
                records,
                `${entityName.toLowerCase()}-du-lieu.json`
              )
            }
            className="h-8 text-xs"
          >
            Xuất JSON
          </Button>
        </div>
      </div>

      {entityViews.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
          {entityViews.map((view) => (
            <div
              key={view.viewId}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <button
                type="button"
                onClick={() => onSelectView(view)}
                className="font-medium hover:text-blue-600"
              >
                {view.name}
              </button>
              {localSavedViews.defaultView === view.viewMode ? (
                <Check className="h-3 w-3 text-emerald-600" aria-label="Mặc định" />
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetDefault(view)}
                  className="text-slate-400 hover:text-blue-600"
                  title="Đặt làm mặc định"
                >
                  ☆
                </button>
              )}
              <button
                type="button"
                onClick={() => handleDelete(view.viewId)}
                className="text-slate-400 hover:text-rose-600"
                title="Xóa chế độ xem"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {message && <p className="text-xs text-slate-500">{message}</p>}
    </div>
  );
};
