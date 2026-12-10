import { cx } from "../cx";

/** Iniciais: primeira letra do primeiro e do último nome. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]!.charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : "";
  return (first + last).toLocaleUpperCase("pt-BR");
}

export function Avatar({
  name,
  size = "md",
  soft,
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  soft?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "pl-avatar",
        size !== "md" && `pl-avatar--${size}`,
        soft && "pl-avatar--soft",
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
