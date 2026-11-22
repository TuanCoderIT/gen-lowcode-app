import type { LocaleConfig } from "@/lib/schemas/appSpecSchema";

export const DEFAULT_LOCALE: LocaleConfig = {
  language: "vi",
  currency: "VND",
  timezone: "Asia/Ho_Chi_Minh",
  dateFormat: "DD/MM/YYYY",
};

export function resolveLocale(locale?: Partial<LocaleConfig>): LocaleConfig {
  return {
    ...DEFAULT_LOCALE,
    ...locale,
  };
}

export function getIntlLocale(locale?: Partial<LocaleConfig>) {
  return resolveLocale(locale).language === "en" ? "en-US" : "vi-VN";
}

export function formatNumber(
  value: number | string | null | undefined,
  locale?: Partial<LocaleConfig>
) {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);

  return new Intl.NumberFormat(getIntlLocale(locale)).format(number);
}

export function formatCurrency(
  value: number | string | null | undefined,
  locale?: Partial<LocaleConfig>
) {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  const config = resolveLocale(locale);

  return new Intl.NumberFormat(getIntlLocale(config), {
    style: "currency",
    currency: config.currency,
    maximumFractionDigits: config.currency === "VND" ? 0 : 2,
  }).format(number);
}

function getDateParts(date: Date, config: LocaleConfig) {
  const parts = new Intl.DateTimeFormat(getIntlLocale(config), {
    timeZone: config.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  return Object.fromEntries(
    parts
      .filter((part) => ["year", "month", "day"].includes(part.type))
      .map((part) => [part.type, part.value])
  ) as { year: string; month: string; day: string };
}

export function formatDate(
  value: Date | string | number | null | undefined,
  locale?: Partial<LocaleConfig>
) {
  if (value === null || value === undefined || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const config = resolveLocale(locale);
  const { year, month, day } = getDateParts(date, config);

  if (config.dateFormat === "MM/DD/YYYY") return `${month}/${day}/${year}`;
  if (config.dateFormat === "YYYY-MM-DD") return `${year}-${month}-${day}`;
  return `${day}/${month}/${year}`;
}
