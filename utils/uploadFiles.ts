import type { RNFile } from "@/http/types";

export interface UploadFilesResult {
  uploaded: number;
  /** Files whose upload still failed after the transport's own retries. */
  failed: { file: RNFile; message: string }[];
}

type UploadOutcome = { error: { message: string } | null };

/**
 * Uploads files one at a time (the transport already retries transient failures) and reports
 * which ones failed instead of throwing, so a failed photo never silently disappears and one
 * failure doesn't cancel the rest. Sequential on purpose: parallel multipart uploads compete for
 * cellular bandwidth (-> timeouts) and race server-side per-item limits.
 */
export async function uploadFiles(
  files: RNFile[],
  upload: (file: RNFile) => Promise<UploadOutcome>,
): Promise<UploadFilesResult> {
  const result: UploadFilesResult = { uploaded: 0, failed: [] };
  for (const file of files) {
    try {
      const { error } = await upload(file);
      if (error) {
        result.failed.push({ file, message: error.message });
      } else {
        result.uploaded += 1;
      }
    } catch (e) {
      result.failed.push({ file, message: e instanceof Error ? e.message : "Upload failed" });
    }
  }
  return result;
}
