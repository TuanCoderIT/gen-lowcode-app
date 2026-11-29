"use client";

import React, { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { restorePreviousSpecAction } from "@/server/actions/specHistoryActions";

export const RestoreSpecButton: React.FC<{ appId: string }> = ({ appId }) => {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const restore = () => {
    if (!window.confirm("Khôi phục cấu trúc ứng dụng về phiên bản trước lần thay đổi gần nhất?")) {
      return;
    }
    startTransition(async () => {
      const result = await restorePreviousSpecAction(appId);
      if (result.success) window.location.reload();
      else setError(result.error ?? "Không thể khôi phục.");
    });
  };

  return (
    <div className="space-y-1">
      <Button type="button" variant="outline" size="sm" disabled={isPending} onClick={restore}>
        Khôi phục cấu trúc trước đó
      </Button>
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
};
