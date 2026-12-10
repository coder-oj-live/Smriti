/**
 * Copies a picked/recorded file (which may live in a cache or content:// URI
 * that isn't guaranteed to survive) into the app's persistent document
 * storage, so a family member's photo/voice note doesn't quietly vanish
 * later.
 */

import { Directory, File, Paths } from 'expo-file-system';

const FAMILY_MEDIA_DIR = new Directory(Paths.document, 'family-media');

function ensureFamilyMediaDir(): void {
  if (!FAMILY_MEDIA_DIR.exists) {
    FAMILY_MEDIA_DIR.create({ intermediates: true });
  }
}

/** Copies `sourceUri` into persistent app storage under `fileName`; returns its new file:// uri. */
export async function persistLocalMedia(sourceUri: string, fileName: string): Promise<string> {
  ensureFamilyMediaDir();
  const source = new File(sourceUri);
  const destination = new File(FAMILY_MEDIA_DIR, fileName);
  await source.copy(destination, { overwrite: true });
  return destination.uri;
}
