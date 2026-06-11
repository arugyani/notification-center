// Errors the HTTP layer turns into status codes.
// Input that's the wrong shape is zod's job (400). These cover input that's
// the right shape but breaks a business rule (422) or points at nothing (404).

export class NotFoundError extends Error {
  constructor(what: string, id: number) {
    super(`${what} ${id} not found`);
    this.name = "NotFoundError";
  }
}

export class DomainRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainRuleError";
  }
}
