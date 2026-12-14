const OPENROUTER_IMAGE_URL = "https://openrouter.ai/api/v1/images";
const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/images/models";

export interface GeneratedImage {
  buffer: Buffer;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  model: string;
}

interface ImageApiResponse {
  error?: { message?: string };
  data?: Array<{ b64_json?: string; url?: string; media_type?: string }>;
}

function getApiKey() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is missing.");
  return key;
}

function detectImageMimeType(buffer: Buffer): GeneratedImage["mimeType"] | null {
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

export async function listImageModels() {
  const response = await fetch(OPENROUTER_MODELS_URL, {
    headers: { Authorization: `Bearer ${getApiKey()}` },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const body = (await response.json().catch(() => null)) as
    | { data?: Array<{ id?: string; name?: string; description?: string; architecture?: { input_modalities?: string[]; output_modalities?: string[] }; supported_parameters?: Record<string, unknown> }>; error?: { message?: string } }
    | null;
  if (!response.ok || !Array.isArray(body?.data)) {
    throw new Error(body?.error?.message ?? "Unable to load image models.");
  }
  return body.data
    .filter((model) => typeof model.id === "string")
    .map((model) => ({
      id: model.id as string,
      name: model.name ?? model.id as string,
      description: model.description ?? "",
      supportsImageInput: model.architecture?.input_modalities?.includes("image") ?? false,
      supportsImageEditing: Boolean(model.supported_parameters?.input_references),
      supportsAspectRatio: Boolean(model.supported_parameters?.aspect_ratio),
    }));
}

export async function generateImage(params: {
  prompt: string;
  model?: string;
  aspectRatio?: string;
  reference?: { buffer: Buffer; mimeType: string };
}): Promise<GeneratedImage> {
  const model = params.model || process.env.OPENROUTER_IMAGE_MODEL || "google/gemini-3.1-flash-image";
  if (model.length > 160 || !/^[a-zA-Z0-9][a-zA-Z0-9._:/@-]*$/.test(model)) {
    throw new Error("Invalid image model identifier.");
  }
  const payload: Record<string, unknown> = {
    model,
    prompt: params.prompt,
    response_format: "b64_json",
    output_format: "png",
  };
  if (params.aspectRatio) payload.aspect_ratio = params.aspectRatio;
  if (params.reference) {
    payload.input_references = [{
      type: "image_url",
      image_url: {
        url: `data:${params.reference.mimeType};base64,${params.reference.buffer.toString("base64")}`,
      },
    }];
  }

  const response = await fetch(OPENROUTER_IMAGE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      "Content-Type": "application/json",
      "X-OpenRouter-Title": "AI Studio",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(180_000),
  });
  const body = (await response.json().catch(() => null)) as ImageApiResponse | null;
  if (!response.ok) {
    throw new Error(body?.error?.message ?? `Image request failed (HTTP ${response.status}).`);
  }
  const item = body?.data?.[0];
  if (!item?.b64_json || !/^[A-Za-z0-9+/]+={0,2}$/.test(item.b64_json)) throw new Error("The image provider returned no valid base64 image data.");
  const buffer = Buffer.from(item.b64_json, "base64");
  if (!buffer.byteLength || buffer.byteLength > 30 * 1024 * 1024) throw new Error("The generated image is empty or too large to store.");
  const mimeType = detectImageMimeType(buffer);
  if (!mimeType) throw new Error("The image provider returned an unsupported image format.");
  return { buffer, mimeType, model };
}
