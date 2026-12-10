import type { ReactNode } from "react";
import { cx } from "../cx";
import { Icon, type IconName } from "./icons";

export interface JobMetaItem {
  icon: IconName;
  text: string;
}

/** Linha de dados da vaga (local, regime, salário, horário). */
export function JobMeta({ items, className }: { items: JobMetaItem[]; className?: string }) {
  return (
    <ul className={cx("pl-job__meta", className)}>
      {items.map((i) => (
        <li key={i.text}>
          <Icon name={i.icon} />
          {i.text}
        </li>
      ))}
    </ul>
  );
}

export interface JobStat {
  label: string;
  value: ReactNode;
  detail?: string;
}

export interface JobCardProps {
  title: string;
  meta: JobMetaItem[];
  status?: ReactNode;
  reach?: ReactNode;
  stats?: JobStat[];
  highlight?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function JobCard({
  title,
  meta,
  status,
  reach,
  stats,
  highlight,
  actions,
  className,
}: JobCardProps) {
  return (
    <article className={cx("pl-job", className)}>
      <div className="pl-job__top">
        <div>
          <h3 className="pl-job__title">{title}</h3>
          <JobMeta items={meta} />
        </div>
        {status}
      </div>
      {reach && (
        <p className="pl-job__reach">
          <Icon name="broadcast" />
          <span>{reach}</span>
        </p>
      )}
      {stats && stats.length > 0 && (
        <dl className="pl-job__stats">
          {stats.map((s) => (
            <div className="pl-job__stat" key={s.label}>
              <dt>{s.label}</dt>
              <dd>
                {s.value}
                {s.detail && <small>{s.detail}</small>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {(highlight || actions) && (
        <div className="pl-job__foot">
          {highlight ?? <span />}
          {actions && <div className="pl-cand__actions">{actions}</div>}
        </div>
      )}
    </article>
  );
}
