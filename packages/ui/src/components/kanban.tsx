import type { ReactNode } from "react";
import { cx } from "../cx";
import { Icon } from "./icons";

export function Board({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("pl-board", className)}>{children}</div>;
}

export function Column({
  title,
  count,
  done,
  onAdd,
  addLabel = "Adicionar candidato",
  children,
}: {
  title: string;
  count?: number;
  done?: boolean;
  onAdd?: () => void;
  addLabel?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cx("pl-col", done && "pl-col--done")} aria-label={title}>
      <header className="pl-col__head">
        <h3 className="pl-col__title">{title}</h3>
        {count !== undefined && <span className="pl-col__count">{count}</span>}
      </header>
      {children}
      {onAdd && (
        <button type="button" className="pl-col__add" onClick={onAdd}>
          <Icon name="plus" />
          {addLabel}
        </button>
      )}
    </section>
  );
}
