"use client";

import React from "react";
import { ShareModal } from "@/components/dynamic/ShareModal";

interface PublicShareButtonProps {
  appId: string;
  className?: string;
  isInternalOnlyApp?: boolean;
}

export const PublicShareButton: React.FC<PublicShareButtonProps> = (props) => (
  <ShareModal {...props} />
);
