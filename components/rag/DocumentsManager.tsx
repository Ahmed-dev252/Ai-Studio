
"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";

import DocumentUpload from "./DocumentUpload";
import DocumentList, {
  type DocumentListItem,
} from "./DocumentList";

interface ApiDocument {
  _id?: string;
  id?: string;
  name?: string;
  fileName?: string;
  originalName?: string;
  filename?: string;
  size?: number;
  fileSize?: number;
  status?: string;
  pageCount?: number;
  pages?: number;
  chunkCount?: number;
  createdAt?: string;
}

interface DocumentsResponse {
  documents?: ApiDocument[];
  data?: {
    documents?: ApiDocument[];
  };
  message?: string;
}

const VALID_STATUSES = [
  "uploaded",
  "processing",
  "ready",
  "failed",
] as const;

function normalizeDocument(
  document: ApiDocument
): DocumentListItem | null {
  const id = document._id || document.id;

  if (!id) return null;

  const status = VALID_STATUSES.includes(
    document.status as (typeof VALID_STATUSES)[number]
  )
    ? (document.status as DocumentListItem["status"])
    : "uploaded";

  return {
    id,
    name:
      document.originalName ||
      document.name ||
      document.fileName ||
      document.filename ||
      "Untitled document",
    size: document.size ?? document.fileSize ?? 0,
    status,
    pageCount: document.pageCount ?? document.pages,
    chunkCount: document.chunkCount,
    createdAt: document.createdAt,
  };
}

export default function DocumentsManager() {
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Fetch documents from MongoDB API.
  const loadDocuments = useCallback(async () => {
    setError("");

    try {
      const response = await fetch("/api/documents", {
        method: "GET",
        cache: "no-store",
      });

      const data = (await response.json()) as DocumentsResponse;

      if (!response.ok) {
        throw new Error(data.message || "Failed to load documents.");
      }

      const items = data.documents ?? data.data?.documents ?? [];

      setDocuments(
        items
          .map(normalizeDocument)
          .filter((item): item is DocumentListItem => item !== null)
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to load documents."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDocuments();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDocuments]);

  // Delete a document.
  async function handleDelete(documentId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document?"
    );

    if (!confirmed || deletingId) return;

    setDeletingId(documentId);
    setError("");

    try {
      const response = await fetch(
        `/api/documents/${documentId}`,
        {
          method: "DELETE",
        }
      );

      const data = (await response
        .json()
        .catch(() => ({}))) as { message?: string };

      if (!response.ok) {
        throw new Error(data.message || "Document deletion failed.");
      }

      setDocuments((previous) =>
        previous.filter((document) => document.id !== documentId)
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to delete document."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8">

      {/* Upload Section */}
      <DocumentUpload onChanged={loadDocuments} />

      {/* Documents Header */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Your Documents
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage and monitor your uploaded documents.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDocuments}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Document Count */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Total</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {documents.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Ready</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">
              {documents.filter((doc) => doc.status === "ready").length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Processing</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">
              {documents.filter((doc) => doc.status === "processing").length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Failed</p>
            <p className="mt-1 text-2xl font-bold text-red-600">
              {documents.filter((doc) => doc.status === "failed").length}
            </p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* Document List */}
        <DocumentList
          documents={documents}
          isLoading={isLoading}
          deletingId={deletingId}
          onDelete={handleDelete}
        />
      </section>
    </div>
  );
}
