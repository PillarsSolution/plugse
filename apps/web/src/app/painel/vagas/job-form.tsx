"use client";

import { Button, buttonClass, Field, type ButtonVariant } from "@plugse/ui";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { initialFormState, type FormState } from "@/lib/form-state";
import {
  BRAZILIAN_STATES,
  CONTRACT_REGIME_LABEL,
  CONTRACT_REGIMES,
  DEFAULT_BENEFITS,
  SCREENING_QUESTION_TYPE_LABEL,
  SCREENING_QUESTION_TYPES,
  WORK_MODE_LABEL,
  WORK_MODES,
  WORK_SCHEDULE_LABEL,
  WORK_SCHEDULES,
  type ContractRegime,
  type JobStatus,
  type ScreeningQuestion,
  type ScreeningQuestionType,
  type WorkMode,
  type WorkSchedule,
} from "@/modules/core/vagas/catalogo";
import s from "./vagas.module.css";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

export interface JobFormValues {
  id?: string;
  title: string;
  description: string;
  department: string;
  city: string;
  state: string;
  workMode: WorkMode;
  regime: ContractRegime;
  schedule: WorkSchedule;
  salaryMin: string;
  salaryMax: string;
  showSalary: boolean;
  benefits: string[];
  isConfidential: boolean;
  screeningQuestions: ScreeningQuestion[];
  status?: JobStatus;
}

const EMPTY_VALUES: JobFormValues = {
  title: "",
  description: "",
  department: "",
  city: "",
  state: "",
  workMode: "ON_SITE",
  regime: "CLT",
  schedule: "INTEGRAL",
  salaryMin: "",
  salaryMax: "",
  showSalary: true,
  benefits: [],
  isConfidential: false,
  screeningQuestions: [],
};

function FormSubmitButton({
  intent,
  label,
  variant = "primary",
  disabled = false,
}: {
  intent: string;
  label: string;
  variant?: ButtonVariant;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="intent"
      value={intent}
      className={buttonClass({ variant })}
      disabled={pending || disabled}
    >
      {pending ? "Salvando..." : label}
    </button>
  );
}

export function JobForm({
  mode,
  action,
  initialValues,
  canPublish,
  publishBlockedReason,
}: {
  mode: "create" | "edit";
  action: Action;
  initialValues?: JobFormValues;
  canPublish: boolean;
  publishBlockedReason?: string | null;
}) {
  const values = initialValues ?? EMPTY_VALUES;
  const [state, formAction] = useActionState(action, initialFormState);
  const [questions, setQuestions] = useState<ScreeningQuestion[]>(values.screeningQuestions);
  const [nextQuestionSeq, setNextQuestionSeq] = useState(values.screeningQuestions.length + 1);

  const benefitOptions = Array.from(new Set([...DEFAULT_BENEFITS, ...values.benefits]));
  const selectedBenefits = new Set(values.benefits);
  const isClosed = values.status === "CLOSED";
  const showPublishButton =
    mode === "create" || values.status === "DRAFT" || values.status === "PAUSED";

  const addQuestion = () => {
    if (questions.length >= 15) return;
    setQuestions((prev) => [
      ...prev,
      { id: `q-${nextQuestionSeq}`, pergunta: "", tipo: "sim_nao" },
    ]);
    setNextQuestionSeq((n) => n + 1);
  };

  const updateQuestion = (index: number, patch: Partial<ScreeningQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <form action={formAction} className={s.formStack}>
      {values.id && <input type="hidden" name="jobId" value={values.id} />}
      <input
        type="hidden"
        name="screeningQuestions"
        value={JSON.stringify(questions.filter((q) => q.pergunta.trim().length > 0))}
      />

      {state.error && (
        <p role="alert" className={s.alertError}>
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className={s.alertOk}>
          {state.ok}
        </p>
      )}

      <section className={s.section} aria-labelledby="sec-dados">
        <div>
          <h2 id="sec-dados">Dados da vaga</h2>
          <p>Informações principais que descrevem a oportunidade e as responsabilidades.</p>
        </div>
        <div className={s.grid2}>
          <Field label="Título da vaga">
            <input
              name="title"
              required
              minLength={3}
              maxLength={120}
              defaultValue={values.title}
              placeholder="Ex.: Atendente de Loja"
              disabled={isClosed}
            />
          </Field>
          <Field label="Departamento (opcional)">
            <input
              name="department"
              maxLength={80}
              defaultValue={values.department}
              placeholder="Ex.: Operações, Comercial, Financeiro"
              disabled={isClosed}
            />
          </Field>
        </div>
        <Field
          label="Descrição da vaga"
          hint="Explique o dia a dia, requisitos principais e o que a empresa valoriza."
          className={s.textareaField}
        >
          <textarea
            name="description"
            required
            minLength={10}
            defaultValue={values.description}
            className={s.textarea}
            placeholder="Descreva as atividades, horário e requisitos essenciais da vaga..."
            disabled={isClosed}
          />
        </Field>
      </section>

      <section className={s.section} aria-labelledby="sec-local">
        <div>
          <h2 id="sec-local">Local, modelo e contratação</h2>
          <p>Como e onde a pessoa vai trabalhar.</p>
        </div>
        <div className={s.grid3}>
          <Field label="Modelo de trabalho">
            <select name="workMode" defaultValue={values.workMode} disabled={isClosed}>
              {WORK_MODES.map((m) => (
                <option key={m} value={m}>
                  {WORK_MODE_LABEL[m]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Cidade (opcional)">
            <input
              name="city"
              maxLength={80}
              defaultValue={values.city}
              placeholder="Ex.: Campinas"
              disabled={isClosed}
            />
          </Field>
          <Field label="UF (opcional)">
            <select name="state" defaultValue={values.state} disabled={isClosed}>
              <option value="">Selecione</option>
              {BRAZILIAN_STATES.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className={s.grid2}>
          <Field label="Regime de contratação">
            <select name="regime" defaultValue={values.regime} disabled={isClosed}>
              {CONTRACT_REGIMES.map((r) => (
                <option key={r} value={r}>
                  {CONTRACT_REGIME_LABEL[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Jornada">
            <select name="schedule" defaultValue={values.schedule} disabled={isClosed}>
              {WORK_SCHEDULES.map((j) => (
                <option key={j} value={j}>
                  {WORK_SCHEDULE_LABEL[j]}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      <section className={s.section} aria-labelledby="sec-remuneracao">
        <div>
          <h2 id="sec-remuneracao">Faixa salarial e benefícios</h2>
          <p>Informe valores mensais em reais e marque os benefícios oferecidos.</p>
        </div>
        <div className={s.grid2}>
          <Field label="Salário mínimo em R$ (opcional)">
            <input
              name="salaryMin"
              inputMode="numeric"
              pattern="[0-9]*"
              defaultValue={values.salaryMin}
              placeholder="Ex.: 2200"
              disabled={isClosed}
            />
          </Field>
          <Field label="Salário máximo em R$ (opcional)">
            <input
              name="salaryMax"
              inputMode="numeric"
              pattern="[0-9]*"
              defaultValue={values.salaryMax}
              placeholder="Ex.: 2800"
              disabled={isClosed}
            />
          </Field>
        </div>
        <label className={s.checkLabel}>
          <input
            type="checkbox"
            name="hideSalary"
            className="pl-check"
            defaultChecked={!values.showSalary}
            disabled={isClosed}
          />
          <span className={s.checkText}>
            <strong>Ocultar faixa salarial nas páginas públicas</strong>
            <small>Os candidatos verão “Salário a combinar” no anúncio da vaga.</small>
          </span>
        </label>

        <div className={s.checkGrid} role="group" aria-label="Benefícios">
          {benefitOptions.map((benefit) => (
            <label key={benefit} className={s.checkLabel}>
              <input
                type="checkbox"
                name="benefits"
                value={benefit}
                className="pl-check"
                defaultChecked={selectedBenefits.has(benefit)}
                disabled={isClosed}
              />
              <span>{benefit}</span>
            </label>
          ))}
        </div>
      </section>

      <section className={s.section} aria-labelledby="sec-privacidade">
        <div>
          <h2 id="sec-privacidade">Confidencialidade</h2>
          <p>Controle a exibição da marca da empresa no anúncio público.</p>
        </div>
        <label className={s.checkLabel}>
          <input
            type="checkbox"
            name="isConfidential"
            className="pl-check"
            defaultChecked={values.isConfidential}
            disabled={isClosed}
          />
          <span className={s.checkText}>
            <strong>Vaga confidencial</strong>
            <small>
              Oculta o nome e a logo da empresa nas páginas públicas e exibe “Empresa confidencial”.
            </small>
          </span>
        </label>
      </section>

      <section className={s.section} aria-labelledby="sec-perguntas">
        <div className={s.sectionHead}>
          <div>
            <h2 id="sec-perguntas">Perguntas rápidas (opcional)</h2>
            <p>Perguntas curtas respondidas pelo candidato no momento da inscrição.</p>
          </div>
          {!isClosed && (
            <Button
              variant="secondary"
              size="sm"
              icon="plus"
              onClick={addQuestion}
              disabled={questions.length >= 15}
            >
              Adicionar pergunta
            </Button>
          )}
        </div>

        {questions.length > 0 && (
          <div className={s.questionList}>
            {questions.map((q, index) => (
              <div key={q.id} className={s.questionRow}>
                <Field label={`Pergunta ${index + 1}`}>
                  <input
                    value={q.pergunta}
                    maxLength={240}
                    onChange={(e) => updateQuestion(index, { pergunta: e.target.value })}
                    placeholder="Ex.: Você tem disponibilidade para trabalhar aos sábados?"
                    disabled={isClosed}
                  />
                </Field>
                <Field label="Formato da resposta">
                  <select
                    aria-label={`Formato da pergunta ${index + 1}`}
                    value={q.tipo}
                    onChange={(e) =>
                      updateQuestion(index, { tipo: e.target.value as ScreeningQuestionType })
                    }
                    disabled={isClosed}
                  >
                    {SCREENING_QUESTION_TYPES.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {SCREENING_QUESTION_TYPE_LABEL[tipo]}
                      </option>
                    ))}
                  </select>
                </Field>
                {!isClosed && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon="close"
                    onClick={() => removeQuestion(index)}
                    aria-label={`Remover pergunta ${index + 1}`}
                  >
                    Remover
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className={s.footerBar}>
        <div>
          {showPublishButton && !canPublish && publishBlockedReason ? (
            <p role="note">{publishBlockedReason}</p>
          ) : (
            <Link href="/painel/vagas">Voltar para vagas</Link>
          )}
        </div>
        {!isClosed && (
          <div className={s.submitGroup}>
            {mode === "create" ? (
              <>
                <FormSubmitButton intent="draft" label="Salvar rascunho" variant="secondary" />
                <FormSubmitButton
                  intent="publish"
                  label="Publicar vaga"
                  variant="primary"
                  disabled={!canPublish}
                />
              </>
            ) : (
              <>
                {showPublishButton && (
                  <FormSubmitButton
                    intent="publish"
                    label="Salvar e publicar"
                    variant="secondary"
                    disabled={!canPublish}
                  />
                )}
                <FormSubmitButton intent="save" label="Salvar alterações" variant="primary" />
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
