import type { ReactNode } from "react";
import { cx } from "../cx";
import { Avatar } from "./avatar";
import { Tag } from "./badge";
import { MatchScore } from "./match-score";

export interface CandidateCardProps {
  name: string;
  meta?: string;
  /** Motivos concretos da compatibilidade (texto curto). */
  why?: ReactNode;
  tags?: string[];
  score?: number;
  softAvatar?: boolean;
  compact?: boolean;
  /** Botão de menu no canto (ex.: <Button iconOnly icon="more" .../>). */
  menu?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function CandidateCard({
  name,
  meta,
  why,
  tags,
  score,
  softAvatar,
  compact,
  menu,
  actions,
  className,
}: CandidateCardProps) {
  return (
    <article className={cx("pl-cand", compact && "pl-cand--compact", className)}>
      <div className="pl-cand__head">
        <Avatar name={name} size={compact ? "sm" : "md"} soft={softAvatar} />
        <div className="pl-cand__who">
          <p className="pl-cand__name">{name}</p>
          {meta && <p className="pl-cand__meta">{meta}</p>}
        </div>
        {menu}
      </div>
      {!compact && why && (
        <p className="pl-cand__why">
          <b>Por que combina:</b> {why}
        </p>
      )}
      {!compact && tags && tags.length > 0 && (
        <div className="pl-cand__tags">
          {tags.map((t) => (
            <Tag key={t}>{t}</Tag>
          ))}
        </div>
      )}
      {(score !== undefined || actions) && (
        <div className="pl-cand__foot">
          {score !== undefined && (
            <MatchScore value={score} label={compact ? undefined : "compatível"} />
          )}
          {actions && <div className="pl-cand__actions">{actions}</div>}
        </div>
      )}
    </article>
  );
}
