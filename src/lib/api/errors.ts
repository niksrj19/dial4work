/** Error shape returned by the backend: { statusCode, code, message, details? } (message already localised). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }

  static async from(res: Response): Promise<ApiError> {
    const body = (await res.json().catch(() => ({}))) as { code?: string; message?: string; details?: unknown };
    return new ApiError(res.status, body.code ?? 'INTERNAL', body.message ?? res.statusText, body.details);
  }
}
