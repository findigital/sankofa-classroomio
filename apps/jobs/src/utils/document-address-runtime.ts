import { unlink } from 'node:fs/promises';

import { getStorageConfig } from '@cio/core/config/storage';
import {
  getApplicationDocument,
  listApplicationAnswers,
  listApplicationQuestions,
  updateApplicationDocumentAddressCheck
} from '@cio/db/queries/application';
import { lookupDcWard } from '@cio/utils/functions/application-ward-lookup';

import type {
  DocumentAddressCheckContext,
  DocumentAddressCheckDeps,
  DocumentAddressCheckWrite
} from './document-address-check';
import { readDocumentText } from './document-text';
import { downloadObjectToTempFile } from './storage';

export function createDocumentAddressCheckDeps(): DocumentAddressCheckDeps {
  return {
    load: loadDocumentAddressCheckContext,
    download: downloadProof,
    removeFile: (filePath) => unlink(filePath).catch(() => undefined),
    readText: readDocumentText,
    lookupWard: (address) => lookupDcWard(address),
    save: saveDocumentAddressCheck
  };
}

async function loadDocumentAddressCheckContext(documentId: string): Promise<DocumentAddressCheckContext | null> {
  const document = await getApplicationDocument(documentId);
  if (!document?.submissionId) return null;

  const questions = await listApplicationQuestions(document.formId);
  const answers = await listApplicationAnswers(document.submissionId);
  const question = questions.find((item) => item.id === document.questionId);
  const home = questions.find((item) => item.config?.role === 'home_address');
  const answer = answers.find((item) => item.questionId === home?.id);

  return {
    questionRole: question?.config?.role ?? null,
    contentType: document.contentType,
    storageKey: document.storageKey,
    fileName: document.fileName,
    typedAddress: textValue(answer?.value)
  };
}

async function downloadProof(storageKey: string, fileName: string): Promise<string> {
  const bucket = getStorageConfig().bucketDocuments;

  return downloadObjectToTempFile(bucket, storageKey, fileName);
}

async function saveDocumentAddressCheck(documentId: string, values: DocumentAddressCheckWrite): Promise<void> {
  await updateApplicationDocumentAddressCheck(documentId, values);
}

function textValue(value: unknown): string {
  if (!value || typeof value !== 'object' || !('text' in value)) return '';

  const text = (value as { text?: unknown }).text;

  return typeof text === 'string' ? text.trim() : '';
}
