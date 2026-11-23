"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AuditLogItem,
  getAuditLogsAction,
} from "@/server/actions/runtimeActions";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Bell,
  CheckCircle2,
  PlusCircle,
  Edit2,
  Trash2,
  Sparkles,
  FileSpreadsheet,
  Clock,
  Check,
} from "lucide-react";

interface NotificationBellProps {
  appId: string;
}

function formatRelativeTime(dateString: Date | string): string {
  const date = new Date(dateString);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSec < 60) return "Vừa xong";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getIconForAction(action: string) {
  switch (action) {
    case "CREATE_RECORD":
      return <PlusCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />;
    case "UPDATE_RECORD":
      return <Edit2 className="h-3.5 w-3.5 text-blue-500 shrink-0" />;
    case "DELETE_RECORD":
      return <Trash2 className="h-3.5 w-3.5 text-rose-500 shrink-0" />;
    case "REFINE_SCHEMA":
      return <Sparkles className="h-3.5 w-3.5 text-purple-500 shrink-0" />;
    case "IMPORT_RECORDS":
      return <FileSpreadsheet className="h-3.5 w-3.5 text-amber-500 shrink-0" />;
    default:
      return <CheckCircle2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />;
  }
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ appId }) => {
  const [notifications, setNotifications] = useState<AuditLogItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);

  const loadNotifications = useCallback(async () => {
    const res = await getAuditLogsAction(appId);
    if (res.success && res.data) {
      setNotifications(res.data.slice(0, 10));
      // Check if there are any logs within the last 2 hours
      const hasRecent = res.data.some(
        (log) => Date.now() - new Date(log.createdAt).getTime() < 2 * 3600 * 1000
      );
      setHasUnread(hasRecent);
    }
  }, [appId]);

  useEffect(() => {
    loadNotifications();
    // Poll every 30 seconds for background notifications
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      setHasUnread(false);
      loadNotifications();
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Thông báo"
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          title="Thông báo biến động dữ liệu"
        >
          <Bell className="h-4 w-4" />
          {hasUnread && (
            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 p-0 shadow-lg border-slate-200/90 dark:border-slate-800"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <Bell className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Thông báo hệ thống
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setHasUnread(false)}
            className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <Check className="h-3 w-3" />
            Đã đọc
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Chưa có thông báo biến động nào
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 p-3 text-xs transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                {getIconForAction(item.action)}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 dark:text-slate-200 line-clamp-2">
                    {item.summary}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                    {item.targetEntity && (
                      <span className="rounded bg-slate-100 px-1 py-0.2 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {item.targetEntity}
                      </span>
                    )}
                    <span className="flex items-center gap-0.5">
                      <Clock className="h-2.5 w-2.5" />
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-100 p-2 text-center dark:border-slate-800">
          <span className="text-[11px] text-slate-400">
            Tự động đồng bộ với Webhook & Audit Trail
          </span>
        </div>
      </PopoverContent>
    </Popover>
  );
};
