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
  generateAllMockDataAction,
  generateMockDataAction,
  refineAppAction,
} from "@/server/actions/aiActions";
import { applyAppCopilotChangeAction } from "@/server/actions/appCopilotActions";
import type { CopilotApproval } from "@/lib/schemas/appCopilotSchema";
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
import { BusinessRulesDialog } from "@/components/dynamic/BusinessRulesDialog";
import { GroupAccessDialog } from "@/components/dynamic/GroupAccessDialog";
import { isMembershipTable } from "@/lib/security/groupAccess";
import { PrintTemplateDialog } from "@/components/dynamic/PrintTemplateDialog";
import { BookingConfigDialog } from "@/components/dynamic/BookingConfigDialog";
import { DynamicBookingCalendar } from "@/components/dynamic/DynamicBookingCalendar";
import { getPrintTemplate } from "@/lib/print/printTemplate";
import { businessConditionsMatch, canRunBusinessAction, getStockFields, withBusinessDefaults } from "@/lib/workflow/businessRules";
import { runBusinessAction, runBusinessActionBatch } from "@/server/actions/businessActions";
import { getAppMembersAction, type AppMemberItem } from "@/server/actions/memberActions";
import { hasDocumentFields } from "@/lib/validation/documentFields";
import { FormUxAdvisorModal } from "@/components/dynamic/FormUxAdvisorModal";
import { WorkspaceRoleBar, UserRole } from "@/components/dynamic/WorkspaceRoleBar";
import { AuditLogDrawer } from "@/components/dynamic/AuditLogDrawer";
import { ImportDataWizard } from "@/components/dynamic/ImportDataWizard";
import { NotificationBell } from "@/components/dynamic/NotificationBell";
import { Button } from "@/components/ui/button";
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
  ChevronDown,
  History,
  Users,
  Lightbulb,
  Trash2,
} from "lucide-react";
import { UserProfileMenu } from "@/components/dynamic/UserProfileMenu";
import { AppMembersModal } from "@/components/dynamic/AppMembersModal";
import { DeleteAppDialog } from "@/components/dynamic/DeleteAppButton";
import { AppCopilotDock } from "@/components/dynamic/AppCopilotDock";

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
  const [roleAliases, setRoleAliases] = useState(appSpec.permissions?.roleAliases);
  const [endUserPortal, setEndUserPortal] = useState(appSpec.endUserPortal);

  useEffect(() => {
    setRoleAliases(appSpec.permissions?.roleAliases);
  }, [appSpec.permissions?.roleAliases]);

  useEffect(() => {
    setEndUserPortal(appSpec.endUserPortal);
  }, [appSpec.endUserPortal]);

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
    () => appSpec.entities.filter((e) => !e.entityName.startsWith("__") &&
      (appRole === "OWNER" || appRole === "ADMIN" || !isMembershipTable(appSpec, e.entityName))),
    [appRole, appSpec]
  );

  const [selectedEntityIndex, setSelectedEntityIndex] = useState(0);
  const [records, setRecords] = useState<TableRecord[]>(
    initialRecords.map((r) => ({ ...r.data, id: r.id }))
  );
  const [recordVersions, setRecordVersions] = useState(() => new Map(initialRecords.map((row) => [row.id, new Date(row.updatedAt).toISOString()])));
  const [assignmentMembers, setAssignmentMembers] = useState<AppMemberItem[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TableRecord | null>(null);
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
    "table" | "dashboard" | "kanban" | "quality" | "calendar"
  >(appSpec.savedViews?.defaultView ?? "table");
  const [tableFilter, setTableFilter] = useState("");
  const [tableSorting, setTableSorting] = useState<SortingState>([]);
  const [workflow, setWorkflow] = useState<Workflow | undefined>(
    appSpec.workflow
  );

  const [isPending, startTransition] = useTransition();

  const [isToolsDropdownOpen, setIsToolsDropdownOpen] = useState(false);
  const [isSchemaAdvisorOpen, setIsSchemaAdvisorOpen] = useState(false);
  const [isFormUxAdvisorOpen, setIsFormUxAdvisorOpen] = useState(false);
  const [isAuditLogOpen, setIsAuditLogOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [isDeleteAppOpen, setIsDeleteAppOpen] = useState(false);

  const currentEntity: EntitySpec | undefined =
    visibleEntities[selectedEntityIndex] || visibleEntities[0];

  // Role-based permissions
  const isAdmin = currentRole === "admin";
  const isEditor = currentRole === "editor";
  const isViewer = currentRole === "viewer";
  const canDelete =
    isAdmin || (isEditor && appSpec.permissions?.editorCanDelete !== false);
  const assignmentField = currentEntity?.business?.access?.assignmentField;
  const stockFields = useMemo(() => currentEntity ? getStockFields(appSpec, currentEntity.entityName) : new Set<string>(), [appSpec, currentEntity]);
  const formFields = currentEntity?.fields
    .filter((field) => !currentEntity.business?.managedFields.some((item) => item.field === field.fieldName)
      && (isAdmin || field.fieldName !== assignmentField))
    .map((field) => field.fieldName === assignmentField
      ? { ...field, component: "Select" as const, options: assignmentMembers.map((item) => ({
        label: item.user.name || item.user.email, value: item.userId,
      })) } : field);
  const recordActions = !isViewer && appRole ? currentEntity?.business?.actions.filter((action) => canRunBusinessAction(appRole, action)) ?? [] : [];

  useEffect(() => {
    if (!assignmentField || !isAdmin) return;
    let active = true;
    void getAppMembersAction(appId).then((result) => {
      if (active && result.success) setAssignmentMembers(result.members ?? []);
    });
    return () => { active = false; };
  }, [appId, assignmentField, isAdmin]);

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
      setRecords(res.data.map((r) => ({ ...r.data, id: r.id })));
      setRecordVersions(new Map(res.data.map((row) => [row.id, new Date(row.updatedAt).toISOString()])));
    }
  };

  const handleEntityChange = (index: number) => {
    setSelectedEntityIndex(index);
    setRecords([]);
    setRecordVersions(new Map());
    setMockDataMessage(null);
    setTableFilter("");
    setTableSorting([]);
    const entity = visibleEntities[index];
    if (!entity?.booking && viewMode === "calendar") setViewMode("table");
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
      if (currentEntity.booking || currentEntity.business || hasDocumentFields(currentEntity.fields)) await refreshRecords(currentEntity.entityName);
      else setRecords((prev) => [{ ...data, id: res.id! }, ...prev]);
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
      if (currentEntity.booking || currentEntity.business || hasDocumentFields(currentEntity.fields)) await refreshRecords(currentEntity.entityName);
      else setRecords((prev) =>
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
    if (currentEntity.business?.managedFields.some(({ field }) => field === statusFieldName)) {
      setMockDataMessage({ type: "error", text: "Dùng nút hành động trong bảng dữ liệu để chuyển trạng thái này." });
      return;
    }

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

    if (result.success && currentEntity.business) await refreshRecords(currentEntity.entityName);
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

  const applyRefine = (apply: () => Promise<{ success: boolean; error?: string }>, onSuccess?: () => void) => {
    if (!isAdmin) return;
    setRefineMessage(null);

    startTransition(async () => {
      const res = await apply().catch(() => ({ success: false, error: "Không thể kết nối để lưu thay đổi." }));
      if (res.success) {
        onSuccess?.();
        setRefineMessage({
          type: "success",
          text: "Đã cập nhật cấu trúc ứng dụng thành công! Đang tải lại...",
        });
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

  const handleRefinePrompt = (prompt: string) => {
    if (prompt.trim()) applyRefine(() => refineAppAction(appId, prompt));
  };

  const handleCopilotApproval = (approval: CopilotApproval, onSuccess: () => void) => {
    applyRefine(() => applyAppCopilotChangeAction(appId, approval), onSuccess);
  };

  const handleGenerateMockData = () => {
    if (!currentEntity || isViewer) return;

    const entityName = currentEntity.entityName;
    const entityDisplayName = currentEntity.displayName || entityName;
    setMockDataMessage(null);

    startTransition(async () => {
      const res = await generateMockDataAction(appId, entityName, 5);
      if (res.success) {
        await refreshRecords(entityName);
        const seededLabel =
          res.seededEntities && res.seededEntities.length > 1
            ? ` (bao gồm bảng liên kết: ${res.seededEntities.join(", ")})`
            : "";
        setMockDataMessage({
          type: "success",
          text: `Đã sinh ${res.count ?? 5} dữ liệu mẫu cho ${entityDisplayName}${seededLabel}.`,
        });
      } else {
        setMockDataMessage({
          type: "error",
          text: res.error || "Không thể sinh dữ liệu mẫu",
        });
      }
    });
  };

  const handleGenerateAllMockData = () => {
    if (isViewer || appSpec.entities.length === 0) return;
    setMockDataMessage(null);

    startTransition(async () => {
      const res = await generateAllMockDataAction(appId, 5);
      if (res.success) {
        if (currentEntity) {
          await refreshRecords(currentEntity.entityName);
        }
        setMockDataMessage({
          type: "success",
          text: `Đã sinh đồng bộ ${res.count ?? 0} bản ghi liên kết cho ${res.seededEntities?.length ?? appSpec.entities.length} bảng.`,
        });
      } else {
        setMockDataMessage({
          type: "error",
          text: res.error || "Không thể sinh dữ liệu mẫu toàn bộ bảng",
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
        roleAliases={roleAliases}
      />

      {/* Hidden / Controlled instances for Drawer & Modals */}
      <AuditLogDrawer
        appId={appId}
        open={isAuditLogOpen}
        onOpenChange={setIsAuditLogOpen}
        trigger={null}
      />
      <AppMembersModal
        appId={appId}
        canManage={isAdmin}
        roleAliases={roleAliases}
        onRoleAliasesUpdated={setRoleAliases}
        endUserPortal={endUserPortal}
        onEndUserPortalUpdated={setEndUserPortal}
        open={isMembersOpen}
        onOpenChange={setIsMembersOpen}
        trigger={null}
      />
      {appRole === "OWNER" && (
        <DeleteAppDialog
          appId={appId}
          appName={appSpec.appName}
          open={isDeleteAppOpen}
          onOpenChange={setIsDeleteAppOpen}
          redirectOnSuccess="/"
        />
      )}
      {isAdmin && (
        <>
          <SchemaAdvisorDrawer
            appSpec={appSpec}
            onApply={handleRefinePrompt}
            open={isSchemaAdvisorOpen}
            onOpenChange={setIsSchemaAdvisorOpen}
            trigger={null}
          />
          <FormUxAdvisorModal
            appSpec={appSpec}
            onApply={handleRefinePrompt}
            open={isFormUxAdvisorOpen}
            onOpenChange={setIsFormUxAdvisorOpen}
            trigger={null}
          />
        </>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Cụm Bên Trái: Nhận diện App (Chống bóp méo, chống ngắt dòng) */}
          <div className="flex items-center space-x-3 shrink-0 min-w-0">
            <Link
              href="/"
              className={`inline-flex items-center text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap shrink-0 ${themeTokens.accentText}`}
            >
              <ArrowLeft className="h-4 w-4 mr-1.5 shrink-0" />
              <span>Trang chủ</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700 shrink-0">|</span>
            <div className="flex items-center space-x-2.5 min-w-0">
              <span
                className={`p-1.5 rounded-lg shrink-0 ${themeTokens.accentSoft} ${themeTokens.accentText}`}
              >
                <Layers className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold leading-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate max-w-[150px] sm:max-w-xs md:max-w-sm">
                  {appSpec.appName}
                </h1>
                <span className="font-mono text-[11px] text-slate-400 block truncate">
                  {appSpec.appId} (v{appSpec.version})
                </span>
              </div>
            </div>
          </div>

          {/* Cụm Bên Phải: Menu Tiện ích & Nút Thao tác Chính */}
          <div className="flex items-center justify-end gap-2 shrink-0">
            {/* 1. Dropdown Menu: Tiện ích & AI */}
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsToolsDropdownOpen(!isToolsDropdownOpen)}
                className="h-8 gap-1.5 text-xs font-semibold border-purple-200/80 bg-purple-50/60 text-purple-700 hover:bg-purple-100 hover:text-purple-800 dark:border-purple-800/60 dark:bg-purple-950/40 dark:text-purple-300 dark:hover:bg-purple-900/50 shadow-2xs whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                <span className="hidden sm:inline">Tiện ích & AI</span>
                <span className="sm:hidden">Tiện ích</span>
                <ChevronDown
                  className={`h-3 w-3 opacity-60 transition-transform duration-200 ${
                    isToolsDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </Button>

              {isToolsDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsToolsDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50 animate-in fade-in-0 zoom-in-95 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {/* Nhóm 1: AI & Cố vấn Schema (Dành cho Admin) */}
                    {isAdmin && (
                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsToolsDropdownOpen(false);
                            setIsSchemaAdvisorOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-700 dark:text-slate-300 dark:hover:bg-purple-950/40 dark:hover:text-purple-300 transition"
                        >
                          <Lightbulb className="h-4 w-4 text-amber-500 shrink-0" />
                          <div>
                            <p className="font-semibold">Cố vấn Schema</p>
                            <p className="text-[10px] text-slate-400">AI tối ưu cấu trúc dữ liệu</p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsToolsDropdownOpen(false);
                            setIsFormUxAdvisorOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-700 dark:text-slate-300 dark:hover:bg-purple-950/40 dark:hover:text-purple-300 transition"
                        >
                          <Sparkles className="h-4 w-4 text-purple-600 shrink-0" />
                          <div>
                            <p className="font-semibold">Tối ưu UX Form</p>
                            <p className="text-[10px] text-slate-400">AI tối ưu thứ tự & layout nhập liệu</p>
                          </div>
                        </button>
                      </div>
                    )}

                    {/* Nhóm 2: Sinh dữ liệu mẫu & Xem Schema */}
                    <div className="py-1">
                      {!isViewer && (
                        <>
                          <button
                            type="button"
                            disabled={isPending || !currentEntity}
                            onClick={() => {
                              setIsToolsDropdownOpen(false);
                              handleGenerateMockData();
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 transition disabled:opacity-50"
                          >
                            {isPending ? (
                              <Loader2 className="h-4 w-4 text-purple-600 animate-spin shrink-0" />
                            ) : (
                              <span className="text-sm shrink-0">🎲</span>
                            )}
                            <div>
                              <p className="font-semibold">Sinh 5 dữ liệu mẫu</p>
                              <p className="text-[10px] text-slate-400">Tự sinh bảng cha nếu thiếu</p>
                            </div>
                          </button>
                          {appSpec.entities.length > 1 && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => {
                                setIsToolsDropdownOpen(false);
                                handleGenerateAllMockData();
                              }}
                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 transition disabled:opacity-50"
                            >
                              {isPending ? (
                                <Loader2 className="h-4 w-4 text-emerald-600 animate-spin shrink-0" />
                              ) : (
                                <span className="text-sm shrink-0">🔗</span>
                              )}
                              <div>
                                <p className="font-semibold">Sinh dữ liệu toàn bộ bảng</p>
                                <p className="text-[10px] text-slate-400">Đồng bộ khóa ngoại các bảng</p>
                              </div>
                            </button>
                          )}
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsDropdownOpen(false);
                          setShowJsonSpec(!showJsonSpec);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                      >
                        <Code className="h-4 w-4 text-slate-500 shrink-0" />
                        <div>
                          <p className="font-semibold">
                            {showJsonSpec ? "Ẩn Schema JSON" : "Xem Schema JSON"}
                          </p>
                          <p className="text-[10px] text-slate-400">Kiểm tra cấu hình metadata</p>
                        </div>
                      </button>
                    </div>

                    {/* Nhóm 3: Thành viên & Nhật ký */}
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsDropdownOpen(false);
                          setIsMembersOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                      >
                        <Users className="h-4 w-4 text-blue-600 shrink-0" />
                        <div>
                          <p className="font-semibold">Thành viên & Phân quyền</p>
                          <p className="text-[10px] text-slate-400">Mời và quản lý vai trò app</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsToolsDropdownOpen(false);
                          setIsAuditLogOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                      >
                        <History className="h-4 w-4 text-slate-500 shrink-0" />
                        <div>
                          <p className="font-semibold">Nhật ký hoạt động</p>
                          <p className="text-[10px] text-slate-400">Lịch sử audit trail</p>
                        </div>
                      </button>

                      {appRole === "OWNER" && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsToolsDropdownOpen(false);
                            setIsDeleteAppOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition border-t border-slate-100 dark:border-slate-800 mt-1 pt-2.5"
                        >
                          <Trash2 className="h-4 w-4 shrink-0" />
                          <div>
                            <p className="font-semibold">Xóa ứng dụng</p>
                            <p className="text-[10px] text-rose-400">Xóa vĩnh viễn app & dữ liệu</p>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 2. Nhập Excel/CSV (nếu có currentEntity và !isViewer) */}
            {!isViewer && currentEntity && (
              <ImportDataWizard
                appId={appId}
                entity={currentEntity}
                currentRole={currentRole}
                onSuccess={() => {
                  if (currentEntity) refreshRecords(currentEntity.entityName);
                }}
              />
            )}

            {/* 3. Nút Thêm mới bản ghi */}
            {!isViewer && (
              <Button
                onClick={() => setIsCreateOpen(true)}
                size="sm"
                className={`h-8 text-xs font-semibold shadow-xs whitespace-nowrap ${themeTokens.accentButton} text-white`}
              >
                <Plus className="h-3.5 w-3.5 mr-1 shrink-0" />
                <span className="hidden sm:inline">Thêm mới bản ghi</span>
                <span className="sm:hidden">Thêm mới</span>
              </Button>
            )}

            {/* 4. Notification Bell */}
            <NotificationBell appId={appId} />

            {/* 5. Divider & User Profile */}
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block shrink-0" />
            <UserProfileMenu user={currentUser} />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-20 space-y-4 sm:space-y-6">
        {/* App Description & Role/Refine Status */}
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {appSpec.description ||
                  "Ứng dụng quản trị sinh tự động bởi GenLCDP AI."}
              </p>
            </div>
          </div>

          {isAdmin ? (
            refineMessage && (
              <div
                className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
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
            )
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
                {isAdmin && <BusinessRulesDialog appId={appId} entity={currentEntity} entities={visibleEntities} />}
                {isAdmin && <GroupAccessDialog appId={appId} entity={currentEntity} entities={visibleEntities} />}
                {isAdmin && <PrintTemplateDialog appId={appId} entity={currentEntity} />}
                {isAdmin && <BookingConfigDialog appId={appId} entity={currentEntity} timezone={appSpec.locale.timezone} />}
                {isAdmin && (
                  <WorkflowConfigModal
                    appId={appId}
                    fields={currentEntity.fields}
                    workflow={workflow}
                    onSaved={setWorkflow}
                  />
                )}
                <PublicShareButton
                  appId={appId}
                  isInternalOnlyApp={
                    appSpec.entities.length > 0 &&
                    appSpec.entities.every((entity) => entity.publicRole === "internal") &&
                    appSpec.publicForm?.isEnabled !== true
                  }
                />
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
                  ["calendar", "Lịch tuần"],
                ] as const
              ).filter(([mode]) => mode !== "calendar" || currentEntity.booking).map(([mode, label]) => (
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

            {viewMode === "calendar" && currentEntity.booking && (
              <DynamicBookingCalendar key={currentEntity.entityName} appId={appId} entity={currentEntity}
                timezone={appSpec.locale.timezone} revision={records} />
            )}
            {viewMode === "table" && (
              <DynamicTable
                key={currentEntity.entityName}
                appId={appId}
                locale={appSpec.locale}
                fields={currentEntity.fields}
                data={records}
                onEdit={!isViewer ? (rec) => setEditingRecord(rec) : undefined}
                onDelete={canDelete ? handleDelete : undefined}
                batchActions={recordActions.filter((action) => action.allowBatch)}
                onRunBatch={async (actionId, selection) => {
                  const rows = selection.map(({ id }) => ({ id, expectedVersion: recordVersions.get(id) ?? "" }));
                  const result = await runBusinessActionBatch(appId, currentEntity.entityName, actionId, rows);
                  if (result.results) await refreshRecords(currentEntity.entityName);
                  return result;
                }}
                printHref={getPrintTemplate(currentEntity) ? (record) =>
                  `/app/${encodeURIComponent(appId)}/print/${encodeURIComponent(currentEntity.entityName)}/${encodeURIComponent(record.id)}` : undefined}
                renderRecordActions={recordActions.length ? (record) => recordActions
                  .filter((action) => businessConditionsMatch(action, withBusinessDefaults(record, currentEntity.business)))
                  .map((action) => (
                    <Button type="button" variant="outline" size="sm" key={action.id}
                      disabled={isPending || !recordVersions.has(record.id)}
                      onClick={() => startTransition(async () => {
                        const version = recordVersions.get(record.id);
                        if (!version) return;
                        const result = await runBusinessAction(appId, currentEntity.entityName, record.id, action.id, version);
                        setMockDataMessage(result.success
                          ? { type: "success", text: `Đã thực hiện ${action.label}.` }
                          : { type: "error", text: result.error ?? "Không thể thực hiện hành động." });
                        await refreshRecords(currentEntity.entityName);
                      })}>{action.label}</Button>
                  )) : undefined}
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
                  appId={appId}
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
              entities={appSpec.entities}
              workflow={workflow}
              fields={formFields ?? currentEntity.fields}
              booking={currentEntity.booking}
              timezone={appSpec.locale.timezone}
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
              entities={appSpec.entities}
              workflow={workflow}
              fields={(formFields ?? currentEntity.fields).filter((field) => !stockFields.has(field.fieldName))}
              booking={currentEntity.booking}
              timezone={appSpec.locale.timezone}
              defaultValues={editingRecord}
              onSubmit={handleUpdate}
              submitText="Lưu thay đổi"
              onCancel={() => setEditingRecord(null)}
            />
          </DialogContent>
        </Dialog>
      )}

      {isAdmin && (
        <AppCopilotDock
          appId={appId}
          appName={appSpec.appName}
          accentButtonClass={themeTokens.accentButton}
          onApplyRefine={handleCopilotApproval}
          isApplyingRefine={isPending}
          refineMessage={refineMessage}
        />
      )}
    </div>
  );
};
