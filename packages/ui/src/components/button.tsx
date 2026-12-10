import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";
import { Icon, type IconName } from "./icons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: "md" | "sm";
  /** Só ícone: exige aria-label. */
  iconOnly?: boolean;
}

/** Classes do botão, para usar também em links (<a className={buttonClass(...)}>). */
export function buttonClass({ variant = "primary", size = "md", iconOnly }: ButtonStyleProps = {}) {
  return cx(
    "pl-btn",
    `pl-btn--${variant}`,
    size === "sm" && "pl-btn--sm",
    iconOnly && "pl-btn--icon",
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleProps {
  icon?: IconName;
  children?: ReactNode;
}

export function Button({
  variant,
  size,
  iconOnly,
  icon,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(buttonClass({ variant, size, iconOnly }), className)}
      {...rest}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
