"use client";

import { useRef, useState, type FormEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";

import {
  FileUp,
  FileText,
  X,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Upload,
  RefreshCw,
} from "lucide-react";

const MAX_FILE_SIZE = 15 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt"];

interface UploadResponse {
  message?: string;
  document?: {
    id?: string;
  };
}

interface ProcessResponse {
  message?: string;
  result?: {
    chunkCount?: number;
  };
}

interface DocumentUploadProps {
  onChanged?: () => void;
}

export default function DocumentUpload({ onChanged }: DocumentUploadProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [documentId, setDocumentId] = useState("");

  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const isBusy = loading || processing;

  // Validate the selected file.
  function selectFile(selectedFile: File | null) {
    if (!selectedFile) return;

    setMessage("");
    setIsError(false);
    setDocumentId("");

    const fileName = selectedFile.name.toLowerCase();

    const isAllowed = ALLOWED_EXTENSIONS.some((extension) =>
      fileName.endsWith(extension),
    );

    if (!isAllowed) {
      setFile(null);

      setMessage("Invalid file type. Please select PDF, DOCX or TXT.");
      setIsError(true);

      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setFile(null);

      setMessage("File is too large. Maximum allowed size is 15 MB.");
      setIsError(true);

      return;
    }

    if (selectedFile.size === 0) {
      setFile(null);

      setMessage("The selected file is empty.");
      setIsError(true);

      return;
    }

    setFile(selectedFile);
  }

  // Format file size.
  function formatFileSize(size: number) {
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  // Remove selected file.
  function removeFile() {
    setFile(null);
    setDocumentId("");
    setMessage("");
    setIsError(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  // Handle drag and drop.
  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    if (!isBusy) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);

    if (isBusy) return;

    const droppedFile = event.dataTransfer.files?.[0];

    if (droppedFile) {
      selectFile(droppedFile);
    }
  }

  // Upload document to Cloudflare R2 through the API.
  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file || isBusy) return;

    setLoading(true);
    setDocumentId("");
    setMessage("Document uploaded successfully. You can now process it.");
    setIsError(false);

    router.refresh();
    onChanged?.();

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json().catch(() => ({}))) as UploadResponse;

      if (!response.ok) {
        throw new Error(data.message || "Document upload failed.");
      }

      const uploadedDocumentId = data.document?.id;

      if (!uploadedDocumentId) {
        throw new Error(
          "Upload succeeded, but the document ID was not returned.",
        );
      }

      setDocumentId(uploadedDocumentId);
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }

      setMessage("Document uploaded successfully. You can now process it.");
      setIsError(false);

      router.refresh();
    } catch (error) {
      setIsError(true);

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong during upload.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Process uploaded document and index its chunks.
  async function handleProcess() {
    if (!documentId || isBusy) return;

    setProcessing(true);
    setMessage("");
    setIsError(false);

    try {
      const response = await fetch(`/api/documents/${documentId}/process`, {
        method: "POST",
      });

      const data = (await response.json().catch(() => ({}))) as ProcessResponse;

      if (!response.ok) {
        throw new Error(data.message || "Document processing failed.");
      }

      const chunkCount = data.result?.chunkCount;

      setMessage(
        typeof chunkCount === "number"
          ? `Processing complete! ${chunkCount} chunks indexed successfully.`
          : "Document processing completed successfully.",
      );

      setDocumentId("");
      setIsError(false);

      router.refresh();
      onChanged?.();
      
    } catch (error) {
      setIsError(true);

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong during processing.",
      );
    } finally {
      setProcessing(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="border-b border-slate-100 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
            <FileUp size={25} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Upload Documents
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Add documents to your AI knowledge base.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-6">
        {/* Upload Area */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${
            isDragging
              ? "border-violet-500 bg-violet-50"
              : "border-slate-200 bg-slate-50 hover:border-violet-300"
          } ${isBusy ? "pointer-events-none opacity-60" : ""}`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
            <Upload size={30} />
          </div>

          <h3 className="mt-5 text-base font-semibold text-slate-800">
            Drag and drop your document
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Or choose a file from your computer.
          </p>

          <label
            htmlFor="document-file"
            className={`mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 ${
              isBusy ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <FileUp size={17} />
            Browse Files
          </label>

          <input
            ref={inputRef}
            id="document-file"
            type="file"
            accept=".pdf,.docx,.txt"
            disabled={isBusy}
            className="sr-only"
            onChange={(event) => {
              selectFile(event.target.files?.[0] ?? null);
            }}
          />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-500">
              PDF
            </span>

            <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-500">
              DOCX
            </span>

            <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-500">
              TXT
            </span>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Maximum file size: 15 MB
          </p>
        </div>

        {/* Selected File */}
        {file && (
          <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600">
                <FileText size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {file.name}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {formatFileSize(file.size)} · Ready to upload
                </p>
              </div>

              <button
                type="button"
                onClick={removeFile}
                disabled={isBusy}
                aria-label="Remove selected file"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-red-100 hover:text-red-600 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Upload Button */}
        {!documentId && (
          <form onSubmit={handleUpload}>
            <button
              type="submit"
              disabled={!file || isBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Uploading Document...
                </>
              ) : (
                <>
                  <FileUp size={18} />
                  Upload Document
                </>
              )}
            </button>
          </form>
        )}

        {/* Processing Button */}
        {documentId && (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 size={20} />

              <p className="text-sm font-semibold">
                Document uploaded successfully
              </p>
            </div>

            <p className="text-xs leading-5 text-emerald-700/80">
              Your document is stored. Start processing to extract text, create
              chunks and index them for AI search.
            </p>

            <button
              type="button"
              onClick={handleProcess}
              disabled={isBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Processing Document...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Process with AI
                </>
              )}
            </button>
          </div>
        )}

        {/* Status Message */}
        {message && (
          <div
            role={isError ? "alert" : "status"}
            className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
              isError
                ? "border border-red-200 bg-red-50 text-red-700"
                : "border border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {isError ? (
              <AlertCircle size={19} className="mt-0.5 shrink-0" />
            ) : (
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            )}

            <p className="flex-1 leading-6">{message}</p>

            {isError && <RefreshCw size={16} className="mt-0.5 shrink-0" />}
          </div>
        )}

        {/* Information */}
        <div className="rounded-xl bg-slate-50 p-4">
          <div className="flex items-start gap-3">
            <Sparkles size={18} className="mt-0.5 shrink-0 text-violet-500" />

            <div>
              <h4 className="text-sm font-semibold text-slate-700">
                How document processing works
              </h4>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Your document is stored securely, its text is extracted, divided
                into smaller chunks, converted into embeddings and indexed for
                retrieval by your AI assistant.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
