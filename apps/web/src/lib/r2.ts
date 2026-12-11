import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve, sep } from "node:path";
import { resolverAmbiente, urlBase } from "./ambiente";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
export const PDF_CONTENT_TYPE = "application/pdf";
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // "%PDF-"
const PRESIGN_EXPIRES_SECONDS = 600; // 10 minutos

type Env = Record<string, string | undefined>;

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

export function readR2Config(env: Env = process.env): R2Config | null {
  const accountId = env.R2_ACCOUNT_ID?.trim() ?? "";
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim() ?? "";
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
  const bucketName = env.R2_BUCKET_NAME?.trim() ?? "";
  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) return null;
  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

/** Confere os 5 primeiros bytes do arquivo ("%PDF-"). */
export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_MAGIC.length) return false;
  for (let i = 0; i < PDF_MAGIC.length; i++) {
    if (bytes[i] !== PDF_MAGIC[i]) return false;
  }
  return true;
}

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

/** Gera chave de objeto no R2 escopada por empresa e vaga, sem dados pessoais (LGPD). */
export function buildResumeKey(
  organizationId: string,
  jobId: string,
  fileId: string = randomUUID(),
): string {
  if (!SAFE_ID_RE.test(organizationId) || !SAFE_ID_RE.test(jobId) || !SAFE_ID_RE.test(fileId)) {
    throw new Error("Identificador inválido para chave de currículo.");
  }
  return `curriculos/${organizationId}/${jobId}/${fileId}.pdf`;
}

/** Garante que a chave pertence exatamente à empresa e à vaga da candidatura. */
export function isResumeKeyForJob(key: string, organizationId: string, jobId: string): boolean {
  if (!SAFE_ID_RE.test(organizationId) || !SAFE_ID_RE.test(jobId)) return false;
  const prefix = `curriculos/${organizationId}/${jobId}/`;
  if (!key.startsWith(prefix) || !key.endsWith(".pdf")) return false;
  const filePart = key.slice(prefix.length, -4);
  return SAFE_ID_RE.test(filePart);
}

function sha256Hex(input: string | Uint8Array): string {
  return createHash("sha256").update(input).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function formatAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function encodeS3Path(path: string): string {
  return path
    .split("/")
    .map((segment) => encodeRfc3986(segment))
    .join("/");
}

function deriveSigningKey(secretAccessKey: string, dateStamp: string, region = "auto"): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, "s3");
  return hmacSha256(kService, "aws4_request");
}

/**
 * Gera URL pré-assinada AWS SigV4 (`PUT`) para upload direto do PDF ao Cloudflare R2.
 * O cabeçalho `content-type: application/pdf` entra na assinatura para o R2 recusar outros tipos.
 */
export function presignR2PutUrl(
  config: R2Config,
  objectKey: string,
  options?: { now?: Date; expiresSeconds?: number },
): { uploadUrl: string; headers: Record<string, string>; expiresIn: number } {
  const now = options?.now ?? new Date();
  const expiresIn = options?.expiresSeconds ?? PRESIGN_EXPIRES_SECONDS;
  const { amzDate, dateStamp } = formatAmzDate(now);
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeS3Path(config.bucketName)}/${encodeS3Path(objectKey)}`;
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const signedHeaders = "content-type;host";

  const queryEntries: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${config.accessKeyId}/${credentialScope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expiresIn)],
    ["X-Amz-SignedHeaders", signedHeaders],
  ];
  queryEntries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const canonicalQuery = queryEntries
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const canonicalHeaders = `content-type:${PDF_CONTENT_TYPE}\nhost:${host}\n`;
  const canonicalRequest = [
    "PUT",
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signature = createHmac("sha256", deriveSigningKey(config.secretAccessKey, dateStamp))
    .update(stringToSign, "utf8")
    .digest("hex");

  return {
    uploadUrl: `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`,
    headers: { "Content-Type": PDF_CONTENT_TYPE },
    expiresIn,
  };
}

/** Assina uma requisição de servidor (`GET` / `DELETE`) ao Cloudflare R2 via cabeçalho Authorization SigV4. */
export function buildSignedR2Request(
  config: R2Config,
  method: "GET" | "DELETE",
  objectKey: string,
  options?: { now?: Date; rangeHeader?: string },
): { url: string; headers: Record<string, string> } {
  const now = options?.now ?? new Date();
  const { amzDate, dateStamp } = formatAmzDate(now);
  const host = `${config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeS3Path(config.bucketName)}/${encodeS3Path(objectKey)}`;
  const payloadHash = sha256Hex("");
  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;

  const headerPairs: Array<[string, string]> = [
    ["host", host],
    ["x-amz-content-sha256", payloadHash],
    ["x-amz-date", amzDate],
  ];
  if (options?.rangeHeader) {
    headerPairs.push(["range", options.rangeHeader]);
  }
  headerPairs.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  const canonicalHeaders = headerPairs.map(([k, v]) => `${k}:${v}\n`).join("");
  const signedHeaders = headerPairs.map(([k]) => k).join(";");
  const canonicalRequest = [
    method,
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signature = createHmac("sha256", deriveSigningKey(config.secretAccessKey, dateStamp))
    .update(stringToSign, "utf8")
    .digest("hex");

  const headers: Record<string, string> = {
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (options?.rangeHeader) headers.Range = options.rangeHeader;

  return { url: `https://${host}${canonicalUri}`, headers };
}

// ---------- Fallback local assinado (apenas fora de produção quando R2_* não estão definidas) ----------

function localUploadRoot(): string {
  return resolve(tmpdir(), "plugse-r2-local");
}

function resolveLocalFilePath(objectKey: string): string {
  const root = localUploadRoot();
  const full = resolve(root, ...objectKey.split("/"));
  if (!full.startsWith(`${root}${sep}`)) {
    throw new Error("Caminho de arquivo inválido.");
  }
  return full;
}

function localSigningSecret(env: Env): string {
  return env.BETTER_AUTH_SECRET?.trim() || "plugse-local-dev-upload-secret";
}

export function signLocalUploadToken(
  objectKey: string,
  expiresAtMs: number,
  env: Env = process.env,
): string {
  return createHmac("sha256", localSigningSecret(env))
    .update(`${objectKey}:${expiresAtMs}`, "utf8")
    .digest("hex");
}

export function verifyLocalUploadToken(
  objectKey: string,
  expiresAtMs: number,
  signature: string,
  now: Date = new Date(),
  env: Env = process.env,
): boolean {
  if (!Number.isFinite(expiresAtMs) || expiresAtMs < now.getTime()) return false;
  const expected = signLocalUploadToken(objectKey, expiresAtMs, env);
  if (signature.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(signature, "utf8"), Buffer.from(expected, "utf8"));
}

export async function saveLocalUploadedResume(objectKey: string, bytes: Uint8Array): Promise<void> {
  const filePath = resolveLocalFilePath(objectKey);
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, bytes);
}

export interface UploadTarget {
  uploadUrl: string;
  objectKey: string;
  headers: Record<string, string>;
  expiresIn: number;
  storage: "r2" | "local";
}

/**
 * Cria o destino assinado para upload direto do PDF:
 * - com R2 configurado: URL pré-assinada direta para o bucket Cloudflare R2;
 * - sem R2 fora de produção: rota local assinada por HMAC (para `pnpm dev` e testes);
 * - sem R2 em produção: falha fechada.
 */
export function createResumeUploadTarget(
  organizationId: string,
  jobId: string,
  options?: { env?: Env; now?: Date; fileId?: string },
): UploadTarget {
  const env = options?.env ?? process.env;
  const now = options?.now ?? new Date();
  const objectKey = buildResumeKey(organizationId, jobId, options?.fileId);
  const r2 = readR2Config(env);

  if (r2) {
    const signed = presignR2PutUrl(r2, objectKey, { now });
    return {
      uploadUrl: signed.uploadUrl,
      objectKey,
      headers: signed.headers,
      expiresIn: signed.expiresIn,
      storage: "r2",
    };
  }

  if (resolverAmbiente(env) === "producao") {
    throw new Error("Armazenamento R2 não configurado em produção.");
  }

  const expiresIn = PRESIGN_EXPIRES_SECONDS;
  const exp = now.getTime() + expiresIn * 1000;
  const sig = signLocalUploadToken(objectKey, exp, env);
  const query = new URLSearchParams({
    key: objectKey,
    exp: String(exp),
    sig,
  });

  return {
    uploadUrl: `${urlBase(env).replace(/\/$/, "")}/api/candidaturas/upload-local?${query.toString()}`,
    objectKey,
    headers: { "Content-Type": PDF_CONTENT_TYPE },
    expiresIn,
    storage: "local",
  };
}

function parseTotalBytes(contentRange: string | null, contentLength: string | null): number | null {
  if (contentRange) {
    const match = /\/(\d+)$/.exec(contentRange.trim());
    if (match) return Number.parseInt(match[1]!, 10);
  }
  if (contentLength && /^\d+$/.test(contentLength.trim())) {
    return Number.parseInt(contentLength.trim(), 10);
  }
  return null;
}

export type ResumeVerificationResult =
  | { ok: true; sizeBytes: number }
  | { ok: false; reason: "NOT_FOUND" | "TOO_LARGE" | "NOT_PDF" | "STORAGE_ERROR" };

/**
 * Confirma no armazenamento (R2 ou fallback local) que o currículo existe, tem até 5 MB
 * e começa com a assinatura binária real de PDF (`%PDF-`). Se for inválido, apaga o objeto.
 */
export async function verifyUploadedResume(
  objectKey: string,
  options?: { env?: Env; now?: Date; fetchImpl?: typeof fetch },
): Promise<ResumeVerificationResult> {
  const env = options?.env ?? process.env;
  const now = options?.now ?? new Date();
  const fetchFn = options?.fetchImpl ?? fetch;
  const r2 = readR2Config(env);

  if (r2) {
    const getReq = buildSignedR2Request(r2, "GET", objectKey, {
      now,
      rangeHeader: "bytes=0-4",
    });
    let res: Response;
    try {
      res = await fetchFn(getReq.url, {
        method: "GET",
        headers: getReq.headers,
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      return { ok: false, reason: "STORAGE_ERROR" };
    }

    if (res.status === 404) return { ok: false, reason: "NOT_FOUND" };
    if (res.status !== 206 && res.status !== 200) return { ok: false, reason: "STORAGE_ERROR" };

    const totalSize = parseTotalBytes(
      res.headers.get("content-range"),
      res.headers.get("content-length"),
    );
    const headBytes = new Uint8Array(await res.arrayBuffer()).subarray(0, 5);

    const purgeInvalid = async () => {
      try {
        const delReq = buildSignedR2Request(r2, "DELETE", objectKey, { now });
        await fetchFn(delReq.url, {
          method: "DELETE",
          headers: delReq.headers,
          signal: AbortSignal.timeout(8_000),
        });
      } catch {
        // Falha ao limpar objeto inválido não deve expor detalhes internos
      }
    };

    if (totalSize === null || totalSize <= 0 || totalSize > MAX_RESUME_BYTES) {
      await purgeInvalid();
      return { ok: false, reason: "TOO_LARGE" };
    }
    if (!hasPdfMagicBytes(headBytes)) {
      await purgeInvalid();
      return { ok: false, reason: "NOT_PDF" };
    }
    return { ok: true, sizeBytes: totalSize };
  }

  if (resolverAmbiente(env) === "producao") {
    return { ok: false, reason: "STORAGE_ERROR" };
  }

  try {
    const filePath = resolveLocalFilePath(objectKey);
    const info = await stat(filePath);
    if (info.size <= 0 || info.size > MAX_RESUME_BYTES) {
      await rm(filePath, { force: true });
      return { ok: false, reason: "TOO_LARGE" };
    }
    const content = await readFile(filePath);
    if (!hasPdfMagicBytes(content.subarray(0, 5))) {
      await rm(filePath, { force: true });
      return { ok: false, reason: "NOT_PDF" };
    }
    return { ok: true, sizeBytes: info.size };
  } catch {
    return { ok: false, reason: "NOT_FOUND" };
  }
}
