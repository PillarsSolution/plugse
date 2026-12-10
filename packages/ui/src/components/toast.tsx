"use client";

import * as RadixToast from "@radix-ui/react-toast";
import type { ReactNode } from "react";
import { cx } from "../cx";
import { Icon, type IconName } from "./icons";

export type ToastTone = "success" | "info" | "danger";

const TONE_ICON: Record<ToastTone, IconName> = { success: "check", info: "plus", danger: "alert" };

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <RadixToast.Provider swipeDirection="right" label="Notificação">
      {children}
      <RadixToast.Viewport className="pl pl-toast-viewport" />
    </RadixToast.Provider>
  );
}

export interface ToastProps {
  tone?: ToastTone;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Em ms; Infinity mantém aberto. */
  duration?: number;
  children: ReactNode;
  /** Ação curta: "Desfazer", "Ver". */
  action?: { label: string; onClick: () => void };
}

/** Aviso curto. Precisa estar dentro do <ToastProvider>. Falhas usam o tom "danger" (anunciado na hora). */
export function Toast({
  tone = "info",
  open,
  onOpenChange,
  duration,
  children,
  action,
}: ToastProps) {
  return (
    <RadixToast.Root
      className={cx("pl-toast", `pl-toast--${tone}`)}
      type={tone === "danger" ? "foreground" : "background"}
      open={open}
      onOpenChange={onOpenChange}
      duration={duration}
    >
      <span className="pl-toast__icon" aria-hidden="true">
        <Icon name={TONE_ICON[tone]} />
      </span>
      <RadixToast.Description className="pl-toast__msg">{children}</RadixToast.Description>
      {action && (
        <RadixToast.Action
          className="pl-toast__action"
          altText={action.label}
          onClick={action.onClick}
        >
          {action.label}
        </RadixToast.Action>
      )}
    </RadixToast.Root>
  );
}
