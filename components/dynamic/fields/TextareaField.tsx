"use client";

import React from "react";

interface TextareaFieldProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value"> {
  value?: unknown;
}

export const TextareaField: React.FC<TextareaFieldProps> = ({
  value,
  className,
  ...props
}) => (
  <textarea
    {...props}
    {...(value !== undefined
      ? { value: value == null ? "" : String(value) }
      : {})}
    className={`min-h-24 w-full resize-y rounded-md border border-slate-200/80 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${className || ""}`}
  />
);
