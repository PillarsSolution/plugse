"use client";

import * as RadixTabs from "@radix-ui/react-tabs";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "../cx";

// Abas com teclado (setas, Home, End) pelo Radix; visual pelas classes pl-tabs/pl-tab.

export const Tabs = RadixTabs.Root;

export function TabsList({ className, ...rest }: ComponentProps<typeof RadixTabs.List>) {
  return <RadixTabs.List className={cx("pl-tabs", className)} {...rest} />;
}

export function TabsTrigger({
  count,
  className,
  children,
  ...rest
}: ComponentProps<typeof RadixTabs.Trigger> & { count?: number; children: ReactNode }) {
  return (
    <RadixTabs.Trigger className={cx("pl-tab", className)} {...rest}>
      {children}
      {count !== undefined && <span className="pl-tab__count">{count}</span>}
    </RadixTabs.Trigger>
  );
}

export const TabsContent = RadixTabs.Content;
