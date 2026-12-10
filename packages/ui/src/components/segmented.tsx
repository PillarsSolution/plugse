"use client";

import { cx } from "../cx";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/** Alternância de visão ou filtro (Lista/Kanban, Todos/Acima de 80%). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Nome do grupo para leitores de tela. */
  label: string;
  className?: string;
}) {
  return (
    <div className={cx("pl-seg", className)} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
