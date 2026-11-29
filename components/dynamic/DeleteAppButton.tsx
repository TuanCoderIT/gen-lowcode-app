"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteAppAction } from "@/server/actions/aiActions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";

interface DeleteAppDialogProps {
  appId: string;
  appName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirectOnSuccess?: string;
}

export const DeleteAppDialog: React.FC<DeleteAppDialogProps> = ({
  appId,
  appName,
  open,
  onOpenChange,
  redirectOnSuccess,
}) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleConfirmDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteAppAction(appId);
      if (res.success) {
        onOpenChange(false);
        if (redirectOnSuccess) {
          router.push(redirectOnSuccess);
        }
        router.refresh();
      } else {
        setError(res.error || "Không thể xóa ứng dụng.");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                Xác nhận xóa ứng dụng
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                Hành động này không thể hoàn tác.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3 py-2 text-sm text-slate-600 dark:text-slate-300">
          <p>
            Bạn có chắc chắn muốn xóa vĩnh viễn ứng dụng{" "}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {appName}
            </strong>{" "}
            (<span className="font-mono text-xs">{appId}</span>)?
          </p>
          <p className="rounded-lg border border-rose-200/80 bg-rose-50/80 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            Toàn bộ dữ liệu bản ghi, lịch sử thao tác và danh sách thành viên của
            ứng dụng này cũng sẽ bị xóa vĩnh viễn.
          </p>
          {error && (
            <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Hủy
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmDelete}
            disabled={isPending}
            className="bg-rose-600 hover:bg-rose-700 text-white"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                Đang xóa...
              </>
            ) : (
              <>
                <Trash2 className="mr-1.5 h-4 w-4" />
                Xóa vĩnh viễn
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface DeleteAppCardButtonProps {
  appId: string;
  appName: string;
}

export const DeleteAppCardButton: React.FC<DeleteAppCardButtonProps> = ({
  appId,
  appName,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        title={`Xóa ứng dụng ${appName}`}
        aria-label={`Xóa ứng dụng ${appName}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-slate-400 opacity-70 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 hover:opacity-100 group-hover:opacity-100 dark:hover:border-rose-900 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>

      <DeleteAppDialog
        appId={appId}
        appName={appName}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
};

