import { updateApplicationDocumentAddressCheck } from '@cio/db/queries/application';
import { enqueueApplicationDocumentAddressCheck, isRedisConfigured } from '@cio/jobs';

type ProofQuestion = { id: string; config?: { role?: string } | null };
type ProofDocument = { id: string; questionId: string | null };

type ScheduleDeps = {
  redisConfigured: () => boolean;
  mark: (documentId: string, status: 'checking' | 'unavailable') => Promise<void>;
  enqueue: (documentId: string) => Promise<void>;
};

const liveScheduleDeps: ScheduleDeps = {
  redisConfigured: isRedisConfigured,
  mark: markProofAddressCheck,
  enqueue: enqueueProofAddressCheck
};

/**
 * Marks proof-of-address files as checking and enqueues the read.
 * A queue or storage failure is stored as unavailable and never thrown to the submission.
 */
export async function scheduleProofAddressChecks(
  questions: ProofQuestion[],
  documents: ProofDocument[],
  deps: ScheduleDeps = liveScheduleDeps
): Promise<void> {
  const proofQuestionIds = new Set(
    questions.filter((question) => question.config?.role === 'proof_of_address').map((question) => question.id)
  );
  const proofDocuments = documents.filter(
    (document) => document.questionId && proofQuestionIds.has(document.questionId)
  );

  for (const document of proofDocuments) {
    try {
      if (!deps.redisConfigured()) {
        await deps.mark(document.id, 'unavailable');
        continue;
      }

      await deps.mark(document.id, 'checking');
      await deps.enqueue(document.id);
    } catch (error) {
      console.error(
        'application document address check schedule failed:',
        document.id,
        error instanceof Error ? error.name : 'error'
      );
      try {
        await deps.mark(document.id, 'unavailable');
      } catch (markError) {
        console.error(
          'application document address check unavailable mark failed:',
          document.id,
          markError instanceof Error ? markError.name : 'error'
        );
      }
    }
  }
}

async function markProofAddressCheck(documentId: string, status: 'checking' | 'unavailable'): Promise<void> {
  const checkedAt = status === 'unavailable' ? new Date().toISOString() : null;
  await updateApplicationDocumentAddressCheck(documentId, {
    addressCheckStatus: status,
    extractedAddress: '',
    addressWard: '',
    addressConfidence: null,
    addressTextSource: null,
    addressCheckedAt: checkedAt
  });
}

async function enqueueProofAddressCheck(documentId: string): Promise<void> {
  await enqueueApplicationDocumentAddressCheck({ documentId });
}
