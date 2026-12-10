// Extração pura de FormData para JobInput (compartilhada entre server actions e testes).

import { field } from "@/lib/form-state";
import { isContractRegime, isWorkMode, isWorkSchedule, parseScreeningQuestions } from "./catalogo";
import { JobError } from "./erros";
import type { JobInput } from "./servico";

function parseSalaryField(raw: string, label: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d+$/.test(trimmed)) {
    throw new JobError("INVALID_INPUT", `${label} deve conter apenas números inteiros em reais.`);
  }
  return Number.parseInt(trimmed, 10);
}

export function jobInputFromFormData(formData: FormData): JobInput {
  const rawMode = field(formData, "workMode") || "ON_SITE";
  if (!isWorkMode(rawMode)) {
    throw new JobError("INVALID_INPUT", "Escolha um modelo de trabalho válido.");
  }

  const rawRegime = field(formData, "regime") || "CLT";
  if (!isContractRegime(rawRegime)) {
    throw new JobError("INVALID_INPUT", "Escolha um regime de contratação válido.");
  }

  const rawSchedule = field(formData, "schedule") || "INTEGRAL";
  if (!isWorkSchedule(rawSchedule)) {
    throw new JobError("INVALID_INPUT", "Escolha uma jornada válida.");
  }

  const benefits = formData
    .getAll("benefits")
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean);

  const hideSalary = formData.get("hideSalary") === "on";
  const isConfidential = formData.get("isConfidential") === "on";

  return {
    title: field(formData, "title"),
    description: field(formData, "description"),
    department: field(formData, "department"),
    city: field(formData, "city"),
    state: field(formData, "state"),
    workMode: rawMode,
    regime: rawRegime,
    schedule: rawSchedule,
    salaryMin: parseSalaryField(field(formData, "salaryMin"), "O salário mínimo"),
    salaryMax: parseSalaryField(field(formData, "salaryMax"), "O salário máximo"),
    showSalary: !hideSalary,
    benefits,
    isConfidential,
    screeningQuestions: parseScreeningQuestions(field(formData, "screeningQuestions")),
  };
}
