export type DocumentStatus = "uploaded" | "processing" | "ready" | "failed";
export interface DocumentSummary { id: string; name: string; originalName?: string; mimeType: string; sizeBytes: number; status: DocumentStatus; pageCount: number | null; chunkCount: number; createdAt?: string }
