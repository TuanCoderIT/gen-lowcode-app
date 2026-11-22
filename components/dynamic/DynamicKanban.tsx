"use client";

import React, { useMemo, useState, useTransition } from "react";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import { FieldSpec, Workflow } from "@/lib/schemas/appSpecSchema";
import { canTransition } from "@/lib/workflow/validateTransition";

export interface KanbanRecord {
  id: string;
  [key: string]: unknown;
}

export interface DynamicKanbanProps {
  fields: FieldSpec[];
  data: KanbanRecord[];
  onStatusChange: (
    recordId: string,
    statusFieldName: string,
    nextStatus: string
  ) => Promise<void> | void;
  workflow?: Workflow;
  loading?: boolean;
  readOnly?: boolean;
}

const UNKNOWN_LANE_ID = "__unknown_status__";

interface KanbanLane {
  id: string;
  label: string;
  records: KanbanRecord[];
  isUnknown?: boolean;
}

function formatValue(value: unknown, field: FieldSpec): string {
  if (value === null || value === undefined || value === "") {
    return "Chưa cập nhật";
  }

  if (field.component === "Checkbox" || field.dataType === "boolean") {
    return value ? "Có" : "Không";
  }

  if (field.component === "Select" && field.options) {
    return field.options.find((option) => option.value === String(value))?.label || String(value);
  }

  if (field.component === "DatePicker" || field.dataType === "date") {
    const date = new Date(String(value));
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("vi-VN");
    }
  }

  if (field.dataType === "number") {
    const numberValue = Number(value);
    if (!Number.isNaN(numberValue)) {
      return numberValue.toLocaleString("vi-VN");
    }
  }

  return String(value);
}

export const DynamicKanban: React.FC<DynamicKanbanProps> = ({
  fields,
  data,
  onStatusChange,
  workflow,
  loading = false,
  readOnly = false,
}) => {
  const [isPending, startTransition] = useTransition();
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const statusField = useMemo(
    () =>
      fields.find(
        (field) =>
          field.fieldName === workflow?.statusField &&
          field.component === "Select" &&
          field.options?.length
      ) || fields.find((field) => field.component === "Select" && field.options?.length),
    [fields, workflow]
  );

  const lanes = useMemo<KanbanLane[]>(() => {
    if (!statusField?.options?.length) return [];

    const laneRecords = new Map<string, KanbanRecord[]>();
    statusField.options.forEach((option) => laneRecords.set(option.value, []));
    const unknownRecords: KanbanRecord[] = [];

    data.forEach((record) => {
      const status = String(record[statusField.fieldName] ?? "");
      const recordsForLane = laneRecords.get(status);
      if (recordsForLane) {
        recordsForLane.push(record);
      } else {
        unknownRecords.push(record);
      }
    });

    const configuredLanes: KanbanLane[] = statusField.options.map((option) => ({
      id: option.value,
      label: option.label,
      records: laneRecords.get(option.value) || [],
    }));

    if (unknownRecords.length > 0) {
      configuredLanes.push({
        id: UNKNOWN_LANE_ID,
        label: "Chưa phân loại",
        records: unknownRecords,
        isUnknown: true,
      });
    }

    return configuredLanes;
  }, [data, statusField]);

  const cardFields = useMemo(
    () =>
      fields
        .filter((field) => field.fieldName !== statusField?.fieldName)
        .slice(0, 3),
    [fields, statusField]
  );

  const handleDragEnd = (result: DropResult) => {
    setTransitionError(null);
    const destination = result.destination;
    if (!destination || !statusField || destination.droppableId === result.source.droppableId) {
      return;
    }

    if (destination.droppableId === UNKNOWN_LANE_ID) {
      return;
    }

    const transition = canTransition(
      workflow,
      result.source.droppableId,
      destination.droppableId
    );
    if (!transition.allowed) {
      setTransitionError(transition.reason || "Chuyển trạng thái không hợp lệ.");
      return;
    }

    const record = data.find((item) => item.id === result.draggableId);
    if (!record) return;

    startTransition(async () => {
      await onStatusChange(record.id, statusField.fieldName, destination.droppableId);
    });
  };

  if (!statusField || lanes.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200/80 bg-white p-10 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-700">
          Chưa có trường Select để tạo bảng Kanban.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Hãy thêm trường trạng thái với các lựa chọn trước khi sử dụng chế độ này.
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Bảng Kanban</h2>
          <p className="mt-1 text-xs text-slate-500">
            Kéo thả thẻ để cập nhật {statusField.label.toLowerCase()}.
          </p>
        </div>
        {(loading || isPending) && (
          <span className="text-xs text-slate-500">Đang lưu...</span>
        )}
      </div>

      {transitionError && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {transitionError}
        </div>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="overflow-x-auto pb-3 -mx-2 px-2 sm:mx-0 sm:px-0 touch-pan-x scrollbar-thin">
          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns: `repeat(${lanes.length}, minmax(250px, 1fr))`,
              minWidth: `${Math.max(lanes.length * 260, 680)}px`,
            }}
          >
            {lanes.map((lane) => (
              <Droppable droppableId={lane.id} key={lane.id} isDropDisabled={lane.isUnknown}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`min-h-64 rounded-lg border p-3 transition-colors ${
                      snapshot.isDraggingOver
                        ? "border-slate-300 bg-slate-50"
                        : "border-slate-200/80 bg-slate-50/60"
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="truncate text-xs font-semibold uppercase tracking-wide text-slate-700">
                        {lane.label}
                      </h3>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 shadow-sm">
                        {lane.records.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {lane.records.map((record, index) => {
                        const titleField = cardFields[0];
                        const title = titleField
                          ? formatValue(record[titleField.fieldName], titleField)
                          : `Bản ghi ${record.id.slice(0, 8)}`;

                        return (
                          <Draggable draggableId={record.id} index={index} key={record.id} isDragDisabled={isPending || loading || readOnly}>
                            {(dragProvided, dragSnapshot) => (
                              <article
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                className={`rounded-lg border bg-white p-3 shadow-sm transition-shadow ${
                                  dragSnapshot.isDragging
                                    ? "border-slate-400 shadow-md"
                                    : "border-slate-200/80"
                                }`}
                              >
                                <h4 className="truncate text-sm font-medium text-slate-900">{title}</h4>
                                <div className="mt-2 space-y-1.5">
                                  {cardFields.slice(1).map((field) => (
                                    <div className="flex items-start justify-between gap-2 text-xs" key={field.fieldName}>
                                      <span className="truncate text-slate-500">{field.label}</span>
                                      <span className="max-w-[60%] truncate text-right font-medium text-slate-700">
                                        {formatValue(record[field.fieldName], field)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </article>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                      {lane.records.length === 0 && (
                        <p className="rounded-md border border-dashed border-slate-200 bg-white/70 px-3 py-5 text-center text-xs text-slate-400">
                          Chưa có bản ghi
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </Droppable>
            ))}
          </div>
        </div>
      </DragDropContext>
    </section>
  );
};

