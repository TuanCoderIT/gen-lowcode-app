"use client";

import React from "react";
import { TextareaField } from "./TextareaField";

export const AddressInput: React.FC<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
> = (props) => (
  <TextareaField
    {...props}
    rows={3}
    placeholder={props.placeholder || "Nhập địa chỉ"}
  />
);
