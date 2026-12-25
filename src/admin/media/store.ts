"use client";

import { useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { MAX_IMAGE_WIDTH } from "@/lib/images";
import type { MediaItem } from "@/lib/media";

/** One copy of the media list for the whole admin, so every picker opens instantly after the first. */

type State = { items: MediaItem[] | null; failed: boolean; uploading: { done: number; total: number } | null };

let state: State = { items: null, failed: false, uploading: null };
let limit = 4 * 1024 * 1024;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => state;

export function loadMedia(): Promise<void> {
  loading ??= (async () => {
    try {
      const response = await fetch("/api/media");
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { items: MediaItem[]; limit: number };
      limit = data.limit;
      set({ items: data.items, failed: false });
    } catch {
      set({ failed: true });
    } finally {
      loading = null;
    }
  })();
  return loading;
}

export function useMedia(): State {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (!state.items) void loadMedia();
  }, []);
  return current;
}

export function patchMedia(id: string, change: Partial<MediaItem>) {
  set({ items: state.items?.map((item) => (item.id === id ? { ...item, ...change } : item)) ?? null });
}

export function dropMedia(ids: string[]) {
  set({ items: state.items?.filter((item) => !ids.includes(item.id)) ?? null });
}

/** Uploads a few files at a time and resolves with the ones that made it, in their original order. */
export async function uploadMedia(files: File[]): Promise<MediaItem[]> {
  if (!files.length) return [];
  if (!state.items) await loadMedia();
  set({ uploading: { done: state.uploading?.done ?? 0, total: (state.uploading?.total ?? 0) + files.length } });

  const results: (MediaItem | null)[] = files.map(() => null);
  let next = 0;
  async function worker() {
    while (next < files.length) {
      const index = next++;
      results[index] = await uploadOne(files[index]);
      if (state.uploading) set({ uploading: { ...state.uploading, done: state.uploading.done + 1 } });
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  if (state.uploading && state.uploading.done >= state.uploading.total) set({ uploading: null });
  return results.filter((item) => item !== null);
}

async function uploadOne(original: File): Promise<MediaItem | null> {
  try {
    const file = await shrink(original);
    const body = new FormData();
    body.set("file", file, file.name);
    const response = await fetch("/api/media", { method: "POST", body });
    const data = (await response.json().catch(() => null)) as (MediaItem & { error?: string }) | null;
    if (!response.ok || !data) {
      throw new Error(data?.error ?? (response.status === 413 ? `“${original.name}” is too large for this server.` : ""));
    }
    set({ items: [data, ...(state.items ?? [])] });
    return data;
  } catch (error) {
    toast.error((error instanceof Error && error.message) || `“${original.name}” didn’t upload. Please try again.`);
    return null;
  }
}

/** Camera photos can be many times larger than any screen needs, so they are reduced before sending. */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  if (file.size < 1.5 * 1024 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const encode = (type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    let blob = await encode("image/webp", 0.93);
    // Safari can't write WebP and hands back a PNG instead.
    if (blob?.type !== "image/webp" && file.type === "image/jpeg") blob = await encode("image/jpeg", 0.93);
    if (blob && blob.size > limit) blob = (await encode("image/jpeg", 0.8)) ?? blob;
    if (!blob || blob.size >= file.size) return file;
    const extension = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" }[blob.type] ?? "png";
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + `.${extension}`, { type: blob.type });
  } catch {
    // The server gives a clear message if it can't read the file either.
    return file;
  }
}
