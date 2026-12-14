
"use client";

import {
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  Trash2,
  Files,
} from "lucide-react";

export interface DocumentListItem {
  id: string;
  name: string;
  size: number;
  status: "uploaded" | "processing" | "ready" | "failed";
  pageCount?: number;
  chunkCount?: number;
  createdAt?: string | Date;
}

interface DocumentListProps {
  documents: DocumentListItem[];
  isLoading?: boolean;
  deletingId?: string | null;
  onDelete?: (documentId: string) => void;
}

const statusConfig = {
  uploaded: {
    label: "Uploaded",
    icon: Clock,
    className: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  },
  processing: {
    label: "Processing",
    icon: Loader2,
    className: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  },
  ready: {
    label: "Ready",
    icon: CheckCircle2,
    className: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  },
  failed: {
    label: "Failed",
    icon: AlertCircle,
    className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 Bytes";
  }

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  const size = bytes / Math.pow(1024, index);

  return `${size.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

function formatDate(date?: string | Date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString();
}

export default function DocumentList({
  documents,
  isLoading = false,
  deletingId = null,
  onDelete,
}: DocumentListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />

        <p className="text-sm text-muted-foreground">
          Loading documents...
        </p>
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-16 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
          <Files className="h-7 w-7 text-muted-foreground" />
        </div>

        <h3 className="text-lg font-semibold">
          No documents yet
        </h3>

        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          You have not uploaded any documents.
          Upload a PDF, DOCX, or TXT file to start
          chatting with your documents.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {documents.map((document) => {
        const status = statusConfig[document.status];
        const StatusIcon = status.icon;
        const isDeleting = deletingId === document.id;

        return (
          <div
            key={document.id}
            className="flex flex-col gap-4 rounded-xl border bg-card p-4 transition hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <FileText className="h-5 w-5 text-primary" />
              </div>

              <div className="min-w-0 flex-1">
                <h3
                  className="truncate text-sm font-semibold"
                  title={document.name}
                >
                  {document.name}
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span>{formatFileSize(document.size)}</span>

                  {document.pageCount !== undefined && (
                    <span>
                      {document.pageCount} pages
                    </span>
                  )}

                  {document.chunkCount !== undefined && (
                    <span>
                      {document.chunkCount} chunks
                    </span>
                  )}

                  <span>{formatDate(document.createdAt)}</span>
                </div>

                <div className="mt-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}
                  >
                    <StatusIcon
                      size={13}
                      className={
                        document.status === "processing"
                          ? "animate-spin"
                          : ""
                      }
                    />

                    {status.label}
                  </span>
                </div>
              </div>
            </div>

            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(document.id)}
                disabled={isDeleting}
                aria-label={`Delete ${document.name}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center self-end rounded-lg text-muted-foreground transition hover:bg-red-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
              >
                {isDeleting ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Trash2 size={17} />
                )}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
