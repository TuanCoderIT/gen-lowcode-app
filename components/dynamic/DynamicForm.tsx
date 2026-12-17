"use client";

import React, { useTransition } from "react";
import { useForm, Controller } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookingConfig, EntitySpec, FieldSpec, Workflow } from "@/lib/schemas/appSpecSchema";
import { toBookingIso, wallTime, wallTimeToIso, type TimeSlot } from "@/lib/booking/booking";
import { PublicBookingSlots } from "@/components/dynamic/fields/PublicBookingSlots";
import { buildRuntimeZodSchema } from "@/lib/validation/buildRuntimeZod";
import { DocumentFieldError, prepareDocumentData } from "@/lib/validation/documentFields";
import { LineItemsInput } from "@/components/dynamic/fields/LineItemsInput";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { AddressInput } from "@/components/dynamic/fields/AddressInput";
import { CurrencyInput } from "@/components/dynamic/fields/CurrencyInput";
import { FileUpload } from "@/components/dynamic/fields/FileUpload";
import { MultiSelect } from "@/components/dynamic/fields/MultiSelect";
import { PhoneInput } from "@/components/dynamic/fields/PhoneInput";
import { Rating } from "@/components/dynamic/fields/Rating";
import { TextareaField } from "@/components/dynamic/fields/TextareaField";
import { RelationSelect } from "@/components/dynamic/fields/RelationSelect";
import { SignaturePadField } from "@/components/dynamic/fields/SignaturePadField";
import { VietQRInput } from "@/components/dynamic/fields/VietQRInput";
import { LocationPicker } from "@/components/dynamic/fields/LocationPicker";

interface DynamicFormProps {
  appId?: string;
  entities?: EntitySpec[];
  workflow?: Workflow;
  booking?: BookingConfig;
  publicBooking?: { entityName: string; revision: number };
  timezone?: string;
  fields: FieldSpec[];
  onSubmit: (data: Record<string, unknown>) => Promise<void> | void;
  defaultValues?: Record<string, unknown>;
  loading?: boolean;
  submitText?: string;
  onCancel?: () => void;
}

function getVisibleFields(
  fields: FieldSpec[],
  values: Record<string, unknown>
) {
  return fields.filter((field) => {
    const condition = field.visibleWhen;
    if (!condition) return true;

    const actualValue = values[condition.fieldName];
    const expectedValue = condition.value;
    const matches =
      actualValue === expectedValue ||
      String(actualValue ?? "") === String(expectedValue ?? "");

    return condition.operator === "equals" ? matches : !matches;
  });
}

export const DynamicForm: React.FC<DynamicFormProps> = ({
  appId,
  entities,
  workflow,
  booking,
  publicBooking,
  timezone = "Asia/Ho_Chi_Minh",
  fields,
  onSubmit,
  defaultValues,
  loading: externalLoading,
  submitText = "Lưu thông tin",
  onCancel,
}) => {
  const [isPending, startTransition] = useTransition();
  const loading = externalLoading || isPending;
  const slotsConfig = publicBooking ? booking?.publicSlots : undefined;
  const startField = booking?.startField;
  const endField = booking?.endField;

  const resolver = React.useCallback<Resolver<Record<string, unknown>>>(
    async (values, context, options) => {
      if (slotsConfig && startField && endField && (!values[startField] || !values[endField])) {
        return { values: {}, errors: { [startField]: { type: "required", message: "Vui lòng chọn một khung giờ còn trống." } } };
      }
      const visibleFields = getVisibleFields(fields, values);
      const schema = buildRuntimeZodSchema(visibleFields);
      try {
        return zodResolver(schema)(prepareDocumentData(visibleFields, values), context, options);
      } catch (error) {
        if (!(error instanceof DocumentFieldError)) throw error;
        return { values: {}, errors: { [error.fieldName]: { type: "document", message: error.message } } };
      }
    },
    [fields, slotsConfig, startField, endField]
  );

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<Record<string, unknown>>({
    resolver: resolver as never,
    defaultValues: defaultValues || (booking?.status ? { [booking.status.field]: booking.status.initial } : {}),
  });

  React.useEffect(() => {
    if (defaultValues) {
      reset(defaultValues);
    }
  }, [defaultValues, reset]);

  const watchedValues = watch();
  const visibleFields = React.useMemo(
    () => getVisibleFields(fields, watchedValues),
    [fields, watchedValues]
  );
  const documentPreview = prepareDocumentData(visibleFields, watchedValues, true);
  const selectPublicSlot = React.useCallback((slot?: TimeSlot) => {
    if (!startField || !endField) return;
    setValue(startField, slot?.start ?? "");
    setValue(endField, slot?.end ?? "");
    if (slot) clearErrors([startField, endField]);
  }, [startField, endField, setValue, clearErrors]);

  const onFormSubmit = (data: Record<string, unknown>) => {
    startTransition(async () => {
      await onSubmit(data);
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onFormSubmit)}
      className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
        {visibleFields.map((field) => {
          if (slotsConfig && (field.fieldName === startField || field.fieldName === endField)) return null;
          const errorMsg = errors[field.fieldName]?.message as
            | string
            | undefined;

          const isFullWidth =
            field.dataType === "line_items" ||
            field.component === "SignaturePad" ||
            field.dataType === "signature" ||
            field.component === "VietQRInput" ||
            field.dataType === "vietqr" ||
            field.component === "LocationPicker" ||
            field.dataType === "location";

          return (
            <div
              key={field.fieldName}
              className={
                field.component === "Checkbox"
                  ? "flex items-center space-x-2 pt-6"
                  : isFullWidth
                  ? "flex flex-col space-y-1.5 md:col-span-2"
                  : "flex flex-col space-y-1.5"
              }
            >
              {field.component !== "Checkbox" && (
                <Label
                  htmlFor={field.fieldName}
                  className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  {field.label}
                  {field.required && (
                    <span className="text-red-500 ml-1">*</span>
                  )}
                </Label>
              )}

              {/* Render by Component Type */}
              {field.lineItems ? (
                <Controller control={control} name={field.fieldName} render={({ field: controlField }) => (
                  <LineItemsInput appId={appId} field={field} value={controlField.value} preview={documentPreview[field.fieldName]}
                    onChange={controlField.onChange} disabled={loading} />
                )} />
              ) : field.formula ? (
                <output id={field.fieldName} className="rounded-md border bg-muted px-3 py-2 text-sm">
                  {typeof documentPreview[field.fieldName] === "number"
                    ? Number(documentPreview[field.fieldName]).toLocaleString("vi-VN", { maximumFractionDigits: 6 }) : "—"}
                </output>
              ) : field.relation ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: relationField }) => {
                    const targetEntitySpec = entities?.find(
                      (item) => item.entityName === field.relation!.targetEntity
                    );
                    return (
                      <RelationSelect
                        appId={appId || ""}
                        targetEntity={field.relation!.targetEntity}
                        targetDisplayName={targetEntitySpec?.displayName}
                        targetFields={targetEntitySpec?.fields}
                        entities={entities}
                        displayField={field.relation!.displayField}
                        value={relationField.value as string | undefined}
                        onChange={(value) => {
                          if (slotsConfig && field.fieldName === booking?.resourceField) selectPublicSlot();
                          relationField.onChange(value);
                        }}
                        disabled={loading || !appId}
                      />
                    );
                  }}
                />
              ) : field.component === "Select" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: selectField }) => {
                    const currentStatus = String(selectField.value ?? "");
                    const allowedStatuses = workflow?.transitions
                      .filter((transition) => transition.from === currentStatus)
                      .map((transition) => transition.to) || [];
                    const selectOptions =
                      workflow?.statusField === field.fieldName && currentStatus
                        ? (field.options || []).filter(
                            (option) =>
                              option.value === currentStatus ||
                              allowedStatuses.includes(option.value)
                          )
                        : field.options || [];

                    return (
                    <Select
                      value={(selectField.value as string) || ""}
                      onValueChange={(value) => {
                        if (slotsConfig && field.fieldName === booking?.resourceField) selectPublicSlot();
                        selectField.onChange(value);
                      }}
                    >
                      <SelectTrigger id={field.fieldName}>
                        <SelectValue placeholder={`-- Chọn ${field.label} --`} />
                      </SelectTrigger>
                      <SelectContent>
                        {selectOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    );
                  }}
                />
              ) : field.component === "MultiSelect" || field.dataType === "multiselect" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: multiSelectField }) => (
                    <MultiSelect
                      field={field}
                      value={multiSelectField.value}
                      onChange={multiSelectField.onChange}
                    />
                  )}
                />
              ) : field.component === "Checkbox" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: checkField }) => (
                    <>
                      <Checkbox
                        id={field.fieldName}
                        checked={Boolean(checkField.value)}
                        onCheckedChange={checkField.onChange}
                      />
                      <Label
                        htmlFor={field.fieldName}
                        className="text-sm font-medium cursor-pointer"
                      >
                        {field.label}
                        {field.required && (
                          <span className="text-red-500 ml-1">*</span>
                        )}
                      </Label>
                    </>
                  )}
                />
              ) : field.fieldName === booking?.startField || field.fieldName === booking?.endField ? (
                <Controller control={control} name={field.fieldName} render={({ field: input }) => {
                  const iso = toBookingIso(input.value);
                  return <>
                    <Input id={field.fieldName} type="datetime-local" disabled={loading} onBlur={input.onBlur}
                      value={iso ? wallTime(new Date(iso), timezone) : ""}
                      onChange={(event) => input.onChange(wallTimeToIso(event.target.value, timezone) ?? "")} />
                    <span className="text-xs text-muted-foreground">{timezone}</span>
                  </>;
                }} />
              ) : field.component === "DatePicker" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: dateField }) => {
                    const selectedDate = dateField.value
                      ? new Date(dateField.value as string)
                      : undefined;

                    return (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            id={field.fieldName}
                            className={`w-full justify-start text-left font-normal ${
                              !selectedDate && "text-slate-400"
                            }`}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {selectedDate ? (
                              format(selectedDate, "dd/MM/yyyy")
                            ) : (
                              <span>Chọn ngày...</span>
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={(date) =>
                              dateField.onChange(date ? date.toISOString() : "")
                            }
                          />
                        </PopoverContent>
                      </Popover>
                    );
                  }}
                />
              ) : field.component === "Rating" || field.dataType === "rating" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: ratingField }) => (
                    <Rating
                      value={ratingField.value}
                      onChange={ratingField.onChange}
                    />
                  )}
                />
              ) : field.component === "CurrencyInput" || field.dataType === "currency" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: currencyField }) => (
                    <CurrencyInput
                      id={field.fieldName}
                      name={currencyField.name}
                      value={currencyField.value}
                      onChange={currencyField.onChange}
                      onBlur={currencyField.onBlur}
                    />
                  )}
                />
              ) : field.component === "Textarea" || field.dataType === "textarea" ? (
                <TextareaField
                  id={field.fieldName}
                  placeholder={`Nhập ${field.label.toLowerCase()}`}
                  {...register(field.fieldName)}
                />
              ) : field.component === "AddressInput" || field.dataType === "address" ? (
                <AddressInput
                  id={field.fieldName}
                  placeholder={`Nhập ${field.label.toLowerCase()}`}
                  {...register(field.fieldName)}
                />
              ) : field.component === "FileUpload" || field.dataType === "file" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: fileField }) => (
                    <FileUpload
                      appId={appId}
                      id={field.fieldName}
                      value={fileField.value}
                      onChange={fileField.onChange}
                    />
                  )}
                />
              ) : field.component === "SignaturePad" || field.dataType === "signature" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: sigField }) => (
                    <SignaturePadField
                      id={field.fieldName}
                      value={sigField.value}
                      onChange={sigField.onChange}
                      disabled={loading}
                    />
                  )}
                />
              ) : field.component === "VietQRInput" || field.dataType === "vietqr" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: qrField }) => (
                    <VietQRInput
                      id={field.fieldName}
                      field={field}
                      value={qrField.value}
                      watchedValues={watchedValues}
                      onChange={qrField.onChange}
                      disabled={loading}
                    />
                  )}
                />
              ) : field.component === "LocationPicker" || field.dataType === "location" ? (
                <Controller
                  control={control}
                  name={field.fieldName}
                  render={({ field: locField }) => (
                    <LocationPicker
                      id={field.fieldName}
                      value={locField.value}
                      onChange={locField.onChange}
                      disabled={loading}
                    />
                  )}
                />
              ) : field.component === "PhoneInput" || field.dataType === "phone" ? (
                <PhoneInput
                  id={field.fieldName}
                  placeholder={`Nhập ${field.label.toLowerCase()}`}
                  {...register(field.fieldName)}
                />
              ) : (
                <Input
                  id={field.fieldName}
                  type={
                    field.component === "NumberInput"
                      ? "number"
                      : field.component === "EmailInput"
                      ? "email"
                      : "text"
                  }
                  step={field.component === "NumberInput" ? "any" : undefined}
                  placeholder={`Nhập ${field.label.toLowerCase()}`}
                  {...register(field.fieldName, {
                    valueAsNumber: field.component === "NumberInput",
                  })}
                />
              )}

              {errorMsg && (
                <span className="mt-1 text-xs text-rose-600">{errorMsg}</span>
              )}
            </div>
          );
        })}
      </div>

      {slotsConfig && booking && publicBooking && appId && (
        <div className="space-y-2">
          <PublicBookingSlots appId={appId} entityName={publicBooking.entityName}
            resource={String(watchedValues[booking.resourceField] ?? "")} timezone={timezone}
            config={slotsConfig} selectedStart={toBookingIso(watchedValues[booking.startField])}
            onSelect={selectPublicSlot} revision={publicBooking.revision} disabled={loading} />
          {errors[booking.startField]?.message && <p role="alert" className="text-xs text-rose-600">{errors[booking.startField]?.message as string}</p>}
        </div>
      )}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="w-full sm:w-auto h-10 sm:h-9 text-xs"
          >
            Hủy bỏ
          </Button>
        )}
        <Button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto min-w-[120px] h-10 sm:h-9 text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {loading ? "Đang xử lý..." : submitText}
        </Button>
      </div>
    </form>
  );
};
