import type { ReactNode, TableHTMLAttributes } from "react";
import { cx } from "../cx";
import { Avatar } from "./avatar";

/** Tabela com borda, cantos e rolagem (cabeçalho fixo). */
export function Table({ className, children, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="pl-table-wrap">
      <table className={cx("pl-table", className)} {...rest}>
        {children}
      </table>
    </div>
  );
}

/** Célula de pessoa: avatar pequeno, nome e uma linha de apoio. */
export function PersonCell({
  name,
  detail,
  softAvatar,
}: {
  name: string;
  detail?: ReactNode;
  softAvatar?: boolean;
}) {
  return (
    <div className="pl-table__person">
      <Avatar name={name} size="sm" soft={softAvatar} />
      <div>
        <b>{name}</b>
        {detail && <span>{detail}</span>}
      </div>
    </div>
  );
}
