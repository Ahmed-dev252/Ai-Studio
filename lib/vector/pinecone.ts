
import { Pinecone } from "@pinecone-database/pinecone";
import type { DocumentChunk } from "@/lib/rag/chunking";

let cachedClient: Pinecone | null = null;

const UPSERT_BATCH_SIZE = 50;
const DELETE_BATCH_SIZE = 100;

function getPineconeClient(): Pinecone {
  if (cachedClient) {
    return cachedClient;
  }

  const apiKey = process.env.PINECONE_API_KEY;

  if (!apiKey) {
    throw new Error("PINECONE_API_KEY is missing.");
  }

  cachedClient = new Pinecone({ apiKey });

  return cachedClient;
}

function getIndexName(): string {
  const name = process.env.PINECONE_INDEX;

  if (!name) {
    throw new Error("PINECONE_INDEX is missing.");
  }

  return name;
}

function getUserNamespace(ownerId: string): string {
  if (!ownerId.trim()) {
    throw new Error("Owner ID is required.");
  }

  return `user-${ownerId}`;
}

function getDocumentPrefix(documentId: string): string {
  if (!documentId.trim()) {
    throw new Error("Document ID is required.");
  }

  return `${documentId}-chunk-`;
}

// Get the schema-based document index for one user.
function getDocumentIndex(ownerId: string) {
  const client = getPineconeClient();

  return client.index({
    name: getIndexName(),
    namespace: getUserNamespace(ownerId),
  });
}

// Validate chunks before uploading.
function validateChunks(chunks: DocumentChunk[]): void {
  for (const chunk of chunks) {
    if (
      !chunk.id.trim() ||
      !chunk.text.trim() ||
      !Number.isSafeInteger(chunk.pageNumber) ||
      chunk.pageNumber < 1 ||
      !Number.isSafeInteger(chunk.chunkIndex) ||
      chunk.chunkIndex < 0
    ) {
      throw new Error("Invalid document chunk.");
    }
  }
}

// Upload documents using Pinecone Documents API.
// Pinecone automatically generates embeddings from chunk_text.
export async function upsertDocumentChunks(params: {
  ownerId: string;
  documentId: string;
  fileName: string;
  chunks: DocumentChunk[];
}): Promise<void> {
  const {
    ownerId,
    documentId,
    fileName,
    chunks,
  } = params;

  if (!documentId.trim() || !fileName.trim()) {
    throw new Error("Document ID and file name are required.");
  }

  validateChunks(chunks);

  if (chunks.length === 0) {
    return;
  }

  const index = getDocumentIndex(ownerId);

  // Integrated embedding indexes support up to 96
  // documents per upsert request.
  for (
    let start = 0;
    start < chunks.length;
    start += UPSERT_BATCH_SIZE
  ) {
    const chunkBatch = chunks.slice(
      start,
      start + UPSERT_BATCH_SIZE
    );

    const documents = chunkBatch.map((chunk) => ({
      _id: chunk.id,

      // Schema field: String + Full-text search.
      title: fileName,

      // Schema field: Integrated dense embedding + Full-text search.
      chunk_text: chunk.text,

      // Additional filterable document metadata.
      ownerId,
      documentId,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
    }));

    const result = await index.documents.upsert({
      documents,
    });

    if (result.upsertedCount !== documents.length) {
      throw new Error(
        "Pinecone did not upsert all document chunks."
      );
    }
  }
}

// List all chunk IDs belonging to one document.
async function listDocumentChunkIds(
  ownerId: string,
  documentId: string
): Promise<string[]> {
  const index = getDocumentIndex(ownerId);

  const prefix = getDocumentPrefix(documentId);

  const ids: string[] = [];

  let paginationToken: string | undefined;

  do {
    const page = await index.documents.list({
      prefix,
      limit: 100,
      ...(paginationToken
        ? { paginationToken }
        : {}),
    });

    for (const item of page.documents ?? []) {
      if (typeof item._id === "string") {
        ids.push(item._id);
      }
    }

    paginationToken = page.pagination?.next;
  } while (paginationToken);

  return ids;
}

// Delete selected Pinecone document IDs in batches.
async function deleteDocumentIds(
  ownerId: string,
  ids: string[]
): Promise<void> {
  if (ids.length === 0) {
    return;
  }

  const index = getDocumentIndex(ownerId);

  for (
    let start = 0;
    start < ids.length;
    start += DELETE_BATCH_SIZE
  ) {
    const batch = ids.slice(
      start,
      start + DELETE_BATCH_SIZE
    );

    await index.documents.delete({
      ids: batch,
    });
  }
}

// Delete all chunks belonging to a document.
export async function deleteDocumentChunks(params: {
  ownerId: string;
  documentId: string;
}): Promise<void> {
  const { ownerId, documentId } = params;

  const ids = await listDocumentChunkIds(
    ownerId,
    documentId
  );

  await deleteDocumentIds(ownerId, ids);
}

// Remove old chunks after the new chunks have been uploaded.
export async function deleteStaleDocumentChunks(params: {
  ownerId: string;
  documentId: string;
  keepChunkIds: string[];
}): Promise<void> {
  const {
    ownerId,
    documentId,
    keepChunkIds,
  } = params;

  const prefix = getDocumentPrefix(documentId);

  if (
    keepChunkIds.some((id) => !id.startsWith(prefix))
  ) {
    throw new Error(
      "A chunk ID does not belong to this document."
    );
  }

  const currentIds = await listDocumentChunkIds(
    ownerId,
    documentId
  );

  const keepIds = new Set(keepChunkIds);

  const staleIds = currentIds.filter(
    (id) => !keepIds.has(id)
  );

  await deleteDocumentIds(ownerId, staleIds);
}


export interface RetrievedDocumentChunk {
  id: string;
  score: number;
  title: string;
  text: string;
  documentId: string;
  pageNumber: number | null;
  chunkIndex: number | null;
}

// Search document chunks using Pinecone integrated embeddings.
export async function searchDocumentChunks(params: {
  ownerId: string;
  query: string;
  documentId?: string;
  topK?: number;
}): Promise<RetrievedDocumentChunk[]> {
  const {
    ownerId,
    query,
    documentId,
    topK = 5,
  } = params;

  if (!query.trim()) {
    throw new Error("Search query is required.");
  }

  if (!Number.isSafeInteger(topK) || topK < 1 || topK > 10) {
    throw new Error("topK must be between 1 and 10.");
  }

  const index = getDocumentIndex(ownerId);

  const filter = documentId
    ? { documentId: { $eq: documentId } }
    : undefined;

  const result = await index.documents.search({
    scoreBy: [
      {
        type: "embed",
        field: "chunk_text",
        query: query.trim(),
      },
      
    ],
    topK,
    includeFields: [
      "title",
      "chunk_text",
      "documentId",
      "pageNumber",
      "chunkIndex",
    ],
    ...(filter ? { filter } : {}),
  });

  return result.matches
    .map((match) => {
      const item = match as unknown as Record<string, unknown>;

      return {
        id: typeof item._id === "string" ? item._id : "",
        score: typeof item._score === "number" ? item._score : 0,
        title: typeof item.title === "string" ? item.title : "",
        text: typeof item.chunk_text === "string"
          ? item.chunk_text
          : "",
        documentId: typeof item.documentId === "string"
          ? item.documentId
          : "",
        pageNumber: typeof item.pageNumber === "number"
          ? item.pageNumber
          : null,
        chunkIndex: typeof item.chunkIndex === "number"
          ? item.chunkIndex
          : null,
      };
    })
    .filter((chunk) => chunk.id && chunk.text);
}
