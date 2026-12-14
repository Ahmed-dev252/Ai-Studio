
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";


import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

export type R2Category = "documents" | "images";

type UploadR2Input = {
  buffer: Buffer;
  ownerId: string;
  category: R2Category;
  contentType: string;
  extension: string;
};

type UploadR2Result = {
  key: string;
  bucket: string;
  sizeBytes: number;
  contentType: string;
};

let cachedClient: S3Client | null = null;

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;

  if (
    !accountId ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucket
  ) {
    throw new Error("Cloudflare R2 configuration is incomplete.");
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
  };
}

export function getR2Client(): S3Client {
  if (cachedClient) {
    return cachedClient;
  }

  const config = getR2Config();

  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  return cachedClient;
}

export function getR2BucketName(): string {
  return getR2Config().bucket;
}

// Upload a validated file to a private R2 bucket.
export async function uploadBufferToR2(
  input: UploadR2Input
): Promise<UploadR2Result> {
  const config = getR2Config();
  const client = getR2Client();

  const key =
    `users/${input.ownerId}/${input.category}/` +
    `${randomUUID()}${input.extension}`;

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: input.buffer,
      ContentLength: input.buffer.byteLength,
      ContentType: input.contentType,
      Metadata: {
        ownerid: input.ownerId,
        category: input.category,
      },
    })
  );

  return {
    key,
    bucket: config.bucket,
    sizeBytes: input.buffer.byteLength,
    contentType: input.contentType,
  };
}


// Generate a temporary URL for downloading a private file.
export async function createR2DownloadUrl(input: {
  key: string;
  contentType: string;
  fileName: string;
  disposition?: "inline" | "attachment";
  expiresInSeconds?: number;
}): Promise<string> {
  const config = getR2Config();
  const client = getR2Client();

  const safeFileName = input.fileName.replace(/[\r\n"]/g, "_");

  const command = new GetObjectCommand({
    Bucket: config.bucket,
    Key: input.key,
    ResponseContentType: input.contentType,
    ResponseContentDisposition:
      `${input.disposition ?? "attachment"}; ` +
      `filename*=UTF-8''${encodeURIComponent(safeFileName)}`,
  });

  return getSignedUrl(client, command, {
    expiresIn: input.expiresInSeconds ?? 300,
  });
}

// Delete an object from R2.
export async function deleteR2Object(
  key: string
): Promise<void> {
  const config = getR2Config();
  const client = getR2Client();

  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key,
    })
  );
}


export async function downloadBufferFromR2(
  key: string
): Promise<Buffer> {
  const config = getR2Config();
  const client = getR2Client();

  const response = await client.send(
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: key,
    })
  );

  if (!response.Body) {
    throw new Error("R2 returned an empty file.");
  }

  const bytes = await response.Body.transformToByteArray();

  return Buffer.from(bytes);
}

