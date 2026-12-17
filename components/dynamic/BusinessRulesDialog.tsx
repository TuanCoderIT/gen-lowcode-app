"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { BusinessAction, BusinessRules, EntitySpec, FieldSpec } from "@/lib/schemas/appSpecSchema";
import { saveBusinessRulesAction } from "@/server/actions/businessActions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const selectStyle = "h-9 max-w-full rounded-md border bg-background px-2 text-sm";
type Scalar = BusinessAction["conditions"][number]["value"];
type Assignment = BusinessAction["updates"][number];

function FieldPicker({ fields, value, onChange, label }: {
  fields: Pick<FieldSpec, "fieldName" | "label">[]; value: string; onChange: (value: string) => void; label: string;
}) {
  return (
    <select aria-label={label} className={selectStyle} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{label}</option>
      {fields.map((field) => <option key={field.fieldName} value={field.fieldName}>{field.label}</option>)}
    </select>
  );
}

function StockAdjustmentFields({ action, entity, entities, onChange }: {
  action: BusinessAction; entity: EntitySpec; entities: EntitySpec[]; onChange: (action: BusinessAction) => void;
}) {
  const lists = entity.fields.filter((field) => field.lineItems?.columns.some((column) => column.relation)
    && field.lineItems.columns.some((column) => column.dataType === "number"));
  if (!lists.length && !action.stockAdjustment) return null;
  const value = action.stockAdjustment;
  const columns = lists.find((field) => field.fieldName === value?.itemsField)?.lineItems?.columns ?? [];
  const targetName = columns.find((column) => column.fieldName === value?.productColumn)?.relation?.targetEntity;
  const target = entities.find((item) => item.entityName === targetName && item !== entity);
  return (
    <div className="space-y-2 border-t pt-3">
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={Boolean(value)} onChange={(event) => onChange({
          ...action,
          allowBatch: event.target.checked ? false : action.allowBatch,
          stockAdjustment: event.target.checked ? { direction: "decrease", itemsField: "", productColumn: "", quantityColumn: "", stockField: "" } : undefined,
        })} />
        Cập nhật tồn kho khi chốt
      </label>
      {value && <>
        <p className="text-sm text-muted-foreground">Thêm điều kiện trạng thái ban đầu và chọn một trạng thái đích. Sau khi chốt, chứng từ được khóa.</p>
        <div className="flex flex-wrap gap-2">
          <select className={selectStyle} aria-label="Chiều cập nhật tồn kho" value={value.direction}
            onChange={(event) => onChange({ ...action, stockAdjustment: { ...value, direction: event.target.value === "increase" ? "increase" : "decrease" } })}>
            <option value="decrease">Trừ tồn</option><option value="increase">Cộng tồn</option>
          </select>
          <FieldPicker fields={lists} value={value.itemsField} label="Bảng dòng hàng" onChange={(itemsField) =>
            onChange({ ...action, stockAdjustment: { ...value, itemsField, productColumn: "", quantityColumn: "", stockField: "" } })} />
          <FieldPicker fields={columns.filter((column) => column.relation)} value={value.productColumn} label="Cột liên kết mặt hàng" onChange={(productColumn) =>
            onChange({ ...action, stockAdjustment: { ...value, productColumn, stockField: "" } })} />
          <FieldPicker fields={columns.filter((column) => column.dataType === "number")} value={value.quantityColumn} label="Cột số lượng" onChange={(quantityColumn) =>
            onChange({ ...action, stockAdjustment: { ...value, quantityColumn } })} />
          <FieldPicker fields={target?.fields.filter((field) => field.dataType === "number" && !field.formula && !field.relation) ?? []}
            value={value.stockField} label="Trường tồn kho" onChange={(stockField) =>
              onChange({ ...action, stockAdjustment: { ...value, stockField } })} />
        </div>
      </>}
    </div>
  );
}

function ValueInput({ field, value, onChange }: {
  field?: FieldSpec; value: Scalar; onChange: (value: Scalar) => void;
}) {
  if (field?.options?.length && !field.relation) return (
    <select aria-label="Giá trị" className={selectStyle} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)}>
      <option value="">Chọn giá trị</option>
      {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
  if (field?.dataType === "boolean") return (
    <select aria-label="Giá trị" className={selectStyle} value={String(value)} onChange={(event) => onChange(event.target.value === "true")}>
      <option value="">Chọn giá trị</option><option value="true">Có</option><option value="false">Không</option>
    </select>
  );
  const numeric = ["number", "currency", "rating"].includes(field?.dataType ?? "");
  return <Input aria-label="Giá trị" className="w-40" type={numeric ? "number" : "text"} value={String(value ?? "")} onChange={(event) => {
    const next = event.target.value;
    onChange(numeric && next !== "" ? Number(next) : next);
  }} />;
}

function Assignments({ title, source, target, values, onChange }: {
  title: string; source: FieldSpec[]; target: FieldSpec[]; values: Assignment[]; onChange: (items: Assignment[]) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{title}</p>
      {values.map((item, index) => {
        const update = (replacement: Assignment) => onChange(values.map((value, i) => i === index ? replacement : value));
        const field = target.find((candidate) => candidate.fieldName === item.field);
        return (
          <div key={index} className="flex flex-wrap items-center gap-2">
            <FieldPicker fields={target} value={item.field} label="Trường cần ghi" onChange={(field) => update({ ...item, field })} />
            <select aria-label="Nguồn giá trị" className={selectStyle} value={item.value.kind} onChange={(event) => {
              const kind = event.target.value;
              if (kind === "literal") update({ ...item, value: { kind, value: "" } });
              if (kind === "field") update({ ...item, value: { kind, field: "" } });
              if (kind === "recordId" || kind === "userId") update({ ...item, value: { kind } });
              if (kind === "calculate") update({ ...item, value: { kind, field: "", operator: "add", operand: 0 } });
            }}>
              <option value="literal">Giá trị cố định</option><option value="field">Sao chép trường nguồn</option>
              <option value="recordId">Mã bản ghi nguồn</option><option value="userId">Người thực hiện</option>
              <option value="calculate">Tính từ trường nguồn</option>
            </select>
            {item.value.kind === "literal" && <ValueInput field={field} value={item.value.value} onChange={(value) => update({ ...item, value: { kind: "literal", value } })} />}
            {item.value.kind === "field" && <FieldPicker fields={source} value={item.value.field} label="Trường nguồn" onChange={(field) => update({ ...item, value: { kind: "field", field } })} />}
            {item.value.kind === "calculate" && (() => {
              const calculation = item.value;
              return <>
                <FieldPicker fields={source} value={calculation.field} label="Trường số nguồn" onChange={(field) => update({ ...item, value: { ...calculation, field } })} />
                <select aria-label="Phép tính" className={selectStyle} value={calculation.operator} onChange={(event) => {
                  const operator = event.target.value;
                  if (operator === "add" || operator === "subtract" || operator === "multiply") update({ ...item, value: { ...calculation, operator } });
                }}>
                  <option value="add">Cộng</option><option value="subtract">Trừ</option><option value="multiply">Nhân</option>
                </select>
                <Input className="w-24" type="number" aria-label="Toán hạng" value={calculation.operand} onChange={(event) => update({ ...item, value: { ...calculation, operand: Number(event.target.value) } })} />
              </>;
            })()}
            <Button size="sm" variant="ghost" onClick={() => onChange(values.filter((_, i) => i !== index))}>Bỏ trường</Button>
          </div>
        );
      })}
      <Button size="sm" variant="outline" onClick={() => onChange([...values, { field: "", value: { kind: "literal", value: "" } }])}>Thêm trường cần ghi</Button>
    </div>
  );
}

export function BusinessRulesDialog({ appId, entity, entities }: { appId: string; entity: EntitySpec; entities: EntitySpec[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<BusinessRules>({ actions: [], managedFields: [] });
  const updateAction = (action: BusinessAction) => setDraft({ ...draft, actions: draft.actions.map((item) => item.id === action.id ? action : item) });
  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (pending) return;
      setOpen(next);
      if (next) {
        setDraft(entity.business ?? { actions: [], managedFields: [] });
        setError("");
      }
    }}>
      <DialogTrigger asChild><Button type="button" variant="outline" size="sm">Hành động nghiệp vụ</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>Hành động nghiệp vụ · {entity.displayName}</DialogTitle></DialogHeader>
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Phân công bản ghi</h3>
          <FieldPicker fields={entity.fields.filter((field) => field.dataType === "string" && field.component === "TextInput" && !field.relation)} value={draft.access?.assignmentField ?? ""} label="Chọn trường lưu người phụ trách" onChange={(assignmentField) => setDraft({
            ...draft, access: assignmentField ? { editors: "assigned", viewers: "assigned", ...draft.access, assignmentField } : undefined,
          })} />
          {draft.access && (
            <div className="flex flex-wrap gap-3">
              {(["editors", "viewers"] as const).map((role) => (
                <label key={role} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={draft.access?.[role] === "assigned"} onChange={(event) => {
                    if (draft.access) setDraft({ ...draft, access: { ...draft.access, [role]: event.target.checked ? "assigned" : "all" } });
                  }} />
                  {role === "editors" ? "Người chỉnh sửa chỉ thấy bản ghi được giao" : "Người xem chỉ thấy bản ghi được giao"}
                </label>
              ))}
            </div>
          )}
        </section>
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Trường chỉ đổi qua hành động</h3>
          {(draft.managedFields.length > 0 || draft.access) && (
            <p className="text-sm text-muted-foreground">
              Khi lưu, các bản ghi cũ giữ nguyên dữ liệu. Quy tắc dùng giá trị ban đầu cho trường được quản lý còn thiếu.
              {draft.access && " Khi giới hạn theo phân công, thành viên chỉ thấy bản ghi sau khi được giao."}
            </p>
          )}
          {draft.managedFields.map((item, index) => {
            const change = (field: string, initialValue: Scalar) => setDraft({ ...draft, managedFields: draft.managedFields.map((entry, i) => i === index ? { field, initialValue } : entry) });
            return <div className="flex flex-wrap items-center gap-2" key={index}>
              <FieldPicker fields={entity.fields} value={item.field} label="Trường được quản lý" onChange={(field) => change(field, "")} />
              <ValueInput field={entity.fields.find((field) => field.fieldName === item.field)} value={item.initialValue} onChange={(value) => change(item.field, value)} />
              <Button size="sm" variant="ghost" onClick={() => setDraft({ ...draft, managedFields: draft.managedFields.filter((_, i) => i !== index) })}>Bỏ trường</Button>
            </div>;
          })}
          <Button size="sm" variant="outline" onClick={() => setDraft({ ...draft, managedFields: [...draft.managedFields, { field: "", initialValue: "" }] })}>Thêm trường và giá trị ban đầu</Button>
        </section>
        {draft.actions.map((action) => {
          const related = action.related;
          const targetName = related?.kind === "create" ? related.entityName
            : related?.kind === "update" ? entity.fields.find((field) => field.fieldName === related.relationField)?.relation?.targetEntity : undefined;
          const target = entities.find((item) => item.entityName === targetName);
          return <section key={action.id} className="space-y-3 rounded-md border p-3">
            <div className="flex flex-wrap gap-2">
              <Input className="w-60" aria-label="Tên hành động" placeholder="Tên nút hành động" value={action.label} onChange={(event) => updateAction({ ...action, label: event.target.value })} />
              <select aria-label="Vai trò tối thiểu" className={selectStyle} value={action.minimumRole} onChange={(event) => {
                const minimumRole = event.target.value;
                if (minimumRole === "EDITOR" || minimumRole === "ADMIN" || minimumRole === "OWNER") updateAction({ ...action, minimumRole });
              }}>
                <option value="EDITOR">Người chỉnh sửa</option><option value="ADMIN">Quản trị viên</option><option value="OWNER">Chủ ứng dụng</option>
              </select>
              <Button size="sm" variant="ghost" onClick={() => setDraft({ ...draft, actions: draft.actions.filter((item) => item.id !== action.id) })}>Bỏ hành động</Button>
            </div>
            <p className="text-sm font-medium">Điều kiện thực hiện</p>
            {action.conditions.map((condition, index) => {
              const change = (replacement: typeof condition) => updateAction({ ...action, conditions: action.conditions.map((item, i) => i === index ? replacement : item) });
              return <div key={index} className="flex flex-wrap items-center gap-2">
                <FieldPicker fields={entity.fields} value={condition.field} label="Trường kiểm tra" onChange={(field) => change({ ...condition, field, value: "" })} />
                <select aria-label="So sánh" className={selectStyle} value={condition.operator} onChange={(event) => change({ ...condition, operator: event.target.value as typeof condition.operator })}>
                  <option value="eq">Bằng</option><option value="ne">Khác</option><option value="gt">Lớn hơn</option>
                  <option value="gte">Từ</option><option value="lt">Nhỏ hơn</option><option value="lte">Không quá</option>
                </select>
                <ValueInput field={entity.fields.find((field) => field.fieldName === condition.field)} value={condition.value} onChange={(value) => change({ ...condition, value })} />
                <Button size="sm" variant="ghost" onClick={() => updateAction({ ...action, conditions: action.conditions.filter((_, i) => i !== index) })}>Bỏ điều kiện</Button>
              </div>;
            })}
            <Button size="sm" variant="outline" onClick={() => updateAction({ ...action, conditions: [...action.conditions, { field: "", operator: "eq", value: "" }] })}>Thêm điều kiện</Button>
            <Assignments title="Cập nhật bản ghi hiện tại" source={entity.fields} target={entity.fields} values={action.updates} onChange={(updates) => updateAction({ ...action, updates })} />
            {!related && !action.stockAdjustment && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={action.allowBatch === true}
                  onChange={(event) => updateAction({ ...action, allowBatch: event.target.checked })} />
                Cho phép chạy trên nhiều dòng đã chọn
              </label>
            )}
            <select aria-label="Thao tác trên bản ghi liên quan" className={selectStyle} value={related?.kind ?? ""} onChange={(event) => updateAction({ ...action,
              allowBatch: event.target.value ? false : action.allowBatch,
              related: event.target.value === "create" ? { kind: "create", entityName: "", values: [] }
                : event.target.value === "update" ? { kind: "update", relationField: "", values: [] } : undefined,
            })}>
              <option value="">Không ghi bản ghi liên quan</option><option value="create">Tạo bản ghi liên quan</option><option value="update">Cập nhật bản ghi liên quan</option>
            </select>
            {related?.kind === "create" && <select aria-label="Bảng đích" className={selectStyle} value={related.entityName} onChange={(event) => updateAction({ ...action, related: { ...related, entityName: event.target.value, values: [] } })}>
              <option value="">Chọn bảng đích</option>
              {entities.map((item) => <option key={item.entityName} value={item.entityName}>{item.displayName}</option>)}
            </select>}
            {related?.kind === "update" && <FieldPicker fields={entity.fields.filter((field) => field.relation)} label="Trường liên kết" value={related.relationField} onChange={(relationField) => updateAction({ ...action, related: { ...related, relationField, values: [] } })} />}
            {related && target && <Assignments title="Ghi vào bản ghi liên quan" source={entity.fields} target={target.fields} values={related.values} onChange={(values) => updateAction({ ...action, related: { ...related, values } })} />}
            <StockAdjustmentFields action={action} entity={entity} entities={entities} onChange={updateAction} />
          </section>;
        })}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={pending} onClick={() => setDraft({ ...draft, actions: [...draft.actions, { id: `action_${crypto.randomUUID().replaceAll("-", "_")}`, label: "", minimumRole: "EDITOR", conditions: [], updates: [] }] })}>Thêm hành động</Button>
          <Button size="sm" disabled={pending} onClick={() => startTransition(async () => {
            setError("");
            const result = await saveBusinessRulesAction(appId, entity.entityName, draft);
            if (!result.success) setError(result.error ?? "Không thể lưu cấu hình.");
            else { setOpen(false); router.refresh(); }
          })}>{pending ? "Đang lưu..." : "Lưu cấu hình"}</Button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
