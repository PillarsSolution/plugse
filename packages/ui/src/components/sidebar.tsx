import { Fragment, type ReactNode } from "react";
import { cx } from "../cx";
import { Avatar } from "./avatar";
import { Icon, type IconName } from "./icons";

export interface NavItem {
  label: string;
  href: string;
  icon: IconName;
  badge?: number;
  current?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Navegação lateral do app (fundo claro no tema claro, navy no escuro). */
export function Sidebar({
  logo,
  groups,
  user,
  className,
  renderLink,
}: {
  /** Logo. Para trocar por tema, use as classes pl-nav__logo-claro e pl-nav__logo-escuro. */
  logo: ReactNode;
  groups: NavGroup[];
  user?: { name: string; detail?: string };
  className?: string;
  /** Troca o <a> pelo Link do framework; use className "pl-nav__item" e aria-current. */
  renderLink?: (item: NavItem, content: ReactNode) => ReactNode;
}) {
  return (
    <nav className={cx("pl-nav", className)} aria-label="Principal">
      <div className="pl-nav__logo">{logo}</div>
      {groups.map((g) => (
        <div className="pl-nav__group" key={g.label}>
          <span className="pl-nav__label">{g.label}</span>
          {g.items.map((item) => {
            const content = (
              <>
                <Icon name={item.icon} />
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="pl-nav__badge">{item.badge}</span>
                )}
              </>
            );
            return renderLink ? (
              <Fragment key={item.href}>{renderLink(item, content)}</Fragment>
            ) : (
              <a
                key={item.href}
                className="pl-nav__item"
                href={item.href}
                aria-current={item.current ? "page" : undefined}
              >
                {content}
              </a>
            );
          })}
        </div>
      ))}
      {user && (
        <div className="pl-nav__foot">
          <Avatar name={user.name} size="sm" soft />
          <div>
            <b>{user.name}</b>
            {user.detail}
          </div>
        </div>
      )}
    </nav>
  );
}
