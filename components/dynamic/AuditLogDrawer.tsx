"use client";

import { RestoreSpecButton } from "@/components/dynamic/RestoreSpecButton";

import React, { useEffect, useState, useTransition } from "react";
import {
  AuditLogItem,
  getAuditLogsAction,
} from "@/server/actions/runtimeActions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  History,
  RotateCcw,
  PlusCircle,
  Edit2,
  Trash2,
  Sparkles,
  FileSpreadsheet,
  Activity,
  User,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface AuditLogDrawerProps {
  appId: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const ACTION_CONFIGS: Record<
  string,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
  }
> = {
  CREATE_RECORD: {
    label: "Tạo mới",
    icon: PlusCircle,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  },
  UPDATE_RECORD: {
    label: "Cập nhật",
    icon: Edit2,
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800",
  },
  DELETE_RECORD: {
    label: "Xóa",
    icon: Trash2,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
  },
  REFINE_SCHEMA: {
    label: "Sửa Schema AI",
    icon: Sparkles,
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800",
  },
  IMPORT_RECORDS: {
    label: "Nhập file",
    icon: FileSpreadsheet,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
};

export const AuditLogDrawer: React.FC<AuditLogDrawerProps> = ({
  appId,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const fetchLogs = () => {
    startTransition(async () => {
      const res = await getAuditLogsAction(appId);
      if (res.success && res.data) {
        setLogs(res.data);
      }
    });
  };

  const handleOpen = (nextOpen: boolean) => {
    if (setControlledOpen) setControlledOpen(nextOpen);
    else setInternalOpen(nextOpen);
  };

  // Tải nhật ký cả khi ngăn được mở từ bên ngoài (prop open), không chỉ qua handleOpen.
  useEffect(() => {
    if (isOpen) fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, appId]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <>
      {trigger !== null && (
        trigger ? (
          <span onClick={() => handleOpen(true)}>{trigger}</span>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleOpen(true)}
            className="h-8 border-slate-200/80 text-xs shadow-none dark:border-slate-700"
            title="Xem nhật ký thao tác và kiểm toán hệ thống"
          >
            <History className="h-3.5 w-3.5 mr-1" />
            Nhật ký hoạt động
          </Button>
        )
      )}

      <Dialog open={isOpen} onOpenChange={handleOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col p-6">
          <DialogHeader className="border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-center justify-between pr-6">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                  <Activity className="h-4 w-4" />
                </span>
                <div>
                  <DialogTitle className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Nhật ký kiểm toán (Audit Trail)
                  </DialogTitle>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Ghi lại các thao tác Tạo, Sửa, Xóa bản ghi và Cập nhật cấu trúc AI
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchLogs}
                disabled={isPending}
                className="h-7 text-xs"
              >
                <RotateCcw
                  className={`h-3 w-3 mr-1 ${isPending ? "animate-spin" : ""}`}
                />
                Làm mới
              </Button>
            </div>
          </DialogHeader>

          <RestoreSpecButton appId={appId} />

          {/* Log Items List */}
          <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
            {isPending && logs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Đang tải dữ liệu nhật ký...
              </div>
            ) : logs.length === 0 ? (
              <div className="py-12 text-center">
                <History className="h-8 w-8 text-slate-300 mx-auto mb-2 dark:text-slate-600" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Chưa có lịch sử thao tác nào
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Mọi hành động tạo, cập nhật hoặc xóa dữ liệu sẽ được lưu tự động tại đây.
                </p>
              </div>
            ) : (
              logs.map((log) => {
                const config =
                  ACTION_CONFIGS[log.action] || {
                    label: log.action,
                    icon: Activity,
                    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
                  };
                const Icon = config.icon;
                const isExpanded = expandedId === log.id;
                const formattedTime = new Date(log.createdAt).toLocaleString(
                  "vi-VN",
                  {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  }
                );

                return (
                  <div
                    key={log.id}
                    className="border border-slate-200/80 rounded-lg p-3 bg-white text-xs hover:border-slate-300 transition-colors dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-medium text-[11px] shrink-0 ${config.badgeClass}`}
                        >
                          <Icon className="h-3 w-3" />
                          {config.label}
                        </span>

                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-200">
                            {log.summary}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400">
                            {log.targetEntity && (
                              <span className="font-mono bg-slate-100 px-1.5 py-0.2 rounded text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {log.targetEntity}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {log.actorRole || "Admin"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formattedTime}
                            </span>
                          </div>
                        </div>
                      </div>

                      {log.details && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(log.id)}
                          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                          title="Xem chi tiết"
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {isExpanded && log.details && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <p className="text-[11px] text-slate-400 font-mono mb-1">
                          Chi tiết dữ liệu (Payload):
                        </p>
                        <pre className="max-h-40 overflow-auto bg-slate-950 text-slate-200 p-2 rounded text-[11px] font-mono leading-tight">
                          {(() => {
                            try {
                              return JSON.stringify(JSON.parse(log.details), null, 2);
                            } catch {
                              return log.details;
                            }
                          })()}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

