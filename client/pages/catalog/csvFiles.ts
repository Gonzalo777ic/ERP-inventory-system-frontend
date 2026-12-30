import type { CsvFileDto } from "@/types/inventory/catalogTools";

const CSV_MIME = "text/csv;charset=utf-8";
const FALLBACK_ENCODING = "windows-1252";
const REVOKE_DELAY_MS = 1_000;

export function downloadCsv(file: CsvFileDto) {
  const url = URL.createObjectURL(new Blob([file.content], { type: CSV_MIME }));
  const link = document.createElement("a");
  link.href = url;
  link.download = file.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

/** Lee UTF-8 y, si no es válido, la codificación habitual de Excel en Windows. */
export async function readCsv(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder(FALLBACK_ENCODING).decode(buffer);
  }
}
