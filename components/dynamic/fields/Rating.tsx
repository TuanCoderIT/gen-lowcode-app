"use client";

import React from "react";

interface RatingProps {
  value: unknown;
  onChange: (value: number) => void;
}

export const Rating: React.FC<RatingProps> = ({ value, onChange }) => {
  const selected = Number(value) || 0;

  return (
    <div className="flex items-center gap-1" aria-label="Đánh giá từ 1 đến 5 sao">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          aria-label={`${star} sao`}
          className={`text-2xl leading-none transition-colors ${
            star <= selected
              ? "text-amber-500"
              : "text-slate-300 hover:text-amber-300 dark:text-slate-600"
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
};
