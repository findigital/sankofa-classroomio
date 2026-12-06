import { useS3CompatibleConfig, getStorageConfig } from '@cio/core/config/storage';
import { generateUploadPresignedUrl, headDocumentObject, readDocumentObject } from '@cio/core/utils/s3';

export function isObjectStorageConfigured(): boolean {
  if (useS3CompatibleConfig()) return true;

  return Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_ACCESS_KEY && process.env.CLOUDFLARE_SECRET_ACCESS_KEY
  );
}

export async function presignApplicationUpload(storageKey: string, contentType: string, byteSize: number) {
  const config = getStorageConfig();

  return generateUploadPresignedUrl(storageKey, config.bucketDocuments, contentType, byteSize);
}

export { headDocumentObject, readDocumentObject };
