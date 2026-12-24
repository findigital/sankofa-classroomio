<script lang="ts">
  import { page } from '$app/state';

  import { Button } from '@cio/ui/base/button';
  import { Checkbox } from '@cio/ui/base/checkbox';
  import { Textarea } from '@cio/ui/base/textarea';
  import * as Field from '@cio/ui/base/field';
  import * as Page from '@cio/ui/base/page';
  import * as Select from '@cio/ui/base/select';
  import { Skeleton } from '@cio/ui/base/skeleton';
  import { ScrollToTop } from '@cio/ui/custom/scroll-to-top';
  import { APPLICATION_SUBMISSION_STATUSES } from '@cio/utils/constants/application';
  import { displayYesNo } from '@cio/utils/functions/application-answers';
  import { groupBySections } from '@cio/utils/functions/application-steps';
  import { t } from '$lib/utils/functions/translations';
  import { currentOrg } from '$lib/utils/store/org';

  import { applicationApi } from '../api/application.svelte';

  let loadedKey = '';
  let status = $state('new');
  let notes = $state('');
  let permissionSlip = $state(false);
  let saving = $state(false);
  let resending = $state(false);
  let verifyingId = $state('');

  const formId = $derived(page.params.formId ?? '');
  const submissionId = $derived(page.params.submissionId ?? '');
  const orgPath = $derived(`/org/${page.params.slug}`);
  const detail = $derived(applicationApi.submission);
  const answerGroups = $derived(
    detail ? groupBySections(detail.sections ?? [], detail.answers, $t('applications.admin.other_answers')) : []
  );

  $effect(() => {
    const organizationId = $currentOrg.id;
    if (!organizationId || !formId || !submissionId) return;

    const key = `${organizationId}:${submissionId}`;
    if (key === loadedKey) return;

    loadedKey = key;
    applicationApi.submission = null;
    void applicationApi.loadSubmission(formId, submissionId).then(() => {
      const submission = applicationApi.submission?.submission;
      if (!submission) return;

      status = submission.status;
      notes = submission.internalNotes;
      permissionSlip = submission.guardianPermissionSlipCompleted;
    });
  });

  async function verify(documentId: string) {
    verifyingId = documentId;
    await applicationApi.verifyDocument(formId, submissionId, documentId);
    verifyingId = '';
  }

  async function resendGuardian() {
    resending = true;
    await applicationApi.resendGuardianConsent(formId, submissionId);
    resending = false;
  }

  async function save() {
    saving = true;
    await applicationApi.saveSubmission(formId, submissionId, {
      status: status as 'new' | 'reviewing' | 'accepted' | 'waitlisted' | 'declined' | 'not_eligible',
      internalNotes: notes,
      guardianPermissionSlipCompleted: permissionSlip
    });
    saving = false;
  }

  function answerText(value: Record<string, unknown> | null | undefined) {
    if (!value) return '';
    if (typeof value.text === 'string' && value.text) return displayYesNo(value.text);
    if (Array.isArray(value.choices)) return value.choices.join(', ');
    if (value.checked === true) return $t('applications.public.yes');
    if (typeof value.date === 'string') return value.date;

    return '';
  }
</script>

<Page.Root>
  <Page.Header>
    <Page.HeaderContent>
      <Page.Title>{detail?.submission.applicantName || $t('applications.admin.unnamed')}</Page.Title>
      <Page.Subtitle>
        <a class="underline" href="{orgPath}/applications/{formId}/submissions"
          >{$t('applications.admin.back_to_list')}</a
        >
      </Page.Subtitle>
    </Page.HeaderContent>
  </Page.Header>
  <Page.Body>
    {#snippet child()}
      {#if !detail}
        <Skeleton class="h-80 w-full" />
      {:else}
        <Field.Group>
          <Field.Set>
            <Field.Legend>{$t('applications.admin.review')}</Field.Legend>
            <p>
              {detail.submission.applicantEmail}{detail.submission.applicantPhone
                ? `, ${detail.submission.applicantPhone}`
                : ''}
            </p>
            {#if detail.submission.applicantAgeYears !== null}
              <p>{$t('applications.admin.age')}: {detail.submission.applicantAgeYears}</p>
            {/if}
            {#if detail.submission.eligibilityDetail}
              <p>{$t('applications.admin.eligibility_detail')}: {detail.submission.eligibilityDetail}</p>
            {/if}
            {#if detail.submission.applicantAgeYears !== null && detail.submission.applicantAgeYears < 18}
              <Field.Field orientation="horizontal">
                <Checkbox id="permission-slip" bind:checked={permissionSlip} />
                <Field.Label for="permission-slip">{$t('applications.admin.permission_slip_completed')}</Field.Label>
              </Field.Field>
            {/if}
            <p>
              {$t('applications.admin.consent')}:
              {#if !detail.submission.consentRequired}
                {$t('applications.admin.consent_not_required')}
              {:else if detail.consent?.confirmedAt}
                {$t('applications.admin.consent_confirmed', {
                  name: detail.consent.confirmedName || detail.consent.guardianName,
                  date: detail.consent.confirmedAt.slice(0, 10)
                })}
              {:else if permissionSlip}
                {$t('applications.admin.consent_manual')}
              {:else if detail.consent}
                {$t('applications.admin.consent_pending')}
              {:else}
                {$t('applications.admin.consent_missing')}
              {/if}
            </p>
            {#if detail.consent}
              <div class="rounded-lg border p-4 text-sm">
                <p class="font-medium">{$t('applications.public.guardian_heading')}</p>
                <p>{detail.consent.guardianName}, {detail.consent.relationship}</p>
                <p>{detail.consent.email}, {detail.consent.phone}</p>
                <p>{detail.consent.statementText}</p>
                {#if detail.consent.confirmedAt}
                  <p>
                    {$t('applications.admin.consent_confirmed', {
                      name: detail.consent.confirmedName || detail.consent.guardianName,
                      date: detail.consent.confirmedAt.slice(0, 10)
                    })}
                  </p>
                {:else}
                  <p>{$t('applications.admin.consent_pending')}</p>
                  <p>
                    {detail.consent.confirmationSentAt
                      ? $t('applications.admin.consent_sent', { date: detail.consent.confirmationSentAt.slice(0, 10) })
                      : $t('applications.admin.consent_not_sent')}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={resending}
                    onclick={() => void resendGuardian()}
                  >
                    {$t('applications.admin.consent_resend')}
                  </Button>
                {/if}
              </div>
            {/if}
            <Field.Field>
              <Field.Label>{$t('applications.admin.submission_state')}</Field.Label>
              <Select.Root type="single" bind:value={status}>
                <Select.Trigger class="w-full">{$t(`applications.admin.submission_status.${status}`)}</Select.Trigger>
                <Select.Content>
                  {#each APPLICATION_SUBMISSION_STATUSES as item (item)}
                    <Select.Item value={item}>{$t(`applications.admin.submission_status.${item}`)}</Select.Item>
                  {/each}
                </Select.Content>
              </Select.Root>
            </Field.Field>
            <Field.Field>
              <Field.Label for="application-notes">{$t('applications.admin.notes')}</Field.Label>
              <Textarea id="application-notes" bind:value={notes} />
            </Field.Field>
            <Button type="button" disabled={saving} onclick={() => void save()}
              >{$t('applications.admin.save_review')}</Button
            >
          </Field.Set>
          <Field.Separator />
          <Field.Set>
            <Field.Legend>{$t('applications.admin.answers')}</Field.Legend>
            {#each answerGroups as group (group.key || group.title)}
              <div class="flex flex-col gap-3">
                <h2 class="text-base font-semibold">{group.title}</h2>
                {#each group.items as answer (answer.id)}
                  <div>
                    <p class="font-medium">{answer.questionLabel}</p>
                    <p class="text-sm whitespace-pre-wrap">
                      {answerText(answer.value as Record<string, unknown>) ||
                        detail.documents
                          .filter((document) => document.questionId === answer.questionId)
                          .map((document) => document.fileName)
                          .join(', ')}
                    </p>
                  </div>
                {/each}
              </div>
            {/each}
          </Field.Set>
          <Field.Separator />
          <Field.Set>
            <Field.Legend>{$t('applications.admin.documents')}</Field.Legend>
            {#each detail.documents as document (document.id)}
              <div class="flex flex-col gap-2 rounded-lg border p-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onclick={() => void applicationApi.downloadDocument(document.id, document.fileName)}
                >
                  {$t('applications.admin.download', { name: document.fileName })}
                </Button>
                {#if document.addressCheckStatus}
                  <p data-testid="application-document-address-status">
                    {$t(`applications.admin.address_check.${document.addressCheckStatus}`)}
                  </p>
                  {#if document.extractedAddress}
                    <p>{$t('applications.admin.address_check.extracted')}: {document.extractedAddress}</p>
                  {/if}
                  {#if document.addressWard}
                    <p>{$t('applications.admin.address_check.ward', { ward: document.addressWard })}</p>
                  {/if}
                  {#if document.addressConfidence !== null}
                    <p>
                      {$t('applications.admin.address_check.confidence', {
                        confidence: document.addressConfidence
                      })}
                    </p>
                  {/if}
                  {#if document.addressVerifiedAt}
                    <p>
                      {$t('applications.admin.address_check.verified', {
                        date: document.addressVerifiedAt.slice(0, 10)
                      })}
                    </p>
                  {:else}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      testId="application-document-verify"
                      disabled={verifyingId === document.id}
                      onclick={() => void verify(document.id)}
                    >
                      {$t('applications.admin.address_check.mark_verified')}
                    </Button>
                  {/if}
                {/if}
              </div>
            {/each}
          </Field.Set>
        </Field.Group>
      {/if}
    {/snippet}
  </Page.Body>
</Page.Root>
<ScrollToTop label={$t('common.scroll_to_top')} />
