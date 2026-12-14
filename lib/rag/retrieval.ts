
import {
  searchDocumentChunks,
  type RetrievedDocumentChunk,
} from "@/lib/vector/pinecone";

export interface RagSource {
  id: string;
  title: string;
  documentId: string;
  pageNumber: number | null;
  chunkIndex: number | null;
  score: number;
  excerpt: string;
}

export interface RagRetrievalResult {
  context: string;
  sources: RagSource[];
  hasRelevantContext: boolean;
}

interface RetrieveContextParams {
  ownerId: string;
  question: string;
  documentId?: string;
  topK?: number;
}

const MAX_CONTEXT_CHARACTERS = 16000;

// Convert retrieved chunks into context for the AI model.
function buildContext(
  chunks: RetrievedDocumentChunk[]
): RagRetrievalResult {
  const sources: RagSource[] = [];
  const contextParts: string[] = [];

  let totalCharacters = 0;

  for (const chunk of chunks) {
    const text = chunk.text.trim();

    if (!text) continue;

    const section = [
      `[Source ${sources.length + 1}]`,
      `Document: ${chunk.title}`,
      `Page: ${chunk.pageNumber ?? "Unknown"}`,
      "Content:",
      text,
    ].join("\n");

    if (totalCharacters + section.length > MAX_CONTEXT_CHARACTERS) {
      break;
    }

    sources.push({
      id: chunk.id,
      title: chunk.title,
      documentId: chunk.documentId,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      score: chunk.score,
      excerpt: chunk.text.slice(0, 500),
    });

    contextParts.push(section);

    totalCharacters += section.length;
  }

  return {
    context: contextParts.join("\n\n---\n\n"),
    sources,
    hasRelevantContext: contextParts.length > 0,
  };
}

// Search the user's documents and prepare AI context.
export async function retrieveRelevantContext({
  ownerId,
  question,
  documentId,
  topK = 5,
}: RetrieveContextParams): Promise<RagRetrievalResult> {
  if (!ownerId.trim()) {
    throw new Error("Authenticated user ID is required.");
  }

  if (!question.trim()) {
    throw new Error("Question is required.");
  }

  const chunks = await searchDocumentChunks({
    ownerId,
    query: question.trim(),
    documentId,
    topK,
  });

  return buildContext(chunks);
}
