"use client";

import { useState } from "react";
import { slugify } from "@/modules/core/equipe/slug";

/** Nome da empresa e endereço da página de carreiras, sugerido a partir do nome. */
export function OrganizationFields() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [edited, setEdited] = useState(false);
  return (
    <>
      <label className="pl-field">
        <span className="pl-field__label">Nome da empresa</span>
        <span className="pl-field__control">
          <input
            name="organizationName"
            required
            minLength={2}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!edited) setSlug(slugify(e.target.value));
            }}
          />
        </span>
      </label>
      <label className="pl-field">
        <span className="pl-field__label">Endereço da página de vagas</span>
        <span className="pl-field__control">
          <input
            name="slug"
            required
            minLength={3}
            maxLength={48}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={slug}
            onChange={(e) => {
              setEdited(true);
              setSlug(e.target.value.toLowerCase());
            }}
          />
        </span>
        <span className="pl-field__hint">plugse.com.br/{slug || "sua-empresa"}</span>
      </label>
    </>
  );
}
