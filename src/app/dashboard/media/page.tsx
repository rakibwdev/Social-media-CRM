"use client";

import { useRef, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { useSellerSession } from "@/lib/useSession";
import { useMedia } from "@/lib/useMedia";
import { Plus, Trash2, Image as ImageIcon, Video, Link as LinkIcon, Upload } from "lucide-react";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

async function compressImage(file: File, maxWidth = 1200, quality = 0.8): Promise<string> {
  const dataUrl = await readAsDataUrl(file);
  // Skip SVG (keep as-is)
  if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) return dataUrl;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Invalid image"));
    i.src = dataUrl;
  });
  const scale = Math.min(1, maxWidth / img.width);
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality);
}

export default function MediaPage() {
  const { seller } = useSellerSession();
  const { items, add, remove } = useMedia(seller.id);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<"image" | "video">("image");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function onAddUrl(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!url.trim()) return setError("Media URL is required.");
    try { new URL(url.trim()); } catch { return setError("Please enter a valid URL."); }
    add({ url: url.trim(), name: name.trim() || (type === "image" ? "Image" : "Video"), type });
    setUrl(""); setName("");
  }

  async function onUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const isImage = file.type.startsWith("image/") || file.name.toLowerCase().endsWith(".svg");
        const isVideo = file.type.startsWith("video/");
        if (!isImage && !isVideo) {
          setError("Only image, SVG, or video files are allowed.");
          continue;
        }
        const maxMb = isVideo ? 6 : 4;
        if (file.size > maxMb * 1024 * 1024) {
          setError(`"${file.name}" is too large. Max ${maxMb}MB for ${isVideo ? "video" : "image/SVG"} in demo.`);
          continue;
        }
        const dataUrl = isImage ? await compressImage(file) : await readAsDataUrl(file);
        try {
          add({ url: dataUrl, name: file.name, type: isVideo ? "video" : "image" });
        } catch {
          setError("Storage full. Try a smaller file or delete old media. (Demo uses browser storage.)");
        }
      }
    } catch (err: any) {
      setError(err?.message || "Upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <DashboardShell title="Media" subtitle="Upload images, videos, SVG files or add by URL. Select them when adding products/pages (WordPress-style).">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">Upload files</h2>
            <p className="mt-1 text-sm text-slate-500">Upload image, SVG, or video from your device.</p>
            <div className="mt-4">
              <input ref={fileRef} type="file" accept="image/*,video/*,.svg" multiple className="hidden" onChange={(e) => onUpload(e.target.files)} />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center hover:border-brand-400 hover:bg-brand-50/30 disabled:opacity-60">
                <Upload className="h-8 w-8 text-slate-400" />
                <p className="mt-3 text-sm font-semibold text-slate-800">{busy ? "Uploading..." : "Click to upload"}</p>
                <p className="mt-1 text-xs text-slate-500">Images, SVG, videos (multi-select)</p>
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-500">Demo limit: images/SVG 2MB, videos 8MB (stored in browser). Production should upload to server/S3.</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900">Add by URL</h2>
            <form onSubmit={onAddUrl} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Type</label>
                <select value={type} onChange={(e) => setType(e.target.value as "image" | "video")} className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm">
                  <option value="image">Image / SVG</option>
                  <option value="video">Video</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Product photo 1" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-brand-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Media URL</label>
                <div className="relative mt-1.5">
                  <LinkIcon className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                  <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand-500" />
                </div>
              </div>
              <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Plus className="h-4 w-4" /> Add URL</button>
            </form>
          </div>
          {error && <p className="rounded-lg bg-rose-50 border border-rose-100 px-3 py-2 text-sm text-rose-700">{error}</p>}
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-semibold text-slate-900">Media library</h2>
            <p className="text-sm text-slate-500">{items.length} items. Uploaded files are stored in demo storage (browser).</p>
          </div>
          <div className="p-6">
            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center text-slate-500">
                <ImageIcon className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm">No media yet. Upload an image/video/SVG or add a URL.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((m) => (
                  <div key={m.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
                      {m.type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                      ) : (
                        <video src={m.url} className="h-full w-full object-cover" controls />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="truncate text-sm font-medium text-slate-900">{m.name}</p>
                      <p className="mt-1 truncate text-xs text-slate-500">{m.url.startsWith("data:") ? "Uploaded file" : m.url}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">{m.type}</span>
                        <button onClick={() => remove(m.id)} className="inline-flex items-center rounded-lg border border-slate-200 px-2 py-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
