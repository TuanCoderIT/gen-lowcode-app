"use client";

import React, { useState } from "react";
import { Loader2, FileCheck2, ExternalLink, X, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { uploadFileAction } from "@/server/actions/runtimeActions";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
} from "@/lib/uploads/allowedFiles";

interface FileUploadProps {
  appId?: string;
  value: unknown;
  onChange: (value: string) => void;
  id?: string;
}

interface FileMetadata {
  name: string;
  url: string;
  size?: number;
  type?: string;
}

function readMetadata(value: unknown): FileMetadata | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "name" in parsed &&
      "url" in parsed
    ) {
      return parsed as FileMetadata;
    }
  } catch {
    return { name: value, url: value };
  }
  return null;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  appId,
  value,
  onChange,
  id,
}) => {
  const metadata = readMetadata(value);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);

    if (!appId) {
      setErrorMessage("Không xác định được ứng dụng để tải tệp lên.");
      event.target.value = "";
      return;
    }

    // Kiểm tra dung lượng sơ bộ ở client
    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMessage(`Dung lượng tệp vượt quá ${MAX_UPLOAD_MB}MB. Vui lòng chọn tệp nhỏ hơn.`);
      return;
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("appId", appId);

      const result = await uploadFileAction(formData);

      if (!result.success || !result.url) {
        setErrorMessage(result.error || "Tải tệp lên thất bại. Vui lòng thử lại.");
        return;
      }

      onChange(
        JSON.stringify({
          name: result.name || file.name,
          url: result.url,
          size: result.size || file.size,
          type: result.type || file.type,
        } satisfies FileMetadata)
      );
    } catch {
      setErrorMessage("Đã xảy ra lỗi trong quá trình tải tệp. Vui lòng thử lại.");
    } finally {
      setIsUploading(false);
      // Reset input value để cho phép chọn lại cùng 1 file nếu muốn
      event.target.value = "";
    }
  };

  const updateUrl = (url: string) => {
    setErrorMessage(null);
    if (!url.trim()) {
      onChange("");
      return;
    }
    onChange(
      JSON.stringify({
        name: metadata?.name || "Tệp đính kèm",
        url: url.trim(),
        size: metadata?.size,
        type: metadata?.type,
      })
    );
  };

  const clearFile = () => {
    setErrorMessage(null);
    onChange("");
  };

  return (
    <div className="space-y-2">
      {metadata?.url ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/80 p-3 text-sm">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <FileCheck2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div className="truncate">
              <a
                href={metadata.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-800 hover:text-slate-950 hover:underline"
              >
                <span className="truncate">{metadata.name || "Xem tệp"}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </a>
              {metadata.size && (
                <p className="text-[11px] text-slate-500">
                  {formatFileSize(metadata.size)}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={clearFile}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors"
            title="Xóa tệp đính kèm"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative">
            <Input
              id={id}
              type="file"
              accept={ALLOWED_UPLOAD_EXTENSIONS.join(",")}
              disabled={isUploading}
              onChange={handleFileChange}
              className="h-10 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200 cursor-pointer"
            />
            {isUploading && (
              <div className="absolute inset-0 flex items-center justify-center rounded-md bg-white/80 backdrop-blur-xs">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-slate-600" />
                <span className="text-xs font-medium text-slate-700">Đang lưu trữ tệp...</span>
              </div>
            )}
          </div>
          <Input
            value={metadata?.url || ""}
            onChange={(event) => updateUrl(event.target.value)}
            placeholder="Hoặc dán URL liên kết tệp trực tiếp"
            type="url"
            disabled={isUploading}
            className="text-xs text-slate-600"
          />
        </div>
      )}

      {errorMessage && (
        <p className="flex items-center gap-1 text-xs text-rose-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {errorMessage}
        </p>
      )}
    </div>
  );
};
