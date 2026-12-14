import { deleteR2Object } from "@/lib/storage/r2";

export async function deleteStoredFile(storageKey: string): Promise<void> {
  if (!storageKey.trim()) throw new Error("Storage key is required.");
  await deleteR2Object(storageKey);
}
