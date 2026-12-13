import type { DocumentAddressCheckStatus, DocumentAddressTextSource } from '@cio/utils/constants/application';
import {
  chooseDocumentAddress,
  extractStreetAddresses,
  statusForMatchedAddress
} from '@cio/utils/functions/document-address';
import type { WardLookupResult } from '@cio/utils/functions/application-ward';

import type { DocumentTextRead } from './document-text';

const ADDRESS_CHECK_TIMEOUT_MS = 60_000;

export type DocumentAddressCheckWrite = {
  addressCheckStatus: DocumentAddressCheckStatus;
  extractedAddress: string;
  addressWard: string;
  addressConfidence: number | null;
  addressTextSource: DocumentAddressTextSource | null;
  addressCheckedAt: string | null;
};

export type DocumentAddressCheckContext = {
  questionRole: string | null;
  contentType: string;
  storageKey: string;
  fileName: string;
  typedAddress: string;
};

export type DocumentAddressCheckDeps = {
  load: (documentId: string) => Promise<DocumentAddressCheckContext | null>;
  download: (storageKey: string, fileName: string) => Promise<string>;
  removeFile: (filePath: string) => Promise<void>;
  readText: (filePath: string, contentType: string) => Promise<DocumentTextRead>;
  lookupWard: (address: string) => Promise<WardLookupResult>;
  save: (documentId: string, values: DocumentAddressCheckWrite) => Promise<void>;
};

/**
 * Compares a proof-of-address file with the typed home address.
 * Throws on a transient failure so the queue can retry once. The last attempt stores unavailable instead.
 */
export async function runDocumentAddressCheck(
  documentId: string,
  options: { lastAttempt: boolean },
  deps: DocumentAddressCheckDeps
): Promise<DocumentAddressCheckStatus | null> {
  try {
    return await withTimeout(executeDocumentAddressCheck(documentId, deps), ADDRESS_CHECK_TIMEOUT_MS);
  } catch (error) {
    console.error(
      'application document address check failed:',
      documentId,
      error instanceof Error ? error.name : 'error'
    );
    if (!options.lastAttempt) throw error;

    await deps.save(documentId, resultWrite('unavailable', '', '', null, null));

    return 'unavailable';
  }
}

async function executeDocumentAddressCheck(
  documentId: string,
  deps: DocumentAddressCheckDeps
): Promise<DocumentAddressCheckStatus | null> {
  const context = await deps.load(documentId);
  if (!context || context.questionRole !== 'proof_of_address') return null;

  if (!context.typedAddress) {
    await deps.save(documentId, resultWrite('unavailable', '', '', null, null));

    return 'unavailable';
  }

  const filePath = await deps.download(context.storageKey, context.fileName);
  try {
    const read = await deps.readText(filePath, context.contentType);
    const extracted = extractStreetAddresses(read.text).map((address) => address.display);
    const choice = chooseDocumentAddress({
      textFound: read.text.trim().length > 0,
      extracted,
      typedAddress: context.typedAddress
    });

    if (choice.kind === 'unreadable') {
      await deps.save(documentId, resultWrite('unreadable', '', '', read.confidence, read.source));

      return 'unreadable';
    }

    if (choice.kind === 'different') {
      const ward = await wardNumber(deps, choice.address);
      await deps.save(documentId, resultWrite('different', choice.address, ward, read.confidence, read.source));

      return 'different';
    }

    const lookup = await deps.lookupWard(lookupAddress(choice.address));
    const status = statusForMatchedAddress(lookup.status);
    const ward = lookup.status === 'unavailable' ? '' : lookup.ward;
    await deps.save(documentId, resultWrite(status, choice.address, ward, read.confidence, read.source));

    return status;
  } finally {
    await deps.removeFile(filePath);
  }
}

function withTimeout<T>(work: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('document address check timed out')), timeoutMs);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export function isLastAddressCheckAttempt(attemptsMade: number, attempts: number): boolean {
  return attemptsMade + 1 >= attempts;
}

async function wardNumber(deps: DocumentAddressCheckDeps, address: string): Promise<string> {
  const lookup = await deps.lookupWard(lookupAddress(address));
  if (lookup.status === 'unavailable') return '';

  return lookup.ward;
}

function lookupAddress(address: string): string {
  if (/washington/i.test(address)) return address;

  return `${address}, Washington, DC`;
}

function resultWrite(
  status: DocumentAddressCheckStatus,
  extractedAddress: string,
  addressWard: string,
  addressConfidence: number | null,
  addressTextSource: DocumentAddressTextSource | null
): DocumentAddressCheckWrite {
  return {
    addressCheckStatus: status,
    extractedAddress,
    addressWard,
    addressConfidence,
    addressTextSource,
    addressCheckedAt: new Date().toISOString()
  };
}
