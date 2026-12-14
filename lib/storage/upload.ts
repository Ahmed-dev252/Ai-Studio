
function getMaxBytes(
  environmentVariable: string,
  fallback: number
): number {
  const value = Number(process.env[environmentVariable] ?? fallback);

  if (!Number.isFinite(value) || value <= 0) {
    return fallback * 1024 * 1024;
  }

  return Math.floor(value * 1024 * 1024);
}

export class UploadValidationError extends Error {
  constructor(
    message: string,
    public statusCode = 400
  ) {
    super(message);
    this.name = "UploadValidationError";
  }
}

export interface ValidatedFile {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
}

const DOCUMENT_TYPES: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
  "text/plain": [".txt"],
};

const IMAGE_TYPES: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

function hasBytes(
  buffer: Buffer,
  expected: number[],
  offset = 0
): boolean {
  return expected.every(
    (byte, index) => buffer[offset + index] === byte
  );
}

function hasValidSignature(
  buffer: Buffer,
  mimeType: string
): boolean {
  switch (mimeType) {
    case "application/pdf":
      return buffer.subarray(0, 5).toString("ascii") === "%PDF-";

    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return hasBytes(buffer, [0x50, 0x4b, 0x03, 0x04]);

    case "text/plain":
      return !buffer.includes(0);

    case "image/jpeg":
      return hasBytes(buffer, [0xff, 0xd8, 0xff]);

    case "image/png":
      return hasBytes(buffer, [
        0x89, 0x50, 0x4e, 0x47,
        0x0d, 0x0a, 0x1a, 0x0a,
      ]);

    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );

    default:
      return false;
  }
}

async function validateFile(
  file: File,
  allowedTypes: Record<string, string[]>,
  maxBytes: number
): Promise<ValidatedFile> {
  if (file.size === 0) {
    throw new UploadValidationError("The file is empty.");
  }

  if (file.size > maxBytes) {
    throw new UploadValidationError(
      `File is too large. Maximum allowed size is ${Math.floor(
        maxBytes / 1024 / 1024
      )} MB.`,
      413
    );
  }

  const originalName = (file.name.split(/[\\/]/).pop() ?? "file")
    .replace(/[\r\n"]/g, "_")
    .slice(0, 180);

  const extension =
    originalName.slice(originalName.lastIndexOf(".")).toLowerCase();

  const allowedExtensions = allowedTypes[file.type];

  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    throw new UploadValidationError("Unsupported file type.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (!hasValidSignature(buffer, file.type)) {
    throw new UploadValidationError(
      "File content does not match its declared type."
    );
  }

  return {
    buffer,
    originalName,
    mimeType: file.type,
    extension,
    sizeBytes: buffer.byteLength,
  };
}

export function validateDocumentFile(
  file: File
): Promise<ValidatedFile> {
  return validateFile(
    file,
    DOCUMENT_TYPES,
    getMaxBytes("MAX_DOCUMENT_UPLOAD_MB", 15)
  );
}

export function validateImageFile(
  file: File
): Promise<ValidatedFile> {
  return validateFile(
    file,
    IMAGE_TYPES,
    getMaxBytes("MAX_IMAGE_UPLOAD_MB", 10)
  );
}
