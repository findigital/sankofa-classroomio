<script lang="ts">
  import { onMount } from 'svelte';

  import { Button } from '@cio/ui/base/button';
  import { Checkbox } from '@cio/ui/base/checkbox';
  import { Input } from '@cio/ui/base/input';
  import { Textarea } from '@cio/ui/base/textarea';
  import * as Field from '@cio/ui/base/field';
  import * as RadioGroup from '@cio/ui/base/radio-group';
  import { ScrollToTop } from '@cio/ui/custom/scroll-to-top';
  import { Wordmark } from '@cio/ui/custom/wordmark';
  import { LandingThemeScope } from '@cio/ui/custom/org-landing-page';
  import { EAST_RIVER_PROGRAM } from '@cio/utils/constants/east-river-program';
  import { ageAt, requiresGuardianConsent } from '@cio/utils/functions/application-eligibility';
  import { validateApplicationAnswers } from '@cio/utils/functions/application-answers';
  import { t } from '$lib/utils/functions/translations';

  import { applicationApi } from '../api/application.svelte';
  import type { ApplicationAnswerMap, ApplicationConsentDraft, PublicApplication } from '../utils/types';

  interface Props {
    audience: 'fellow' | 'mentor';
    siteName: string;
    orgName: string;
    accent?: string;
    application: PublicApplication | null;
  }

  let { audience, siteName, orgName, accent, application }: Props = $props();

  let step = $state<'questions' | 'consent' | 'done'>('questions');
  let answers = $state<ApplicationAnswerMap>({});
  let consent = $state<ApplicationConsentDraft>({
    guardianName: '',
    relationship: '',
    email: '',
    phone: '',
    accepted: false,
    signatureName: ''
  });
  let draftId = $state('');
  let errors = $state<Record<string, string>>({});
  let formError = $state('');
  let saving = $state(false);
  let reference = $state('');
  let emailSent = $state(false);
  let submittedOn = $state('');
  let fileNames = $state<Record<string, string>>({});

  const form = $derived(application?.form ?? null);
  const pageTitle = $derived(
    form?.title?.trim() ||
      (audience === 'mentor'
        ? `${EAST_RIVER_PROGRAM.name} Mentor Application`
        : `${EAST_RIVER_PROGRAM.name} Application`)
  );
  const phase = $derived(application?.phase ?? 'missing');
  const openDate = $derived.by(() => {
    if (!form) return '';

    return new Intl.DateTimeFormat('en-US', {
      timeZone: form.timezone,
      month: 'short',
      day: 'numeric'
    }).format(new Date(form.opensAt));
  });
  const dateQuestion = $derived(form?.questions.find((question) => question.config?.role === 'date_of_birth'));
  const consentRequired = $derived.by(() => {
    const date = dateQuestion ? answers[dateQuestion.id]?.date : undefined;
    if (!date || !form) return false;

    return requiresGuardianConsent(ageAt(date, new Date(), form.timezone));
  });

  function storageKey() {
    return form ? `east-river-application:${form.id}` : '';
  }

  let saveTimer = 0;

  function scheduleSave() {
    if (!draftId || !form) return;

    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      void applicationApi.saveDraft(siteName, audience, draftId, answers, consentRequired ? consent : null);
    }, 600);
  }

  async function ensureDraft() {
    if (!form || phase !== 'open') return;

    const stored = localStorage.getItem(storageKey());
    if (stored) {
      const loaded = await applicationApi.loadDraft(siteName, audience, stored);
      if (loaded) {
        draftId = stored;
        answers = (loaded.data.answers ?? {}) as ApplicationAnswerMap;
        const savedConsent = loaded.data.consent;
        if (savedConsent && typeof savedConsent === 'object') {
          const record = savedConsent as Record<string, unknown>;
          consent.guardianName = typeof record.guardianName === 'string' ? record.guardianName : '';
          consent.relationship = typeof record.relationship === 'string' ? record.relationship : '';
          consent.email = typeof record.email === 'string' ? record.email : '';
          consent.phone = typeof record.phone === 'string' ? record.phone : '';
          consent.signatureName = typeof record.signatureName === 'string' ? record.signatureName : '';
          consent.accepted = record.accepted === true;
        }
        for (const document of loaded.data.documents) {
          fileNames[document.id] = document.fileName;
        }
        return;
      }

      localStorage.removeItem(storageKey());
    }

    const created = await applicationApi.createDraft(siteName, audience);
    const nextId = created?.data.draftId;
    if (!nextId) return;

    draftId = nextId;
    localStorage.setItem(storageKey(), nextId);
  }

  function setText(questionId: string, text: string) {
    answers[questionId] = { ...answers[questionId], text };
    errors[questionId] = '';
    scheduleSave();
  }

  function setDate(questionId: string, date: string) {
    answers[questionId] = { ...answers[questionId], date };
    errors[questionId] = '';
    scheduleSave();
  }

  function setChecked(questionId: string, checked: boolean) {
    answers[questionId] = { ...answers[questionId], checked };
    errors[questionId] = '';
    scheduleSave();
  }

  function toggleChoice(questionId: string, option: string, checked: boolean) {
    const current = answers[questionId]?.choices ?? [];
    const choices = checked ? [...current, option] : current.filter((item) => item !== option);
    answers[questionId] = { ...answers[questionId], choices };
    errors[questionId] = '';
    scheduleSave();
  }

  async function uploadFile(questionId: string, file: File) {
    if (!draftId) return;

    formError = '';
    const prepared = await applicationApi.prepareUpload(siteName, audience, draftId, {
      questionId,
      fileName: file.name,
      contentType: file.type,
      byteSize: file.size
    });
    if (!prepared) {
      formError = $t('applications.public.upload_failed');
      return;
    }

    const uploaded = await fetch(prepared.data.uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': file.type },
      body: file
    });
    if (!uploaded.ok) {
      formError = $t('applications.public.upload_failed');
      return;
    }

    const documentId = prepared.data.documentId;
    answers[questionId] = { ...answers[questionId], documentIds: [documentId] };
    fileNames[documentId] = file.name;
    errors[questionId] = '';
    scheduleSave();
  }

  function validateQuestions() {
    if (!form) return false;

    const documentsByQuestion: Record<string, string[]> = {};
    for (const question of form.questions) {
      documentsByQuestion[question.id] = answers[question.id]?.documentIds ?? [];
    }
    const result = validateApplicationAnswers({
      questions: form.questions.map((question) => ({
        id: question.id,
        type: question.type,
        label: question.label,
        required: question.required,
        options: question.options ?? [],
        config: question.config ?? {}
      })),
      answers,
      documentsByQuestion
    });
    errors = Object.fromEntries(result.errors.map((error) => [error.questionId, error.message]));

    return result.errors.length === 0;
  }

  function continueForm() {
    formError = '';
    if (!validateQuestions()) {
      formError = $t('applications.public.check_form');
      return;
    }

    if (consentRequired) {
      step = 'consent';
      return;
    }

    void submitForm();
  }

  async function submitForm() {
    if (!draftId || !form) return;
    if (consentRequired && (!consent.accepted || !consent.guardianName.trim() || !consent.signatureName.trim())) {
      formError = $t('applications.public.consent_required');
      return;
    }

    saving = true;
    const result = await applicationApi.submit(
      siteName,
      audience,
      draftId,
      answers,
      consentRequired
        ? {
            guardianName: consent.guardianName.trim(),
            relationship: consent.relationship.trim(),
            email: consent.email.trim(),
            phone: consent.phone.trim(),
            accepted: true,
            signatureName: consent.signatureName.trim()
          }
        : undefined
    );
    saving = false;
    if (!result) {
      formError = applicationApi.error || $t('applications.public.submit_failed');
      return;
    }

    localStorage.removeItem(storageKey());
    reference = result.data.submissionId;
    emailSent = result.data.emailSent;
    submittedOn = result.data.submittedOn;
    step = 'done';
  }

  onMount(() => {
    void ensureDraft();
  });
</script>

<svelte:head>
  <title>{pageTitle}</title>
  {#if form?.description}
    <meta name="description" content={form.description} />
  {/if}
</svelte:head>

<LandingThemeScope theme="sankofa" {accent} class="ui:font-sans">
  <header class="border-b border-[var(--landing-border-soft)] px-5 py-4">
    <a href="/" class="text-[var(--landing-fg)] no-underline">
      <Wordmark name={orgName} />
    </a>
  </header>
  <main class="mx-auto w-full max-w-2xl px-5 py-8 md:py-12">
    {#if phase === 'before_open'}
      {#if form?.title}<p class="text-sm font-medium text-[var(--landing-fg-muted)]">{form.title}</p>{/if}
      <h1 class="mt-2 text-3xl font-semibold tracking-tight">{$t('applications.public.open', { date: openDate })}</h1>
      <p class="mt-3 text-base text-[var(--landing-fg-muted)]">{form?.description}</p>
    {:else if phase === 'closed'}
      <h1 class="text-3xl font-semibold tracking-tight">{$t('applications.public.closed')}</h1>
      <p class="mt-3 text-base text-[var(--landing-fg-muted)]">{form?.title}</p>
    {:else if phase !== 'open' || !form}
      {#if form?.title}<p class="text-sm font-medium text-[var(--landing-fg-muted)]">{form.title}</p>{/if}
      <h1 class="mt-2 text-3xl font-semibold tracking-tight">
        {phase === 'unpublished' ? $t('applications.public.unpublished') : $t('applications.public.missing')}
      </h1>
    {:else if step === 'done'}
      <h1 class="text-3xl font-semibold tracking-tight">{$t('applications.public.received')}</h1>
      <p class="mt-3 text-base">{form.title}</p>
      <p class="mt-4 text-base">
        {$t('applications.public.reference')} <strong>{reference}</strong>
      </p>
      <p class="mt-2 text-sm text-[var(--landing-fg-muted)]">{submittedOn}</p>
      {#if emailSent}
        <p class="mt-4 text-base">{$t('applications.public.email_sent')}</p>
      {/if}
    {:else if step === 'consent'}
      <h1 class="text-3xl font-semibold tracking-tight">{$t('applications.public.consent_heading')}</h1>
      <p class="mt-3 text-base text-[var(--landing-fg-muted)]">{$t('applications.public.consent_intro')}</p>
      <Field.Group class="mt-8">
        <Field.Field>
          <Field.Label for="guardian-name">{$t('applications.public.guardian_name')}</Field.Label>
          <Input id="guardian-name" bind:value={consent.guardianName} oninput={scheduleSave} required />
        </Field.Field>
        <Field.Field>
          <Field.Label for="guardian-relationship">{$t('applications.public.guardian_relationship')}</Field.Label>
          <Input id="guardian-relationship" bind:value={consent.relationship} oninput={scheduleSave} required />
        </Field.Field>
        <Field.Field>
          <Field.Label for="guardian-email">{$t('applications.public.guardian_email')}</Field.Label>
          <Input id="guardian-email" type="email" bind:value={consent.email} oninput={scheduleSave} required />
        </Field.Field>
        <Field.Field>
          <Field.Label for="guardian-phone">{$t('applications.public.guardian_phone')}</Field.Label>
          <Input id="guardian-phone" type="tel" bind:value={consent.phone} oninput={scheduleSave} required />
        </Field.Field>
        <Field.Field orientation="horizontal">
          <Checkbox id="guardian-accepted" bind:checked={consent.accepted} onCheckedChange={scheduleSave} />
          <Field.Label for="guardian-accepted">{form.consentStatement}</Field.Label>
        </Field.Field>
        <Field.Field>
          <Field.Label for="guardian-signature">{$t('applications.public.signature')}</Field.Label>
          <Input id="guardian-signature" bind:value={consent.signatureName} oninput={scheduleSave} required />
          <Field.Description>{$t('applications.public.signature_help')}</Field.Description>
        </Field.Field>
      </Field.Group>
      {#if formError}<p class="mt-4 text-sm text-red-700" role="alert">{formError}</p>{/if}
      <div class="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" size="sm" onclick={() => (step = 'questions')}>
          {$t('applications.public.back')}
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={saving}
          style="background-color: var(--landing-fg); color: var(--landing-bg);"
          onclick={() => void submitForm()}
        >
          {$t('applications.public.submit')}
        </Button>
      </div>
    {:else}
      <h1 class="text-3xl font-semibold tracking-tight">{form.title}</h1>
      {#if form.description}<p class="mt-3 text-base text-[var(--landing-fg-muted)]">{form.description}</p>{/if}
      <p class="mt-2 text-sm text-[var(--landing-fg-muted)]">{$t('applications.public.progress')}</p>
      <form
        class="mt-8 flex flex-col gap-6"
        onsubmit={(event) => {
          event.preventDefault();
          continueForm();
        }}
      >
        {#each form.questions as question (question.id)}
          <Field.Field>
            {#if question.type === 'certification'}
              <div class="flex items-start gap-3">
                <Checkbox
                  id={question.id}
                  checked={answers[question.id]?.checked === true}
                  onCheckedChange={(checked) => setChecked(question.id, checked === true)}
                  aria-invalid={Boolean(errors[question.id])}
                />
                <Field.Label for={question.id}>{question.label}</Field.Label>
              </div>
            {:else}
              <Field.Label for={question.id}>
                {question.label}{question.required ? '' : ` (${$t('applications.public.optional')})`}
              </Field.Label>
              {#if question.description}
                <Field.Description id="{question.id}-help">{question.description}</Field.Description>
              {/if}
              {#if question.type === 'long_text'}
                <Textarea
                  id={question.id}
                  value={answers[question.id]?.text ?? ''}
                  aria-describedby={question.description ? `${question.id}-help` : undefined}
                  aria-invalid={Boolean(errors[question.id])}
                  oninput={(event) => setText(question.id, event.currentTarget.value)}
                />
              {:else if question.type === 'yes_no'}
                <RadioGroup.Root
                  value={answers[question.id]?.text ?? ''}
                  onValueChange={(value) => setText(question.id, value)}
                >
                  <div class="flex items-center gap-2">
                    <RadioGroup.Item value="yes" id="{question.id}-yes" />
                    <Field.Label for="{question.id}-yes">{$t('applications.public.yes')}</Field.Label>
                  </div>
                  <div class="flex items-center gap-2">
                    <RadioGroup.Item value="no" id="{question.id}-no" />
                    <Field.Label for="{question.id}-no">{$t('applications.public.no')}</Field.Label>
                  </div>
                </RadioGroup.Root>
              {:else if question.type === 'single_choice'}
                <RadioGroup.Root
                  value={answers[question.id]?.text ?? ''}
                  onValueChange={(value) => setText(question.id, value)}
                >
                  {#each question.options as option (option)}
                    <div class="flex items-center gap-2">
                      <RadioGroup.Item value={option} id="{question.id}-{option}" />
                      <Field.Label for="{question.id}-{option}">{option}</Field.Label>
                    </div>
                  {/each}
                </RadioGroup.Root>
              {:else if question.type === 'multi_choice'}
                {#each question.options as option (option)}
                  <div class="flex items-start gap-2">
                    <Checkbox
                      id="{question.id}-{option}"
                      checked={(answers[question.id]?.choices ?? []).includes(option)}
                      onCheckedChange={(checked) => toggleChoice(question.id, option, checked === true)}
                    />
                    <Field.Label for="{question.id}-{option}">{option}</Field.Label>
                  </div>
                {/each}
              {:else if question.type === 'date'}
                <Input
                  id={question.id}
                  type="date"
                  value={answers[question.id]?.date ?? ''}
                  aria-invalid={Boolean(errors[question.id])}
                  oninput={(event) => setDate(question.id, event.currentTarget.value)}
                />
              {:else if question.type === 'file'}
                <Input
                  id={question.id}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  aria-invalid={Boolean(errors[question.id])}
                  oninput={(event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) void uploadFile(question.id, file);
                  }}
                />
                {#each answers[question.id]?.documentIds ?? [] as documentId (documentId)}
                  <p class="text-sm">{fileNames[documentId] ?? $t('applications.public.file_ready')}</p>
                {/each}
              {:else}
                <Input
                  id={question.id}
                  type={question.type === 'email' ? 'email' : question.type === 'phone' ? 'tel' : 'text'}
                  value={answers[question.id]?.text ?? ''}
                  aria-describedby={question.description ? `${question.id}-help` : undefined}
                  aria-invalid={Boolean(errors[question.id])}
                  oninput={(event) => setText(question.id, event.currentTarget.value)}
                />
              {/if}
            {/if}
            {#if errors[question.id]}
              <p id="{question.id}-error" class="text-sm text-red-700" role="alert">{errors[question.id]}</p>
            {/if}
          </Field.Field>
        {/each}
        {#if formError}<p class="text-sm text-red-700" role="alert">{formError}</p>{/if}
        <Button
          type="submit"
          class="w-full sm:w-auto"
          style="background-color: var(--landing-fg); color: var(--landing-bg);"
        >
          {consentRequired ? $t('applications.public.continue') : $t('applications.public.submit')}
        </Button>
      </form>
    {/if}
  </main>
  <ScrollToTop label={$t('common.scroll_to_top')} />
</LandingThemeScope>
