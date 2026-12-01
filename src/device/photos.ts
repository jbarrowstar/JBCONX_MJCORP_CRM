export const MAX_PHOTOS = 5;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Validate files picked on the device before uploading (the server re-checks type by file content and size). */
export const validatePhotos = (files: File[], existing = 0): string | null => {
  if (existing + files.length > MAX_PHOTOS) return `You can attach at most ${MAX_PHOTOS} photos per visit.`;
  for (const f of files) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return `${f.name || 'This file'} is not a JPEG, PNG or WebP image.`;
    if (f.size > MAX_PHOTO_BYTES) return `${f.name || 'This photo'} is larger than 5 MB.`;
  }
  return null;
};
// Photos come from the browser: the camera (file input with `capture="environment"` on mobile browsers) or the
// gallery / file chooser. See src/features/agent/visits/PhotoPicker.tsx.
