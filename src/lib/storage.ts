import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { supabaseAdmin } from './supabase';

export interface StorageResult {
  url: string; // Primarially local for now
  localUrl: string;
  supabaseUrl: string | null;
  fileName: string;
  contentType: string;
}

/**
 * Thrown when an upload is rejected by policy (wrong type / too large).
 * The route maps `status` straight onto the HTTP response.
 */
export class UnsupportedUploadError extends Error {
  status: number;
  constructor(message: string, status = 415) {
    super(message);
    this.name = 'UnsupportedUploadError';
    this.status = status;
  }
}

/** MIME types we accept, keyed by the extension we will actually store. */
const ACCEPTED: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  pdf: 'application/pdf',
};

/** Folders an upload may land in — a client-supplied string is never trusted as a path. */
export const UPLOAD_FOLDERS = new Set([
  'images', 'blog', 'research', 'ecosystem', 'gallery', 'posters', 'banners', 'pages',
]);

const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB
const MAX_PDF_BYTES = 25 * 1024 * 1024;   // 25 MB

/**
 * Identify a file by its magic bytes. The client's filename and Content-Type
 * are attacker-controlled, so neither is used to decide what gets stored —
 * an uploaded ".svg"/".html" can therefore never be written to the public
 * bucket and served back as executable content from our own origin.
 */
export function sniffExtension(buffer: Buffer): string | null {
  const b = buffer;
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length >= 6 && b.subarray(0, 4).toString('latin1') === 'GIF8') return 'gif';
  if (b.length >= 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (b.length >= 12 && b.subarray(4, 8).toString('latin1') === 'ftyp') {
    const brand = b.subarray(8, 12).toString('latin1');
    if (brand === 'avif' || brand === 'avis') return 'avif';
  }
  if (b.length >= 5 && b.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  return null;
}

export async function saveFile(file: File, subDir: string = 'images'): Promise<StorageResult> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // 0. Validate before anything touches disk or storage.
  const ext = sniffExtension(buffer);
  if (!ext || !(ext in ACCEPTED)) {
    throw new UnsupportedUploadError(
      'Unsupported file type. Allowed: PNG, JPEG, WebP, GIF, AVIF, PDF.'
    );
  }
  const isPdf = ext === 'pdf';
  const cap = isPdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
  if (buffer.length > cap) {
    throw new UnsupportedUploadError(
      `File too large (${(buffer.length / 1048576).toFixed(1)} MB). Limit is ${cap / 1048576} MB.`,
      413
    );
  }
  const folder = UPLOAD_FOLDERS.has(subDir) ? subDir : 'images';

  const fileName = `${uuidv4()}.${ext}`;
  
  // 1. Local Upload (Skip or fail gracefully in serverless/production)
  let localUrl = `/uploads/${folder}/${fileName}`;
  const isVercel = process.env.VERCEL === '1';
  
  if (!isVercel) {
    try {
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', folder);
      await fs.mkdir(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, fileName);
      await fs.writeFile(filePath, buffer);
    } catch (err) {
      console.warn('Local filesystem write failed (likely EROFS):', err);
    }
  }

  // 2. Supabase Upload (Primary for Vercel, Backup for local)
  let supabaseUrl = null;
  let supabaseError = null;

  if (supabaseAdmin) {
    try {
      const bucketName = 'images'; // Standard bucket for all assets
      const bucketPath = `${folder}/${fileName}`;
      const contentType = ACCEPTED[ext];
      
      let uploadRes = await supabaseAdmin.storage
        .from(bucketName)
        .upload(bucketPath, buffer, {
          contentType,
          upsert: true,
        });

      let error = uploadRes.error;
      let data = uploadRes.data;

      // Automatically create bucket if not found
      if (error && (error.message.includes('bucket') || error.message.includes('not found') || (error as any).statusCode === '404' || (error as any).status === 404)) {
        console.log(`Bucket '${bucketName}' not found. Attempting to create it...`);
        const { error: createError } = await supabaseAdmin.storage.createBucket(bucketName, {
          public: true,
          fileSizeLimit: 52428800 // 50MB
        });
        
        if (!createError) {
          console.log(`Bucket '${bucketName}' created successfully. Retrying upload...`);
          const retryRes = await supabaseAdmin.storage
            .from(bucketName)
            .upload(bucketPath, buffer, {
              contentType: file.type,
              upsert: true,
            });
          data = retryRes.data;
          error = retryRes.error;
        } else {
          console.error(`Failed to create bucket '${bucketName}':`, createError.message);
          supabaseError = `Failed to create bucket: ${createError.message}`;
        }
      }

      if (error) {
        console.error('Supabase upload failed:', error.message);
        supabaseError = error.message;
      } else if (data) {
        const { data: publicData } = supabaseAdmin.storage
          .from(bucketName)
          .getPublicUrl(bucketPath);
        supabaseUrl = publicData.publicUrl;
      }
    } catch (err: any) {
      console.error('An unexpected error occurred during Supabase backup:', err);
      supabaseError = err?.message || String(err);
    }
  } else {
    supabaseError = 'Supabase admin client not initialized. Check your environment variables (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY).';
    console.error(supabaseError);
  }

  // If hosting on Vercel (or production), fail loudly if cloud storage upload failed
  if (isVercel && !supabaseUrl) {
    throw new Error(`Cloud storage upload failed: ${supabaseError}`);
  }

  return {
    url: supabaseUrl || localUrl, // Use Supabase for optimization, fallback to local
    localUrl,
    supabaseUrl,
    fileName,
    contentType: ACCEPTED[ext],
  };
}
