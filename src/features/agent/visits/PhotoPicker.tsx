import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, X } from 'lucide-react';
import { MAX_PHOTOS, validatePhotos } from '../../../device/photos';

/**
 * Visit photos in the browser, without any native plugin:
 * - "Take photo" opens the phone's camera directly (`capture="environment"`, supported by mobile browsers; desktop
 *   browsers simply show a file chooser).
 * - "Choose photos" opens the gallery / file chooser and allows several files at once.
 * Files are checked here (type, size, count) and again by the server.
 */
export const PhotoPicker: React.FC<{ files: File[]; onChange: (f: File[]) => void; existing?: number }> = ({ files, onChange, existing = 0 }) => {
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    const made = files.map((f) => URL.createObjectURL(f));
    setUrls(made);
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const add = (picked: FileList | null) => {
    if (!picked?.length) return;
    const next = [...files, ...Array.from(picked)];
    const problem = validatePhotos(next, existing);
    setError(problem);
    if (!problem) onChange(next);
    if (input.current) input.current.value = '';
    if (camera.current) camera.current.value = '';
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">Photos ({files.length + existing}/{MAX_PHOTOS})</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => camera.current?.click()} className="btn btn-secondary btn-sm">
            <Camera className="w-3.5 h-3.5" /> Take photo
          </button>
          <button type="button" onClick={() => input.current?.click()} className="btn btn-secondary btn-sm">
            <ImagePlus className="w-3.5 h-3.5" /> Choose photos
          </button>
        </div>
      </div>
      <input ref={camera} data-testid="photo-camera-input" aria-label="Take a photo" type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => add(e.target.files)} />
      <input ref={input} data-testid="photo-input" aria-label="Add photos" type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
      {error && <p role="alert" className="text-[11px] text-rose-600">{error}</p>}
      {files.length > 0 && (
        <ul className="flex gap-2 flex-wrap" data-testid="photo-previews">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200">
              {urls[i] && <img src={urls[i]} alt={f.name} className="w-full h-full object-cover" />}
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))} className="absolute top-0 right-0 bg-black/60 text-white rounded-bl-lg p-0.5"><X className="w-3 h-3" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
