"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { Button } from "./button";

// Modal com foco preso, Esc para fechar e retorno do foco pelo Radix; visual pl-modal.

export interface ModalProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Elemento que abre o modal (ex.: <Button>). */
  trigger?: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
}

export function Modal({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  footer,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="pl pl-scrim">
          <Dialog.Content
            className="pl-modal"
            {...(description ? {} : { "aria-describedby": undefined })}
          >
            <div className="pl-modal__head">
              <Dialog.Title className="pl-modal__title">{title}</Dialog.Title>
              <Dialog.Close asChild>
                <Button variant="ghost" size="sm" iconOnly icon="close" aria-label="Fechar" />
              </Dialog.Close>
            </div>
            <div className="pl-modal__body">
              {description && <Dialog.Description>{description}</Dialog.Description>}
              {children}
            </div>
            {footer && <div className="pl-modal__foot">{footer}</div>}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export const ModalClose = Dialog.Close;
