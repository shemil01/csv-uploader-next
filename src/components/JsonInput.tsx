"use client";

import React from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export default function JsonInput({ value, onChange }: Props) {
  return (
    <textarea
      className="w-full p-4 border rounded-md h-80 focus:outline-none"
      placeholder="Paste JSON array here..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
