// Disparo de eventos de domínio para o Inngest (ADR-001, issue #15).
// Módulos não importam código uns dos outros: comunicam-se por eventos (ex.: `application.created`).
// Nenhum dado pessoal (nome, e-mail, telefone ou texto do currículo) entra em logs.

import { resolverAmbiente } from "./ambiente";

type Env = Record<string, string | undefined>;

export interface ApplicationCreatedEventData {
  applicationId: string;
  jobId: string;
  candidateId: string;
  organizationId: string;
  resumeKey: string;
}

export interface PlugseEventMap {
  "application.created": ApplicationCreatedEventData;
}

export type PlugseEventName = keyof PlugseEventMap;

export interface InngestEnvelope<K extends PlugseEventName = PlugseEventName> {
  id: string;
  name: K;
  data: PlugseEventMap[K];
  ts: number;
}

export type EventDispatchOutcome = { mode: "sent" } | { mode: "local_log" };

export async function sendInngestEvent<K extends PlugseEventName>(
  name: K,
  data: PlugseEventMap[K],
  options?: {
    id?: string;
    now?: Date;
    env?: Env;
    fetchImpl?: typeof fetch;
  },
): Promise<EventDispatchOutcome> {
  const env = options?.env ?? process.env;
  const now = options?.now ?? new Date();
  const fetchFn = options?.fetchImpl ?? fetch;
  const eventKey = env.INNGEST_EVENT_KEY?.trim() ?? "";
  const customBaseUrl = env.INNGEST_EVENT_API_URL?.trim() ?? "";

  const envelope: InngestEnvelope<K> = {
    id: options?.id ?? `${name}-${now.getTime()}`,
    name,
    data,
    ts: now.getTime(),
  };

  if (!eventKey && !customBaseUrl) {
    if (resolverAmbiente(env) === "producao") {
      throw new Error("INNGEST_EVENT_KEY é obrigatória em produção.");
    }
    console.warn(`[evento inngest dev] ${envelope.name} (${envelope.id})`);
    return { mode: "local_log" };
  }

  const baseUrl = (customBaseUrl || "https://inn.gs").replace(/\/$/, "");
  const keySegment = encodeURIComponent(eventKey || "local");
  const response = await fetchFn(`${baseUrl}/e/${keySegment}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify([envelope]),
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) {
    throw new Error(`Falha ao publicar evento no Inngest (HTTP ${response.status}).`);
  }

  return { mode: "sent" };
}
