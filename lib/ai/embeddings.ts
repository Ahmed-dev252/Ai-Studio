
const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/embeddings";

interface EmbeddingItem {
  index: number;
  embedding: number[];
}

interface EmbeddingResponse {
  data: EmbeddingItem[];
  model: string;
}

const BATCH_SIZE = 32;

async function requestEmbeddings(
  texts: string[]
): Promise<number[][]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model =
    process.env.OPENROUTER_EMBEDDING_MODEL ??
    "openai/text-embedding-3-small";

  const dimensions = Number(
    process.env.OPENROUTER_EMBEDDING_DIMENSIONS ?? 1536
  );

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is missing.");
  }

  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      input: texts,
      dimensions,
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `OpenRouter embedding failed (${response.status}): ${errorText.slice(0, 1000)}`
    );
  }

  const result =
    (await response.json()) as EmbeddingResponse;

  if (!Array.isArray(result.data)) {
    throw new Error("Invalid embedding response.");
  }

  const sorted = [...result.data].sort(
    (a, b) => a.index - b.index
  );

  if (sorted.length !== texts.length) {
    throw new Error("Embedding response count mismatch.");
  }

  const vectors = sorted.map((item) => {
    if (
      !Array.isArray(item.embedding) ||
      item.embedding.length !== dimensions ||
      !item.embedding.every(Number.isFinite)
    ) {
      throw new Error("Invalid embedding dimensions or values.");
    }

    return item.embedding;
  });

  return vectors;
}

export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const allVectors: number[][] = [];

  // Send smaller batches to avoid oversized API requests.
  for (
    let start = 0;
    start < texts.length;
    start += BATCH_SIZE
  ) {
    const batch = texts.slice(
      start,
      start + BATCH_SIZE
    );

    const vectors = await requestEmbeddings(batch);

    allVectors.push(...vectors);
  }

  return allVectors;
}
