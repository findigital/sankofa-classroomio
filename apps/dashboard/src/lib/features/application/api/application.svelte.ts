import { classroomio } from '$lib/utils/services/api';
import { BaseApi } from '$lib/utils/services/api/base.svelte';
import { snackbar } from '$features/ui/snackbar/store';
import type { TCreateApplicationForm, TUpdateApplicationForm } from '@cio/utils/validation/application';

import type {
  ApplicationAnswerMap,
  ApplicationConsentDraft,
  ApplicationFormDetail,
  ApplicationFormList,
  ApplicationSubmissionDetail,
  ApplicationSubmissionList,
  CheckWardRequest,
  CreateApplicationDraftRequest,
  ReadApplicationDraftRequest,
  RecordInterestRequest,
  CreateApplicationFormRequest,
  ExportApplicationSubmissionsRequest,
  GetApplicationFormRequest,
  GetApplicationSubmissionRequest,
  ListApplicationFormsRequest,
  ListApplicationSubmissionsRequest,
  SaveApplicationDraftRequest,
  SaveApplicationFormRequest,
  SaveApplicationSubmissionRequest,
  SubmitApplicationRequest,
  VerifyApplicationDocumentRequest,
  UploadApplicationFileRequest,
  ResendGuardianConsentRequest,
  ReadGuardianConsentRequest,
  ConfirmGuardianConsentRequest
} from '../utils/types';

class ApplicationApi extends BaseApi {
  forms = $state<ApplicationFormList | null>(null);
  form = $state<ApplicationFormDetail | null>(null);
  submissions = $state<ApplicationSubmissionList | null>(null);
  submission = $state<ApplicationSubmissionDetail | null>(null);

  async list() {
    return this.execute<ListApplicationFormsRequest>({
      requestFn: () => classroomio.organization.applications.$get(),
      logContext: 'listing application forms',
      onSuccess: (response) => {
        this.forms = response.data;
      }
    });
  }

  async create(body: TCreateApplicationForm) {
    return this.execute<CreateApplicationFormRequest>({
      requestFn: () => classroomio.organization.applications.$post({ json: body }),
      logContext: 'creating application form',
      onSuccess: (response) => {
        this.form = response.data;
      }
    });
  }

  async load(formId: string) {
    return this.execute<GetApplicationFormRequest>({
      requestFn: () => classroomio.organization.applications[':formId'].$get({ param: { formId } }),
      logContext: 'loading application form',
      onSuccess: (response) => {
        this.form = response.data;
      }
    });
  }

  async save(formId: string, body: TUpdateApplicationForm) {
    return this.execute<SaveApplicationFormRequest>({
      requestFn: () => classroomio.organization.applications[':formId'].$put({ param: { formId }, json: body }),
      logContext: 'saving application form',
      onSuccess: (response) => {
        this.form = response.data;
      }
    });
  }

  async listSubmissions(formId: string, status?: string, q?: string) {
    const query: { status?: string; q?: string } = {};
    if (status) query.status = status;
    if (q) query.q = q;

    return this.execute<ListApplicationSubmissionsRequest>({
      requestFn: () =>
        classroomio.organization.applications[':formId'].submissions.$get({
          param: { formId },
          query
        }),
      logContext: 'listing applications',
      onSuccess: (response) => {
        this.submissions = response.data;
      }
    });
  }

  async loadSubmission(formId: string, submissionId: string) {
    return this.execute<GetApplicationSubmissionRequest>({
      requestFn: () =>
        classroomio.organization.applications[':formId'].submissions[':submissionId'].$get({
          param: { formId, submissionId }
        }),
      logContext: 'loading application',
      onSuccess: (response) => {
        this.submission = response.data;
      }
    });
  }

  async resendGuardianConsent(formId: string, submissionId: string) {
    return this.execute<ResendGuardianConsentRequest>({
      requestFn: () =>
        classroomio.organization.applications[':formId'].submissions[':submissionId']['guardian-consent'].resend.$post({
          param: { formId, submissionId }
        }),
      logContext: 'resending guardian confirmation',
      onSuccess: (response) => {
        if (response.data.sent) {
          snackbar.success('applications.admin.consent_resent');
        } else {
          snackbar.error('applications.admin.consent_resend_unavailable');
        }
        void this.loadSubmission(formId, submissionId);
      }
    });
  }

  async readGuardianConsent(siteName: string, token: string) {
    return this.execute<ReadGuardianConsentRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName']['guardian-consent'][':token'].$get({
          param: { siteName, token }
        }),
      logContext: 'loading guardian consent'
    });
  }

  async confirmGuardianConsent(siteName: string, token: string, confirmedName: string) {
    return this.execute<ConfirmGuardianConsentRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName']['guardian-consent'][':token'].$post({
          param: { siteName, token },
          json: { confirmedName }
        }),
      logContext: 'confirming guardian consent'
    });
  }

  async saveSubmission(
    formId: string,
    submissionId: string,
    body: { status?: string; internalNotes?: string; guardianPermissionSlipCompleted?: boolean }
  ) {
    return this.execute<SaveApplicationSubmissionRequest>({
      requestFn: () =>
        classroomio.organization.applications[':formId'].submissions[':submissionId'].$patch({
          param: { formId, submissionId },
          json: body
        }),
      logContext: 'updating application',
      onSuccess: (response) => {
        if (this.submission) this.submission = { ...this.submission, submission: response.data };
      }
    });
  }

  async exportCsv(formId: string, status?: string) {
    return this.execute<ExportApplicationSubmissionsRequest>({
      requestFn: () =>
        classroomio.organization.applications[':formId'].submissions.export.$get({
          param: { formId },
          query: status ? { status } : {}
        }),
      logContext: 'exporting applications'
    });
  }

  async loadDraft(siteName: string, audience: 'fellow' | 'mentor', draftId: string) {
    return this.execute<ReadApplicationDraftRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName'][':audience'].drafts[':draftId'].$get({
          param: { siteName, audience, draftId }
        }),
      logContext: 'loading application progress'
    });
  }

  async createDraft(siteName: string, audience: 'fellow' | 'mentor') {
    return this.execute<CreateApplicationDraftRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName'][':audience'].drafts.$post({
          param: { siteName, audience }
        }),
      logContext: 'starting application'
    });
  }

  async saveDraft(
    siteName: string,
    audience: 'fellow' | 'mentor',
    draftId: string,
    answers: ApplicationAnswerMap,
    consent: ApplicationConsentDraft | null
  ) {
    return this.execute<SaveApplicationDraftRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName'][':audience'].drafts[':draftId'].$put({
          param: { siteName, audience, draftId },
          json: {
            answers,
            consent: consent
              ? {
                  guardianName: consent.guardianName,
                  relationship: consent.relationship,
                  email: consent.email,
                  phone: consent.phone,
                  signatureName: consent.signatureName,
                  ...(consent.accepted ? { accepted: true as const } : {})
                }
              : undefined
          }
        }),
      logContext: 'saving application progress'
    });
  }

  async prepareUpload(
    siteName: string,
    audience: 'fellow' | 'mentor',
    draftId: string,
    body: { questionId: string; fileName: string; contentType: string; byteSize: number }
  ) {
    return this.execute<UploadApplicationFileRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName'][':audience'].drafts[':draftId'].files.$post({
          param: { siteName, audience, draftId },
          json: body
        }),
      logContext: 'preparing application upload'
    });
  }

  async submit(
    siteName: string,
    audience: 'fellow' | 'mentor',
    draftId: string,
    answers: ApplicationAnswerMap,
    consent?: {
      guardianName: string;
      relationship: string;
      email: string;
      phone: string;
      accepted?: true;
      signatureName?: string;
    }
  ) {
    return this.execute<SubmitApplicationRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName'][':audience'].drafts[':draftId'].submit.$post({
          param: { siteName, audience, draftId },
          json: { answers, consent }
        }),
      logContext: 'submitting application'
    });
  }

  async checkWard(siteName: string, audience: 'fellow' | 'mentor', address: string) {
    return this.execute<CheckWardRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName'][':audience']['ward-check'].$post({
          param: { siteName, audience },
          json: { address }
        }),
      logContext: 'checking ward'
    });
  }

  async recordInterest(
    siteName: string,
    audience: 'fellow' | 'mentor',
    body: {
      name: string;
      email: string;
      phone?: string;
      dateOfBirth?: string;
      address?: string;
      reason: 'age' | 'ward';
    }
  ) {
    return this.execute<RecordInterestRequest>({
      requestFn: () =>
        classroomio['org-site'].applications[':siteName'][':audience'].interest.$post({
          param: { siteName, audience },
          json: body
        }),
      logContext: 'saving application interest'
    });
  }

  async verifyDocument(formId: string, submissionId: string, documentId: string) {
    return this.execute<VerifyApplicationDocumentRequest>({
      requestFn: () =>
        classroomio.organization.applications[':formId'].submissions[':submissionId'].documents[
          ':documentId'
        ].verify.$post({
          param: { formId, submissionId, documentId }
        }),
      logContext: 'verifying application document',
      onSuccess: () => {
        void this.loadSubmission(formId, submissionId);
      }
    });
  }

  async downloadDocument(documentId: string, fileName: string) {
    const response = await classroomio.organization.applications.documents[':documentId'].$get({
      param: { documentId }
    });
    if (!response.ok) {
      this.error = 'Could not open that file.';
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }
}

export const applicationApi = new ApplicationApi();
