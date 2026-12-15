"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, ExternalLink, QrCode, Share2, Download } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PublicFieldSettings } from "@/components/dynamic/PublicFieldSettings";
import { getPublicFormSettingsAction } from "@/server/actions/publicFormActions";

interface ShareModalProps {
  appId: string;
  className?: string;
  triggerLabel?: string;
  isInternalOnlyApp?: boolean;
}

type ShareTab = "fields" | "link" | "embed";
type EmbedView = "dashboard" | "form" | "table";

export const ShareModal: React.FC<ShareModalProps> = ({
  appId,
  className,
  triggerLabel,
  isInternalOnlyApp = false,
}) => {
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState<"link" | "embed" | null>(null);
  const [tab, setTab] = useState<ShareTab>(isInternalOnlyApp ? "embed" : "fields");
  const [embedView, setEmbedView] = useState<EmbedView>("dashboard");
  const [showInternalPublicForm, setShowInternalPublicForm] = useState(!isInternalOnlyApp);
  const [isPublicEnabled, setIsPublicEnabled] = useState<boolean>(!isInternalOnlyApp);
  const resolvedTriggerLabel = triggerLabel ?? (isInternalOnlyApp ? "Chia sẻ / Nhúng" : "Chia sẻ biểu mẫu");

  useEffect(() => {
    setShareUrl(`${window.location.origin}/share/${encodeURIComponent(appId)}`);
    getPublicFormSettingsAction(appId).then((res) => {
      if (res.success && res.settings) {
        setIsPublicEnabled(res.settings.isEnabled);
      }
    });
  }, [appId]);

  const embedCode = useMemo(
    () =>
      shareUrl
        ? `<iframe src="${shareUrl.replace("/share/", "/embed/")}?view=${embedView}" title="GenLCDP" width="100%" height="720" frameborder="0"></iframe>`
        : "",
    [embedView, shareUrl]
  );

  const copyText = async (value: string, kind: "link" | "embed") => {
    if (!value) return;
    let success = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = value;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        success = true;
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1800);
    }
  };

  const downloadQRCode = () => {
    if (!shareUrl) return;
    const svgElement = document.getElementById("qr-code-svg") as SVGSVGElement | null;
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = 512;
      canvas.height = 512;
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 512, 512);
        ctx.drawImage(img, 32, 32, 448, 448);
        const pngUrl = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.href = pngUrl;
        downloadLink.download = `qrcode_${appId}.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      }
    };
    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgData)))}`;
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={className}>
          <Share2 className="h-3.5 w-3.5" />
          {resolvedTriggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <DialogHeader>
          <DialogTitle className="text-slate-950 dark:text-slate-100">
            Chia sẻ biểu mẫu công khai
          </DialogTitle>
          <DialogDescription>
            Gửi link, quét mã QR hoặc nhúng biểu mẫu vào website.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 rounded-lg border border-slate-200/80 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950">
          {([
            ["fields", "Trường công khai"],
            ["link", "Link & QR"],
            ["embed", "Nhúng Website"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                tab === value
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "fields" ? (
          isInternalOnlyApp && !showInternalPublicForm ? (
            <div className="space-y-3 rounded-lg border border-slate-200/80 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              <p className="leading-5">
                Ứng dụng này được thiết kế cho <strong>quản trị nội bộ</strong>, không bắt buộc mở biểu mẫu cho người ngoài nhập.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowInternalPublicForm(true)}
              >
                Tùy chọn nâng cao: Mở cấu hình biểu mẫu công khai
              </Button>
            </div>
          ) : (
            <PublicFieldSettings appId={appId} onStatusChange={setIsPublicEnabled} />
          )
        ) : tab === "link" ? (
          !isPublicEnabled ? (
            <div className="space-y-3 rounded-lg border border-slate-200/80 bg-slate-50 p-4 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              <p className="leading-5">
                Biểu mẫu công khai hiện đang <strong>tắt</strong>. Hãy bật chia sẻ ở tab{" "}
                <strong>Trường công khai</strong> để kích hoạt đường dẫn và mã QR.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowInternalPublicForm(true);
                  setTab("fields");
                }}
              >
                Mở cấu hình trường công khai
              </Button>
            </div>
          ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-950">
              <input
                type="text"
                readOnly
                value={shareUrl || "Đang tạo link..."}
                onClick={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 bg-transparent px-2 text-xs text-slate-700 outline-none select-all dark:text-slate-300"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyText(shareUrl, "link")}
                disabled={!shareUrl}
                className="shrink-0 bg-white shadow-xs dark:bg-slate-900"
              >
                {copied === "link" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied === "link" ? "Đã sao chép" : "Sao chép"}
              </Button>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-5 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-700 dark:bg-white">
                {shareUrl ? (
                  <QRCodeSVG
                    id="qr-code-svg"
                    value={shareUrl}
                    size={170}
                    marginSize={1}
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                    level="M"
                  />
                ) : (
                  <div className="flex h-[170px] w-[170px] items-center justify-center text-slate-400">
                    <QrCode className="h-8 w-8 animate-pulse" />
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-500">Quét mã bằng camera điện thoại để mở form</p>
              
              <div className="flex w-full gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={downloadQRCode}
                  disabled={!shareUrl}
                  className="flex-1 text-xs"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Tải mã QR (PNG)
                </Button>
                {shareUrl && (
                  <Button
                    asChild
                    variant="default"
                    size="sm"
                    className="flex-1 bg-slate-900 text-xs text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                  >
                    <a href={shareUrl} target="_blank" rel="noreferrer">
                      Mở biểu mẫu
                      <ExternalLink className="h-3.5 w-3.5 ml-1.5" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
          )
        ) : (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="mb-1.5 block">Chế độ xem nhúng</span>
              <select
                value={embedView}
                onChange={(event) =>
                  setEmbedView(event.target.value as EmbedView)
                }
                className="h-9 w-full rounded-md border border-slate-200/80 bg-white px-3 text-sm outline-none focus:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="dashboard">Thống kê</option>
                <option value="form">Biểu mẫu</option>
                <option value="table">Bảng dữ liệu</option>
              </select>
            </label>
            <p className="text-xs leading-5 text-slate-500">
              Sao chép đoạn mã dưới đây để nhúng chế độ xem vào website.
            </p>
            <textarea
              readOnly
              value={embedCode || "Đang tạo mã nhúng..."}
              rows={5}
              className="w-full resize-none rounded-lg border border-slate-200/80 bg-slate-50 p-3 font-mono text-xs leading-5 text-slate-700 outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
            />
            <Button
              type="button"
              className="w-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              onClick={() => copyText(embedCode, "embed")}
              disabled={!embedCode}
            >
              {copied === "embed" ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied === "embed" ? "Đã sao chép mã nhúng" : "Sao chép mã nhúng"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
