import { HubState } from "../types";

export interface WritableFileStreamLike {
  write: (data: string) => Promise<void>;
  close: () => Promise<void>;
}

export interface AutoBackupFileHandle {
  name: string;
  createWritable: () => Promise<WritableFileStreamLike>;
}

interface SaveFilePickerOptionsLike {
  suggestedName?: string;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
}

type WindowWithFilePicker = Window & {
  showSaveFilePicker?: (
    options?: SaveFilePickerOptionsLike
  ) => Promise<AutoBackupFileHandle>;
};

export type PickBackupResult =
  | { status: "linked"; handle: AutoBackupFileHandle }
  | { status: "cancelled" }
  | { status: "blocked"; reason: string };

export function isFileSystemAccessSupported(): boolean {
  if (typeof window === "undefined") return false;
  return typeof (window as WindowWithFilePicker).showSaveFilePicker === "function";
}

export async function pickAutoBackupFile(): Promise<PickBackupResult> {
  const win = window as WindowWithFilePicker;
  if (typeof win.showSaveFilePicker !== "function") {
    return {
      status: "blocked",
      reason:
        "This browser does not support direct file linking. Use Export / Import Backup (JSON) to save to your computer or USB drive.",
    };
  }

  try {
    const handle = await win.showSaveFilePicker({
      suggestedName: "StKieransMathapp-backup.json",
      types: [
        {
          description: "NI Numeracy Hub Backup (JSON)",
          accept: { "application/json": [".json"] },
        },
      ],
    });
    return { status: "linked", handle };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { status: "cancelled" };
    }
    return {
      status: "blocked",
      reason:
        "Direct file linking was blocked by your browser or embedded window. Manual Export / Import Backup (JSON) is ready anytime.",
    };
  }
}

export async function writeAutoBackupFile(
  handle: AutoBackupFileHandle,
  state: HubState
): Promise<void> {
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(state, null, 2));
  await writable.close();
}
