export type ApiSuccess<T extends Record<string, unknown> = Record<string, never>> = { success: true } & T;
export interface ApiFailure { success: false; message: string; code?: string }
export type ApiResponse<T extends Record<string, unknown> = Record<string, never>> = ApiSuccess<T> | ApiFailure;
