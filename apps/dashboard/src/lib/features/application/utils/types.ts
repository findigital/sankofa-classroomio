import { classroomio, type InferResponseType } from '$lib/utils/services/api';

export type GetPublicApplicationRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['$get'];
export type GetPublicApplicationSuccess = Extract<InferResponseType<GetPublicApplicationRequest>, { success: true }>;
export type PublicApplication = GetPublicApplicationSuccess['data'];
export type PublicApplicationQuestion = NonNullable<PublicApplication['form']>['questions'][number];

export type CreateApplicationDraftRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['drafts']['$post'];
export type ReadApplicationDraftRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['drafts'][':draftId']['$get'];
export type SaveApplicationDraftRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['drafts'][':draftId']['$put'];
export type UploadApplicationFileRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['drafts'][':draftId']['files']['$post'];
export type SubmitApplicationRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['drafts'][':draftId']['submit']['$post'];
export type CheckWardRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['ward-check']['$post'];
export type RecordInterestRequest =
  (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['interest']['$post'];

export type ListApplicationFormsRequest = typeof classroomio.organization.applications.$get;
export type CreateApplicationFormRequest = typeof classroomio.organization.applications.$post;
export type GetApplicationFormRequest = (typeof classroomio.organization.applications)[':formId']['$get'];
export type SaveApplicationFormRequest = (typeof classroomio.organization.applications)[':formId']['$put'];
export type ListApplicationSubmissionsRequest =
  (typeof classroomio.organization.applications)[':formId']['submissions']['$get'];
export type GetApplicationSubmissionRequest =
  (typeof classroomio.organization.applications)[':formId']['submissions'][':submissionId']['$get'];
export type SaveApplicationSubmissionRequest =
  (typeof classroomio.organization.applications)[':formId']['submissions'][':submissionId']['$patch'];
export type VerifyApplicationDocumentRequest =
  (typeof classroomio.organization.applications)[':formId']['submissions'][':submissionId']['documents'][':documentId']['verify']['$post'];
export type ResendGuardianConsentRequest =
  (typeof classroomio.organization.applications)[':formId']['submissions'][':submissionId']['guardian-consent']['resend']['$post'];
export type ReadGuardianConsentRequest =
  (typeof classroomio)['org-site']['applications'][':siteName']['guardian-consent'][':token']['$get'];
export type ConfirmGuardianConsentRequest =
  (typeof classroomio)['org-site']['applications'][':siteName']['guardian-consent'][':token']['$post'];
export type ExportApplicationSubmissionsRequest =
  (typeof classroomio.organization.applications)[':formId']['submissions']['export']['$get'];

export type ApplicationFormList = Extract<InferResponseType<ListApplicationFormsRequest>, { success: true }>['data'];
export type ApplicationFormDetail = Extract<InferResponseType<GetApplicationFormRequest>, { success: true }>['data'];
export type ApplicationSubmissionList = Extract<
  InferResponseType<ListApplicationSubmissionsRequest>,
  { success: true }
>['data'];
export type ApplicationSubmissionDetail = Extract<
  InferResponseType<GetApplicationSubmissionRequest>,
  { success: true }
>['data'];

export type ApplicationAnswerMap = Record<
  string,
  {
    text?: string;
    choices?: string[];
    checked?: boolean;
    date?: string;
    documentIds?: string[];
  }
>;

export type ApplicationConsentDraft = {
  guardianName: string;
  relationship: string;
  email: string;
  phone: string;
  accepted: boolean;
  signatureName: string;
};

export type ApplicationQuestionDraft = {
  id?: string;
  type: ApplicationFormDetail['questions'][number]['type'];
  label: string;
  description: string;
  required: boolean;
  optionsText: string;
  adminNote: string;
  section: string;
  role?: ApplicationFormDetail['questions'][number]['config']['role'];
  maxSelections?: number;
  maxBytes?: number;
  showWhenQuestionId?: string;
  showWhenChoice?: string;
};
