"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import { Check, Plus, Workflow as WorkflowIcon, X } from "lucide-react";
import { saveWorkflowAction } from "@/server/actions/workflowActions";
import type {
  FieldSpec,
  Workflow,
  WorkflowTransition,
} from "@/lib/schemas/appSpecSchema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface WorkflowConfigModalProps {
  appId: string;
  fields: FieldSpec[];
  workflow?: Workflow;
  onSaved?: (workflow: Workflow) => void;
}

const getStatusOptions = (field: FieldSpec | undefined) => field?.options ?? [];

export const WorkflowConfigModal: React.FC<WorkflowConfigModalProps> = ({
  appId,
  fields,
  workflow,
  onSaved,
}) => {
  const statusFields = useMemo(
    () =>
      fields.filter(
        (field) => field.component === "Select" && field.options?.length
      ),
    [fields]
  );
  const [open, setOpen] = useState(false);
  const [statusField, setStatusField] = useState(
    workflow?.statusField || statusFields[0]?.fieldName || ""
  );
  const [transitions, setTransitions] = useState<WorkflowTransition[]>(
    workflow?.transitions || []
  );
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setStatusField(workflow?.statusField || statusFields[0]?.fieldName || "");
    setTransitions(workflow?.transitions || []);
  }, [statusFields, workflow]);

  const selectedStatusField = statusFields.find(
    (field) => field.fieldName === statusField
  );
  const options = getStatusOptions(selectedStatusField);

  const updateTransition = (
    index: number,
    update: Partial<WorkflowTransition>
  ) => {
    setTransitions((current) =>
      current.map((transition, transitionIndex) =>
        transitionIndex === index ? { ...transition, ...update } : transition
      )
    );
  };

  const addTransition = () => {
    const first = options[0]?.value || "";
    const second = options[1]?.value || first;
    setTransitions((current) => [
      ...current,
      { from: first, to: second },
    ]);
  };

  const removeTransition = (index: number) => {
    setTransitions((current) =>
      current.filter((_, transitionIndex) => transitionIndex !== index)
    );
  };

  const handleSave = () => {
    if (!statusField) {
      setMessage("Vui lòng chọn trường trạng thái.");
      return;
    }
    if (transitions.some((transition) => !transition.from || !transition.to)) {
      setMessage("Mỗi luồng chuyển trạng thái cần có điểm bắt đầu và kết thúc.");
      return;
    }

    const nextWorkflow: Workflow = { statusField, transitions };
    setMessage(null);
    startTransition(async () => {
      const result = await saveWorkflowAction(appId, nextWorkflow);
      if (!result.success) {
        setMessage(result.error || "Không thể lưu workflow.");
        return;
      }
      onSaved?.(nextWorkflow);
      setMessage("Đã lưu workflow.");
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-slate-200/80 text-xs shadow-none dark:border-slate-700"
        >
          <WorkflowIcon className="h-3.5 w-3.5" />
          Cấu hình workflow
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <DialogHeader>
          <DialogTitle className="text-slate-900 dark:text-slate-100">
            Cấu hình luồng trạng thái
          </DialogTitle>
          <DialogDescription>
            Chỉ các chuyển trạng thái được khai báo mới được phép kéo thả trên Kanban.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {statusFields.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500 dark:border-slate-800">
              Entity này chưa có field Select để làm trạng thái.
            </div>
          ) : (
            <>
              <label className="space-y-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Field trạng thái</span>
                <select
                  value={statusField}
                  onChange={(event) => setStatusField(event.target.value)}
                  className="h-9 w-full rounded-md border border-slate-200/80 bg-white px-3 text-sm outline-none focus:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
                >
                  {statusFields.map((field) => (
                    <option key={field.fieldName} value={field.fieldName}>
                      {field.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Các chuyển trạng thái hợp lệ
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addTransition}
                    disabled={isPending || options.length === 0}
                    className="h-8 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm luồng
                  </Button>
                </div>

                {transitions.map((transition, index) => (
                  <div
                    key={`${index}-${transition.from}-${transition.to}`}
                    className="grid gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <select
                      value={transition.from}
                      onChange={(event) =>
                        updateTransition(index, { from: event.target.value })
                      }
                      className="h-9 rounded-md border border-slate-200/80 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      {options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <span className="hidden text-center text-slate-400 sm:block">→</span>
                    <select
                      value={transition.to}
                      onChange={(event) =>
                        updateTransition(index, { to: event.target.value })
                      }
                      className="h-9 rounded-md border border-slate-200/80 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      {options.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeTransition(index)}
                      className="h-8 w-8 text-slate-400 hover:text-rose-600"
                      title="Xóa luồng"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                    <Input
                      value={transition.conditionNote || ""}
                      onChange={(event) =>
                        updateTransition(index, {
                          conditionNote: event.target.value || undefined,
                        })
                      }
                      placeholder="Ghi chú điều kiện (tuỳ chọn)"
                      className="sm:col-span-4"
                    />
                  </div>
                ))}

                {transitions.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-500 dark:border-slate-800">
                    Chưa có luồng nào. Hãy thêm chuyển trạng thái đầu tiên.
                  </p>
                )}
              </div>

              {message && (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  <Check className="h-4 w-4 text-emerald-600" />
                  {message}
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={isPending}
                  className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                >
                  {isPending ? "Đang lưu..." : "Lưu workflow"}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
