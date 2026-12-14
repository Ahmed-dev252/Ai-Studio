export type ImageAssetType = "generated" | "edited" | "uploaded";
export interface ImageSummary { id: string; name: string; assetType: ImageAssetType; prompt?: string; model?: string | null; mimeType: string; previewUrl: string; downloadUrl: string; createdAt?: string }
