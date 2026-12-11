// Proteção anti-spam para formulários públicos sem login (issue #15):
// 1. Rate limit por janela deslizante sobre hash SHA-256 do IP (nunca armazena IP puro em memória);
// 2. Honeypot invisível para bots simples;
// 3. Verificação server-side do captcha invisível Cloudflare Turnstile (Siteverify).

import { createHash } from "node:crypto";
import { resolverAmbiente, urlBase } from "./ambiente";

type Env = Record<string, string | undefined>;

export interface HeaderLookup {
  get(name: string): string | null;
}

export function extractClientIp(headers: HeaderLookup): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

function hashIp(ip: string): string {
  return createHash("sha256").update(`plugse-rl:${ip}`, "utf8").digest("hex").slice(0, 24);
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();

  check(
    scope: string,
    clientIp: string,
    limit: number,
    windowMs: number,
    nowMs: number = Date.now(),
  ): RateLimitDecision {
    const key = `${scope}:${hashIp(clientIp)}`;
    const cutoff = nowMs - windowMs;
    const existing = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);

    if (existing.length >= limit) {
      this.buckets.set(key, existing);
      const oldest = existing[0] ?? nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    existing.push(nowMs);
    this.buckets.set(key, existing);

    // Limpeza oportunista leve para evitar crescimento indefinido em processos longos
    if (this.buckets.size > 2_000) {
      for (const [k, timestamps] of this.buckets.entries()) {
        const active = timestamps.filter((ts) => ts > cutoff);
        if (active.length === 0) this.buckets.delete(k);
        else this.buckets.set(k, active);
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - existing.length),
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.buckets.clear();
  }
}

export const publicRateLimiter = new SlidingWindowRateLimiter();

export const TURNSTILE_APPLY_ACTION = "job_apply";

interface SiteverifyPayload {
  success?: boolean;
  action?: string;
  hostname?: string;
}

function resolveExpectedHostnames(env: Env): Set<string> {
  const configured = (env.TURNSTILE_HOSTNAMES ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  if (configured.length > 0) {
    const set = new Set(configured);
    if (resolverAmbiente(env) === "producao") {
      set.delete("localhost");
      set.delete("127.0.0.1");
    }
    return set;
  }

  try {
    const host = new URL(urlBase(env)).hostname.toLowerCase();
    if (resolverAmbiente(env) === "producao" && (host === "localhost" || host === "127.0.0.1")) {
      return new Set();
    }
    return new Set([host]);
  } catch {
    return new Set();
  }
}

export type CaptchaDecision =
  { ok: true; mode: "verified" | "bypass_non_prod" } | { ok: false; message: string };

/**
 * Valida o token do captcha invisível Cloudflare Turnstile no servidor.
 * Em produção, exige `TURNSTILE_SECRET_KEY` e valida `success`, `action` e `hostname`.
 * Fora de produção, se a chave ainda não estiver configurada, permite testar localmente.
 */
export async function verifyTurnstileCaptcha(input: {
  token: string | null | undefined;
  remoteIp?: string;
  expectedAction?: string;
  env?: Env;
  fetchImpl?: typeof fetch;
}): Promise<CaptchaDecision> {
  const env = input.env ?? process.env;
  const secret = env.TURNSTILE_SECRET_KEY?.trim() ?? "";
  const expectedAction = input.expectedAction ?? TURNSTILE_APPLY_ACTION;

  if (!secret) {
    if (resolverAmbiente(env) === "producao") {
      return {
        ok: false,
        message: "Verificação de segurança indisponível no momento. Tente novamente em instantes.",
      };
    }
    return { ok: true, mode: "bypass_non_prod" };
  }

  const token = input.token?.trim() ?? "";
  if (!token || token.length > 2048) {
    return {
      ok: false,
      message: "Confirmação anti-spam pendente. Aguarde um segundo e envie novamente.",
    };
  }

  const expectedHostnames = resolveExpectedHostnames(env);
  if (expectedHostnames.size === 0) {
    return {
      ok: false,
      message: "Verificação de segurança indisponível no momento.",
    };
  }

  const fetchFn = input.fetchImpl ?? fetch;
  let payload: SiteverifyPayload;
  try {
    const body = new URLSearchParams({
      secret,
      response: token,
      ...(input.remoteIp ? { remoteip: input.remoteIp } : {}),
    });
    const res = await fetchFn("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    payload = (await res.json()) as SiteverifyPayload;
  } catch {
    return {
      ok: false,
      message: "Não foi possível validar a proteção anti-spam. Tente novamente.",
    };
  }

  const hostname = payload.hostname?.toLowerCase() ?? "";
  if (
    payload.success !== true ||
    payload.action !== expectedAction ||
    !expectedHostnames.has(hostname)
  ) {
    return {
      ok: false,
      message: "Falha na verificação anti-spam. Recarregue a página e tente novamente.",
    };
  }

  return { ok: true, mode: "verified" };
}
