export class ModuleDisabledError extends Error {
  readonly code = "MODULE_DISABLED";
  constructor(readonly moduleKey: string) {
    super(`O módulo "${moduleKey}" não está ativo para esta empresa.`);
    this.name = "ModuleDisabledError";
  }
}

export class QuotaExceededError extends Error {
  readonly code = "QUOTA_EXCEEDED";
  constructor(
    readonly moduleKey: string,
    readonly quota: string,
    readonly limit: number,
  ) {
    super(`Limite de "${quota}" do módulo "${moduleKey}" atingido (${limit}).`);
    this.name = "QuotaExceededError";
  }
}
