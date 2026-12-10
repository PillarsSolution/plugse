import type { ReactNode } from "react";
import { cx } from "../cx";
import { Icon, type IconName } from "./icons";

export type BadgeTone = "neutral" | "brand" | "navy" | "success" | "danger";

export function Badge({
  tone = "neutral",
  dot,
  icon,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: IconName;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cx("pl-badge", tone !== "neutral" && `pl-badge--${tone}`, className)}>
      {dot && <span className="pl-badge__dot" aria-hidden="true" />}
      {icon && <Icon name={icon} />}
      {children}
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("pl-tag", className)}>{children}</span>;
}
