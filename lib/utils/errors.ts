export function getErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}
export class HttpError extends Error {
  constructor(message: string, public statusCode = 500, public code?: string) { super(message); this.name = "HttpError"; }
}
