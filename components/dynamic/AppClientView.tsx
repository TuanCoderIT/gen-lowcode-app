"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AppSpec,
  AppTheme,
  EntitySpec,
  SavedView,
  Workflow,
} from "@/lib/schemas/appSpecSchema";
import type { SortingState } from "@tanstack/react-table";
import {
  createRecord,
  updateRecord,
  deleteRecord,
  getRecords,
  RecordItem,
} from "@/server/actions/runtimeActions";
import {
  generateMockDataAction,
  refineAppAction,
} from "@/server/actions/aiActions";
import { DynamicForm } from "@/components/dynamic/DynamicForm";
import { DynamicTable, TableRecord } from "@/components/dynamic/DynamicTable";
import { DynamicDashboard } from "@/components/dynamic/DynamicDashboard";
import { DynamicKanban } from "@/components/dynamic/DynamicKanban";
import { PublicShareButton } from "@/components/dynamic/PublicShareButton";
import { DataQualityCenter } from "@/components/dynamic/DataQualityCenter";
import { AiNarrativePanel } from "@/components/dynamic/AiNarrativePanel";
import { SavedViewsBar } from "@/components/dynamic/SavedViewsBar";
import { SchemaAdvisorDrawer } from "@/components/dynamic/SchemaAdvisorDrawer";
import { WorkflowConfigModal } from "@/components/dynamic/WorkflowConfigModal";
import { FormUxAdvisorModal } from "@/components/dynamic/FormUxAdvisorModal";
import { WorkspaceRoleBar, UserRole } from "@/components/dynamic/WorkspaceRoleBar";
import { AuditLogDrawer } from "@/components/dynamic/AuditLogDrawer";
import { ImportDataWizard } from "@/components/dynamic/ImportDataWizard";
import { NotificationBell } from "@/components/dynamic/NotificationBell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sparkles,
  Plus,
  ArrowLeft,
  Layers,
  Code,
  Loader2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Shield,
} from "lucide-react";
import { UserProfileMenu } from "@/components/dynamic/UserProfileMenu";
import { AppMembersModal } from "@/components/dynamic/AppMembersModal";

interface AppClientViewProps {
  appId: string;
  appSpec: AppSpec;
  initialRecords: RecordItem[];
  currentUser?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    platformRole?: string | null;
  } | null;
  appRole?: "OWNER" | "ADMIN" | "EDITOR" | "VIEWER" | null;
}

export const APP_THEME_TOKENS: Record<
  AppTheme,
  {
    accentText: string;
    accentSoft: string;
    accentButton: string;
    activeTab: string;
    tabHover: string;
  }
> = {
  blue: {
    accentText: "text-blue-600 dark:text-blue-400",
    accentSoft: "bg-blue-50 dark:bg-blue-950/40",
    accentButton: "bg-blue-600 hover:bg-blue-700",
    activeTab: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900",
    tabHover: "hover:bg-blue-50 dark:hover:bg-blue-950/30",
  },
  emerald: {
    accentText: "text-emerald-600 dark:text-emerald-400",
    accentSoft: "bg-emerald-50 dark:bg-emerald-950/40",
    accentButton: "bg-emerald-600 hover:bg-emerald-700",
    activeTab: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900",
    tabHover: "hover:bg-emerald-50 dark:hover:bg-emerald-950/30",
  },
  violet: {
    accentText: "text-violet-600 dark:text-violet-400",
    accentSoft: "bg-violet-50 dark:bg-violet-950/40",
    accentButton: "bg-violet-600 hover:bg-violet-700",
    activeTab: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:ring-violet-900",
    tabHover: "hover:bg-violet-50 dark:hover:bg-violet-950/30",
  },
  amber: {
    accentText: "text-amber-600 dark:text-amber-400",
    accentSoft: "bg-amber-50 dark:bg-amber-950/40",
    accentButton: "bg-amber-500 hover:bg-amber-600",
    activeTab: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900",
    tabHover: "hover:bg-amber-50 dark:hover:bg-amber-950/30",
  },
  rose: {
    accentText: "text-rose-600 dark:text-rose-400",
    accentSoft: "bg-rose-50 dark:bg-rose-950/40",
    accentButton: "bg-rose-600 hover:bg-rose-700",
    activeTab: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900",
    tabHover: "hover:bg-rose-50 dark:hover:bg-rose-950/30",
  },
};

export const AppClientView: React.FC<AppClientViewProps> = ({
  appId,
  appSpec,
  initialRecords,
  currentUser,
  appRole,
}) => {
  const theme = appSpec.theme || "blue";
  const themeTokens = APP_THEME_TOKENS[theme] || APP_THEME_TOKENS.blue;

  const resolvedInitialRole: UserRole =
    appRole === "OWNER" || appRole === "ADMIN"
      ? "admin"
      : appRole === "EDITOR"
      ? "editor"
      : appRole === "VIEWER"
      ? "viewer"
      : "admin";

  // Role and Workspace state with localStorage persistence
  const [currentRole, setCurrentRole] = useState<UserRole>(resolvedInitialRole);
  const [currentWorkspace, setCurrentWorkspace] = useState(
    appSpec.workspaceId || "default"
  );

  useEffect(() => {
    try {
      const savedRole = localStorage.getItem("genlcdp_user_role") as UserRole | null;
      if (
        savedRole &&
        (savedRole === "admin" || savedRole === "editor" || savedRole === "viewer")
      ) {
        setCurrentRole(savedRole);
      }
      const savedWs = localStorage.getItem("genlcdp_workspace");
      if (savedWs) {
        setCurrentWorkspace(savedWs);
      }
    } catch (err) {
      console.warn("Could not read localStorage for role/workspace", err);
    }
  }, []);

  // Filter out system audit entity from user interface tabs
  const visibleEntities = useMemo(
    () => appSpec.entities.filter((e) => e.entityName !== "__system_audit"),
    [appSpec.entities]
  );

  const [selectedEntityIndex, setSelectedEntityIndex] = useState(0);
  const [records, setRecords] = useState<TableRecord[]>(
    initialRecords.map((r) => ({ id: r.id, ...r.data }))
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TableRecord | null>(null);
  const [refinePrompt, setRefinePrompt] = useState("");
  const [refineMessage, setRefineMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [mockDataMessage, setMockDataMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [showJsonSpec, setShowJsonSpec] = useState(false);
  const [viewMode, setViewMode] = useState<
    "table" | "dashboard" | "kanban" | "quality"
  >(appSpec.savedViews?.defaultView ?? "table");
  const [tableFilter, setTableFilter] = useState("");
  const [tableSorting, setTableSorting] = useState<SortingState>([]);
  const [workflow, setWorkflow] = useState<Workflow | undefined>(
    appSpec.workflow
  );

  const [isPending, startTransition] = useTransition();

  const currentEntity: EntitySpec | undefined =
    visibleEntities[selectedEntityIndex] || visibleEntities[0];

  // Role-based permissions
  const isAdmin = currentRole === "admin";
  const isEditor = currentRole === "editor";
  const isViewer = currentRole === "viewer";
  const canDelete =
    isAdmin || (isEditor && appSpec.permissions?.editorCanDelete !== false);

  const narrativeAggregates = useMemo(() => {
    if (!currentEntity) {
      return { totalRecords: 0, numeric: [], select: [] };
    }

    const numeric = currentEntity.fields
      .filter(
        (field) =>
          field.dataType === "number" || field.component === "NumberInput"
      )
      .map((field) => {
        const values = records
          .map((record) => Number(record[field.fieldName]))
          .filter(Number.isFinite);
        const total = values.reduce((sum, value) => sum + value, 0);
        return {
          field: field.label,
          total,
          average: values.length ? total / values.length : 0,
          count: values.length,
        };
      });

    const select = currentEntity.fields
      .filter((field) => field.component === "Select")
      .map((field) => {
        const distribution: Record<string, number> = {};
        records.forEach((record) => {
          const value = String(record[field.fieldName] ?? "Chưa chọn");
          distribution[value] = (distribution[value] || 0) + 1;
        });
        return { field: field.label, distribution };
      });

    return { totalRecords: records.length, numeric, select };
  }, [currentEntity, records]);

  // Refresh records for the selected entity
  const refreshRecords = async (entityName: string) => {
    const res = await getRecords(appId, entityName);
    if (res.success && res.data) {
      setRecords(res.data.map((r) => ({ id: r.id, ...r.data })));
    }
  };

  const handleEntityChange = (index: number) => {
    setSelectedEntityIndex(index);
    setMockDataMessage(null);
    setTableFilter("");
    setTableSorting([]);
    const entity = visibleEntities[index];
    if (entity) {
      startTransition(async () => {
        await refreshRecords(entity.entityName);
      });
    }
  };

  const handleSelectSavedView = (view: SavedView) => {
    const entityIndex = visibleEntities.findIndex(
      (entity) => entity.entityName === view.entityName
    );
    if (entityIndex >= 0 && entityIndex !== selectedEntityIndex) {
      setSelectedEntityIndex(entityIndex);
      const entity = visibleEntities[entityIndex];
      if (entity) {
        startTransition(async () => {
          await refreshRecords(entity.entityName);
        });
      }
    }

    setTableFilter(view.filter);
    setTableSorting(view.sort);
    setViewMode(view.viewMode);
  };

  const handleCreate = async (data: Record<string, unknown>) => {
    if (!currentEntity || isViewer) return;
    const res = await createRecord(
      appId,
      currentEntity.entityName,
      data,
      currentRole
    );
    if (res.success && res.id) {
      setRecords((prev) => [{ id: res.id!, ...data }, ...prev]);
      setIsCreateOpen(false);
    } else {
      alert(res.error || "Có lỗi xảy ra khi tạo bản ghi");
    }
  };

  const handleUpdate = async (data: Record<string, unknown>) => {
    if (!editingRecord || !currentEntity || isViewer) return;
    const res = await updateRecord(
      editingRecord.id,
      appId,
      currentEntity.entityName,
      data,
      currentRole
    );
    if (res.success) {
      setRecords((prev) =>
        prev.map((r) => (r.id === editingRecord.id ? { ...r, ...data } : r))
      );
      setEditingRecord(null);
    } else {
      alert(res.error || "Có lỗi xảy ra khi cập nhật bản ghi");
    }
  };

  const handleDelete = async (id: string) => {
    if (!currentEntity || !canDelete) return;
    const res = await deleteRecord(
      id,
      appId,
      currentEntity.entityName,
      currentRole
    );
    if (res.success) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } else {
      alert(res.error || "Có lỗi xảy ra khi xóa bản ghi");
    }
  };

  const handleStatusChange = async (
    recordId: string,
    statusFieldName: string,
    nextStatus: string
  ) => {
    if (!currentEntity || isViewer) return;

    const previousRecord = records.find((record) => record.id === recordId);
    if (!previousRecord) return;

    const updatedRecord = { ...previousRecord, [statusFieldName]: nextStatus };
    const data = Object.fromEntries(
      Object.entries(updatedRecord).filter(([key]) => key !== "id")
    );
    setRecords((previous) =>
      previous.map((record) =>
        record.id === recordId ? updatedRecord : record
      )
    );

    const result = await updateRecord(
      recordId,
      appId,
      currentEntity.entityName,
      data,
      currentRole
    );

    if (!result.success) {
      setRecords((previous) =>
        previous.map((record) =>
          record.id === recordId ? previousRecord : record
        )
      );
      setMockDataMessage({
        type: "error",
        text: result.error || "Không thể cập nhật trạng thái bản ghi",
      });
    }
  };

  const handleRefinePrompt = (prompt: string) => {
    if (!prompt.trim() || !isAdmin) return;
    setRefineMessage(null);

    startTransition(async () => {
      const res = await refineAppAction(appId, prompt);
      if (res.success) {
        setRefineMessage({
          type: "success",
          text: "Đã cập nhật cấu trúc ứng dụng thành công! Đang tải lại...",
        });
        setRefinePrompt("");
        setTimeout(() => {
          window.location.reload();
        }, 1200);
      } else {
        setRefineMessage({
          type: "error",
          text: res.error || "Không thể cập nhật cấu trúc ứng dụng",
        });
      }
    });
  };

  const handleRefine = () => handleRefinePrompt(refinePrompt);

  const handleGenerateMockData = () => {
    if (!currentEntity || isViewer) return;

    const entityName = currentEntity.entityName;
    const entityDisplayName = currentEntity.displayName || entityName;
    setMockDataMessage(null);

    startTransition(async () => {
      const res = await generateMockDataAction(appId, entityName, 5);
      if (res.success) {
        await refreshRecords(entityName);
        setMockDataMessage({
          type: "success",
          text: `Đã sinh ${res.count ?? 5} dữ liệu mẫu cho ${entityDisplayName}.`,
        });
      } else {
        setMockDataMessage({
          type: "error",
          text: res.error || "Không thể sinh dữ liệu mẫu",
        });
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Workspace & Role Bar for Live Testing */}
      <WorkspaceRoleBar
        currentWorkspace={currentWorkspace}
        onWorkspaceChange={setCurrentWorkspace}
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-0 sm:h-16 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center justify-between w-full sm:w-auto">
            <div className="flex items-center space-x-3">
              <Link
                href="/"
                className={`inline-flex items-center text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 ${themeTokens.accentText}`}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Trang chủ
              </Link>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center space-x-2">
                <span
                  className={`p-1.5 rounded-lg ${themeTokens.accentSoft} ${themeTokens.accentText}`}
                >
                  <Layers className="h-4 w-4" />
                </span>
                <div>
                  <h1 className="text-base font-bold leading-none text-slate-900 dark:text-slate-100">
                    {appSpec.appName}
                  </h1>
                  <span className="font-mono text-xs text-slate-400">
                    {appSpec.appId} (v{appSpec.version})
                  </span>
                </div>
              </div>
            </div>

            {/* Notification Bell right on title row for mobile */}
            <div className="sm:hidden">
              <NotificationBell appId={appId} />
            </div>
          </div>

          <div className="flex items-center justify-start sm:justify-end gap-1.5 sm:gap-2 flex-wrap w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowJsonSpec(!showJsonSpec)}
              className="h-8 border-slate-200/80 text-xs shadow-none dark:border-slate-700"
            >
              <Code className="h-3.5 w-3.5 mr-1" />
              <span className="hidden sm:inline">
                {showJsonSpec ? "Ẩn schema" : "Xem schema JSON"}
              </span>
              <span className="sm:hidden">
                {showJsonSpec ? "Ẩn" : "Schema"}
              </span>
            </Button>

            {/* Notification Bell on desktop */}
            <div className="hidden sm:block">
              <NotificationBell appId={appId} />
            </div>

            <AuditLogDrawer appId={appId} />
            <AppMembersModal appId={appId} canManage={isAdmin} />

            {isAdmin && (
              <>
                <SchemaAdvisorDrawer
                  appSpec={appSpec}
                  onApply={handleRefinePrompt}
                />
                <FormUxAdvisorModal
                  appSpec={appSpec}
                  onApply={handleRefinePrompt}
                />
              </>
            )}

            {!isViewer && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateMockData}
                  disabled={isPending || !currentEntity}
                  className="h-8 border-slate-200/80 text-xs shadow-none dark:border-slate-700"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                      <span className="hidden sm:inline">Đang sinh...</span>
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">🎲 Sinh 5 dữ liệu mẫu</span>
                      <span className="sm:hidden">🎲 Mẫu</span>
                    </>
                  )}
                </Button>

                {currentEntity && (
                  <ImportDataWizard
                    appId={appId}
                    entity={currentEntity}
                    currentRole={currentRole}
                    onSuccess={() => {
                      if (currentEntity) refreshRecords(currentEntity.entityName);
                    }}
                  />
                )}

                <Button
                  onClick={() => setIsCreateOpen(true)}
                  size="sm"
                  className={`h-8 text-xs ${themeTokens.accentButton} text-white`}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  <span className="hidden sm:inline">Thêm mới bản ghi</span>
                  <span className="sm:hidden">Thêm mới</span>
                </Button>
              </>
            )}

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
            <UserProfileMenu user={currentUser} />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* App Description & AI Refine Box */}
        <div className="space-y-3 sm:space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {appSpec.description ||
                  "Ứng dụng quản trị sinh tự động bởi GenLCDP AI."}
              </p>
            </div>
          </div>

          {/* AI Refine Prompt Form (Only visible to Admin) */}
          {isAdmin ? (
            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Sparkles className={`h-3.5 w-3.5 ${themeTokens.accentText}`} />
                Yêu cầu AI cập nhật ứng dụng (Refine Prompt):
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder='Ví dụ: "Thêm trường số điện thoại, ghi chú và địa chỉ nhân viên"...'
                  value={refinePrompt}
                  onChange={(e) => setRefinePrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleRefine();
                    }
                  }}
                  disabled={isPending}
                  className="h-9 border-slate-200/80 text-sm shadow-none dark:border-slate-700"
                />
                <Button
                  onClick={handleRefine}
                  disabled={isPending || !refinePrompt.trim()}
                  className={`h-9 whitespace-nowrap text-xs font-medium text-white ${themeTokens.accentButton}`}
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  {isPending ? "Đang xử lý..." : "Cập nhật với AI"}
                </Button>
              </div>

              {refineMessage && (
                <div
                  className={`mt-2.5 p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                    refineMessage.type === "success"
                      ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 border border-green-200"
                      : "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300 border border-red-200"
                  }`}
                >
                  {refineMessage.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{refineMessage.text}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="border-t border-slate-100 pt-2.5 dark:border-slate-800 flex items-center gap-1.5 text-xs text-slate-500 italic">
              <Shield className="h-3.5 w-3.5 text-slate-400" />
              <span>
                Bạn đang ở vai trò{" "}
                <strong>
                  {isEditor ? "Biên tập (Editor)" : "Chỉ xem (Viewer)"}
                </strong>
                . Quyền chỉnh sửa cấu trúc AI (Refine) dành riêng cho Quản trị viên (Admin).
              </span>
            </div>
          )}
        </div>

        {/* JSON Spec View Modal/Toggle */}
        {showJsonSpec && (
          <div className="max-h-96 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-slate-100 shadow-inner">
            <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-mono text-xs text-slate-400">
                Schema JSON của ứng dụng
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs text-slate-400 hover:text-white"
                onClick={() => setShowJsonSpec(false)}
              >
                Đóng
              </Button>
            </div>
            <pre className="text-xs font-mono">
              {JSON.stringify(appSpec, null, 2)}
            </pre>
          </div>
        )}

        {/* Entity Tabs (if multiple visible entities exist) */}
        {visibleEntities.length > 1 && (
          <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-800">
            {visibleEntities.map((entity, idx) => (
              <button
                key={entity.entityName}
                onClick={() => handleEntityChange(idx)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  selectedEntityIndex === idx
                    ? `${themeTokens.activeTab} shadow-sm`
                    : `bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-400 ${themeTokens.tabHover}`
                }`}
              >
                {entity.displayName || entity.entityName}
              </button>
            ))}
          </div>
        )}

        {/* Data Views Section */}
        {currentEntity && (
          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  <span>
                    {currentEntity.displayName || currentEntity.entityName}
                  </span>
                  {isPending && (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-slate-400" />
                  )}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Chọn cách xem phù hợp với công việc của bạn.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && (
                  <WorkflowConfigModal
                    appId={appId}
                    fields={currentEntity.fields}
                    workflow={workflow}
                    onSaved={setWorkflow}
                  />
                )}
                <PublicShareButton appId={appId} />
              </div>
            </div>

            {mockDataMessage && (
              <div
                className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                  mockDataMessage.type === "success"
                    ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 border border-green-200"
                    : "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300 border border-red-200"
                }`}
              >
                {mockDataMessage.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{mockDataMessage.text}</span>
              </div>
            )}

            {viewMode === "table" && (
              <SavedViewsBar
                appId={appId}
                entityName={currentEntity.entityName}
                records={records}
                fields={currentEntity.fields}
                currentFilter={tableFilter}
                currentSort={tableSorting}
                currentViewMode="table"
                savedViews={appSpec.savedViews}
                onSelectView={handleSelectSavedView}
              />
            )}

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200/80 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              {(
                [
                  ["table", "📋 Bảng dữ liệu"],
                  ["dashboard", "📊 Thống kê"],
                  ["kanban", "📌 Kanban"],
                  ["quality", "🛡️ Chất lượng dữ liệu"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    viewMode === mode
                      ? `${themeTokens.activeTab} shadow-sm`
                      : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {viewMode === "table" && (
              <DynamicTable
                appId={appId}
                locale={appSpec.locale}
                fields={currentEntity.fields}
                data={records}
                onEdit={!isViewer ? (rec) => setEditingRecord(rec) : undefined}
                onDelete={canDelete ? handleDelete : undefined}
                loading={isPending}
                sorting={tableSorting}
                onSortingChange={setTableSorting}
                globalFilter={tableFilter}
                onGlobalFilterChange={setTableFilter}
              />
            )}
            {viewMode === "dashboard" && (
              <div className="space-y-5">
                <DynamicDashboard
                  fields={currentEntity.fields}
                  data={records}
                  locale={appSpec.locale}
                />
                <AiNarrativePanel
                  appName={appSpec.appName}
                  aggregates={narrativeAggregates}
                />
              </div>
            )}
            {viewMode === "kanban" && (
              <DynamicKanban
                fields={currentEntity.fields}
                data={records}
                workflow={workflow}
                onStatusChange={handleStatusChange}
                loading={isPending}
                readOnly={isViewer}
              />
            )}
            {viewMode === "quality" && (
              <DataQualityCenter
                fields={currentEntity.fields}
                data={records}
                onEdit={(recordId) => {
                  if (isViewer) return;
                  const record = records.find((item) => item.id === recordId);
                  if (record) setEditingRecord(record);
                }}
              />
            )}
          </div>
        )}
      </main>

      {/* Modal Dialog: Create Record */}
      {currentEntity && !isViewer && (
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Thêm mới {currentEntity.displayName || currentEntity.entityName}
              </DialogTitle>
            </DialogHeader>
            <DynamicForm
              appId={appId}
              workflow={workflow}
              fields={currentEntity.fields}
              onSubmit={handleCreate}
              submitText="Tạo mới"
              onCancel={() => setIsCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Modal Dialog: Edit Record */}
      {currentEntity && editingRecord && !isViewer && (
        <Dialog
          open={Boolean(editingRecord)}
          onOpenChange={(open) => !open && setEditingRecord(null)}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Chỉnh sửa {currentEntity.displayName || currentEntity.entityName}
              </DialogTitle>
            </DialogHeader>
            <DynamicForm
              appId={appId}
              workflow={workflow}
              fields={currentEntity.fields}
              defaultValues={editingRecord}
              onSubmit={handleUpdate}
              submitText="Lưu thay đổi"
              onCancel={() => setEditingRecord(null)}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
