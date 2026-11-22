"use client";

import React from "react";
import { Input } from "@/components/ui/input";

export const PhoneInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement>
> = (props) => <Input {...props} type="tel" inputMode="tel" placeholder={props.placeholder || "Nhập số điện thoại"} />;
