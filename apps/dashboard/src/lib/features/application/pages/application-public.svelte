<script lang="ts">
  import { onMount, tick } from 'svelte';

  import { Button } from '@cio/ui/base/button';
  import { Input } from '@cio/ui/base/input';
  import { Textarea } from '@cio/ui/base/textarea';
  import * as Field from '@cio/ui/base/field';
  import * as RadioGroup from '@cio/ui/base/radio-group';
  import { Checkbox } from '@cio/ui/base/checkbox';
  import { ScrollToTop } from '@cio/ui/custom/scroll-to-top';
  import { EastRiverHeaderLogo } from '@cio/ui/custom/east-river-header-logo';
  import LandingThemeScope from '@cio/ui/custom/org-landing-page/landing-theme-scope.svelte';
  import { EAST_RIVER_PROGRAM } from '@cio/utils/constants/east-river-program';
  import { ageAt, fellowshipAgeDecision, requiresGuardianContact } from '@cio/utils/functions/application-eligibility';
  import {
    applicationDraftHasContent,
    applicationQuestionVisible,
    displayApplicationAnswer,
    toggleApplicationChoice,
    validateApplicationAnswers
  } from '@cio/utils/functions/application-answers';
  import {
    applicationWizardSteps,
    firstIncompleteWizardStep,
    type ApplicationWizardStep
  } from '@cio/utils/functions/application-steps';
  import { t } from '$lib/utils/functions/translations';

  import { applicationApi } from '../api/application.svelte';
  import type {
    ApplicationAnswerMap,
    ApplicationConsentDraft,
    PublicApplication,
    PublicApplicationQuestion
  } from '../utils/types';

  interface Props {
    audience: 'fellow' | 'mentor';
    siteName: string;
    orgName: string;
    application: PublicApplication | null;
  }

  let { audience, siteName, orgName, application }: Props = $props();

  const questionLabelClass = 'text-[12px] font-semibold leading-snug';
  const optionLabelClass = 'text-base font-medium leading-snug';
  const helperTextClass = 'text-[15px] leading-relaxed text-[var(--landing-fg-muted)]';
  const controlClass =
    'er-control h-11 text-base md:text-base focus-visible:border-[#0D2A68] focus-visible:ring-2 focus-visible:ring-[#0D2A68] focus-visible:ring-offset-2';
  const textareaClass =
    'er-control text-base md:text-base focus-visible:border-[#0D2A68] focus-visible:ring-2 focus-visible:ring-[#0D2A68] focus-visible:ring-offset-2';
  const choiceControlClass = 'size-5';
  const errorTextClass = 'text-base text-[#D0021B]';
  const introHeadingClass = 'text-4xl leading-[1.02] font-extrabold tracking-[-0.025em] md:text-5xl';
  const introKickerClass = 'er-kicker flex items-center gap-3 text-base font-bold text-[var(--landing-fg)]';
  const actionButtonClass = 'er-next h-10 px-4 text-base';
  const choiceCardClass =
    'er-choice flex w-full cursor-pointer items-center gap-3 rounded-xl border border-[var(--landing-border)] bg-white px-4 py-3 text-left transition-colors';

  let stepKey = $state('');
  let headingEl = $state<HTMLHeadingElement | null>(null);
  let eligibilityPassed = $state(false);
  let answers = $state<ApplicationAnswerMap>({});
  let consent = $state<ApplicationConsentDraft>({
    guardianName: '',
    relationship: '',
    email: '',
    phone: '',
    accepted: false,
    signatureName: ''
  });
  let interest = $state({ name: '', email: '', phone: '' });
  let draftId = $state('');
  let errors = $state<Record<string, string>>({});
  let formError = $state('');
  let saving = $state(false);
  let reference = $state('');
  let emailSent = $state(false);
  let submittedOn = $state('');
  let fileNames = $state<Record<string, string>>({});
  let eligibilityMessage = $state('');
  let ineligibleReason = $state<'age' | 'ward'>('age');
  let interestSaved = $state(false);
  let choiceRejectTick = $state(0);
  let stepDirection = $state<'forward' | 'back'>('forward');
  let autosaveState = $state<'idle' | 'saving' | 'saved'>('idle');
  let shakeTick = $state(0);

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
  const addressQuestion = $derived(form?.questions.find((question) => question.config?.role === 'home_address'));
  const wardQuestion = $derived(form?.questions.find((question) => /ward 7/i.test(question.label)));
  const guardianRequired = $derived.by(() => {
    const date = dateQuestion ? answers[dateQuestion.id]?.date : undefined;
    if (!date || !form || audience !== 'fellow') return false;

    return requiresGuardianContact(ageAt(date, new Date(), form.timezone));
  });
  const showDataUse = $derived(Boolean(form?.questions.some((question) => question.type === 'file')));
  const steps = $derived.by(() => {
    if (!form) return [];

    return applicationWizardSteps({
      sections: form.sections,
      questions: form.questions.map((question, index) => ({
        id: question.id,
        position: index,
        config: { section: question.config?.section }
      })),
      includeGuardian: guardianRequired,
      guardianTitle: $t('applications.public.guardian_heading'),
      reviewTitle: $t('applications.public.review_heading'),
      ungroupedTitle: $t('applications.public.ungrouped')
    });
  });
  const currentIndex = $derived(steps.findIndex((step) => step.key === stepKey));
  const currentStep = $derived(currentIndex >= 0 ? steps[currentIndex] : undefined);

  type StoredProgress = {
    draftId: string;
    stepKey?: string;
    eligibilityToken?: string;
  };

  function storageKey() {
    return form ? `east-river-application:${form.id}` : '';
  }

  function readStored(): StoredProgress | null {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return null;
    if (!raw.startsWith('{')) return { draftId: raw };

    try {
      const parsed = JSON.parse(raw) as StoredProgress;
      if (typeof parsed.draftId !== 'string') return null;

      return parsed;
    } catch {
      return null;
    }
  }

  function eligibilityToken() {
    const date = dateQuestion ? (answers[dateQuestion.id]?.date ?? '') : '';
    const ward = wardQuestion ? (answers[wardQuestion.id]?.text ?? '') : '';
    const address = addressQuestion ? (answers[addressQuestion.id]?.text ?? '') : '';

    return `${date}|${ward}|${address}`;
  }

  function writeStored() {
    if (!form || !draftId) return;

    localStorage.setItem(
      storageKey(),
      JSON.stringify({
        draftId,
        stepKey,
        eligibilityToken: eligibilityPassed ? eligibilityToken() : ''
      })
    );
  }

  function questionsFor(step: ApplicationWizardStep) {
    if (!form) return [];

    const ids = new Set(step.questionIds);

    return form.questions.filter((question) => ids.has(question.id) && applicationQuestionVisible(question, answers));
  }

  function stepComplete(step: ApplicationWizardStep) {
    if (step.kind === 'guardian') {
      return Boolean(
        consent.guardianName.trim() && consent.relationship.trim() && consent.email.trim() && consent.phone.trim()
      );
    }

    if (step.kind === 'review') return false;

    const questions = questionsFor(step);
    if (questionErrors(questions).length > 0) return false;

    const checksAddress = questions.some(
      (question) => question.config?.role === 'date_of_birth' || question.config?.role === 'home_address'
    );

    return checksAddress ? eligibilityPassed : true;
  }

  async function focusStep() {
    await tick();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    headingEl?.focus({ preventScroll: true });
  }

  async function goTo(key: string) {
    formError = '';
    errors = {};
    const nextIndex = steps.findIndex((step) => step.key === key);
    if (currentIndex >= 0 && nextIndex >= 0) {
      stepDirection = nextIndex < currentIndex ? 'back' : 'forward';
    }
    await flushDraft();
    shakeTick = 0;
    stepKey = key;
    writeStored();
    await focusStep();
  }

  let saveTimer = 0;
  let autosaveOpen = true;
  let creatingDraft: Promise<boolean> | null = null;

  function draftHasContent() {
    return applicationDraftHasContent(answers, consent);
  }

  function scheduleSave() {
    if (!autosaveOpen || !form || phase !== 'open' || !draftHasContent()) return;

    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      void flushDraft();
    }, 600);
  }

  function stopAutosave() {
    autosaveOpen = false;
    window.clearTimeout(saveTimer);
  }

  async function ensureServerDraft() {
    if (draftId) return true;
    if (!form || phase !== 'open') return false;
    if (creatingDraft) return creatingDraft;

    creatingDraft = createServerDraft().finally(() => {
      creatingDraft = null;
    });

    return creatingDraft;
  }

  async function createServerDraft() {
    const created = await applicationApi.createDraft(siteName, audience);
    const nextId = created?.data.draftId;
    if (!nextId) return false;

    draftId = nextId;
    writeStored();

    return true;
  }

  async function flushDraft() {
    window.clearTimeout(saveTimer);
    if (!autosaveOpen || !form || phase !== 'open' || !draftHasContent()) return;

    autosaveState = 'saving';
    const ready = await ensureServerDraft();
    if (!ready || !draftId) {
      autosaveState = 'idle';
      return;
    }

    await applicationApi.saveDraft(siteName, audience, draftId, answers, guardianRequired ? consent : null);
    autosaveState = 'saved';
  }

  async function resumeDraft() {
    if (!form || phase !== 'open') return;

    const stored = readStored();
    if (!stored) {
      stepKey = steps[0]?.key ?? '';
      await focusStep();
      return;
    }

    const loaded = await applicationApi.loadDraft(siteName, audience, stored.draftId);
    if (!loaded) {
      localStorage.removeItem(storageKey());
      stepKey = steps[0]?.key ?? '';
      await focusStep();
      return;
    }

    draftId = stored.draftId;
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
    await resume(stored);
  }

  async function resume(stored: StoredProgress) {
    await tick();
    eligibilityPassed = Boolean(stored.eligibilityToken) && stored.eligibilityToken === eligibilityToken();
    const index = firstIncompleteWizardStep(steps, stepComplete);
    stepKey = steps[index]?.key ?? steps[0]?.key ?? '';
    writeStored();
    await focusStep();
  }

  function setText(questionId: string, text: string) {
    answers[questionId] = { ...answers[questionId], text };
    errors[questionId] = '';
    if ((addressQuestion && questionId === addressQuestion.id) || (wardQuestion && questionId === wardQuestion.id)) {
      eligibilityMessage = '';
      eligibilityPassed = false;
    }
    scheduleSave();
  }

  function setDate(questionId: string, date: string) {
    answers[questionId] = { ...answers[questionId], date };
    errors[questionId] = '';
    if (dateQuestion && questionId === dateQuestion.id) eligibilityPassed = false;
    scheduleSave();
  }

  function setChecked(questionId: string, checked: boolean) {
    answers[questionId] = { ...answers[questionId], checked };
    errors[questionId] = '';
    scheduleSave();
  }

  function toggleChoice(questionId: string, option: string, checked: boolean) {
    const current = answers[questionId]?.choices ?? [];
    const question = form?.questions.find((item) => item.id === questionId);
    const next = toggleApplicationChoice({
      current,
      option,
      checked,
      maxSelections: question?.config?.maxSelections
    });
    if (next.error) {
      errors[questionId] = next.error;
      formError = $t('applications.public.check_form');
      choiceRejectTick += 1;
      return;
    }

    answers[questionId] = { ...answers[questionId], choices: next.choices };
    errors[questionId] = '';
    formError = '';
    scheduleSave();
  }

  async function uploadFile(questionId: string, file: File) {
    formError = '';
    const ready = await ensureServerDraft();
    if (!ready || !draftId) {
      formError = $t('applications.public.upload_failed');
      return;
    }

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

  function questionErrors(questions: PublicApplicationQuestion[]) {
    if (!form) return [];

    const documentsByQuestion: Record<string, string[]> = {};
    for (const question of questions) {
      documentsByQuestion[question.id] = answers[question.id]?.documentIds ?? [];
    }
    const result = validateApplicationAnswers({
      questions: questions.map((question) => ({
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

    return result.errors;
  }

  async function validateQuestions(questions: PublicApplicationQuestion[]) {
    const next = questionErrors(questions);
    errors = Object.fromEntries(next.map((error) => [error.questionId, error.message]));
    if (!next[0]) return true;

    shakeTick += 1;
    formError = $t('applications.public.check_form');
    await tick();
    const questionId = next[0].questionId;
    const target =
      document.getElementById(questionId) ??
      document.getElementById(`${questionId}-error`) ??
      document.querySelector<HTMLElement>(`[data-question-id="${questionId}"]`);
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (target instanceof HTMLElement) target.focus();

    return false;
  }

  function prefillInterest() {
    if (!form) return;

    const nameQuestion = form.questions.find((question) => question.config?.role === 'applicant_name');
    const emailQuestion = form.questions.find((question) => question.config?.role === 'applicant_email');
    const phoneQuestion = form.questions.find((question) => question.config?.role === 'applicant_phone');
    interest.name = (nameQuestion && answers[nameQuestion.id]?.text) || interest.name;
    interest.email = (emailQuestion && answers[emailQuestion.id]?.text) || interest.email;
    interest.phone = (phoneQuestion && answers[phoneQuestion.id]?.text) || interest.phone;
  }

  function showIneligible(reason: 'age' | 'ward') {
    ineligibleReason = reason;
    interestSaved = false;
    prefillInterest();
    void goTo('ineligible');
  }

  async function checkEligibility() {
    if (!form || !dateQuestion) return;

    formError = '';
    eligibilityMessage = '';
    const gate = currentStep ? questionsFor(currentStep) : [];
    if (!(await validateQuestions(gate))) return;

    const date = answers[dateQuestion.id]?.date ?? '';
    const decision = fellowshipAgeDecision(ageAt(date, new Date(), form.timezone));
    if (decision !== 'eligible') {
      showIneligible('age');
      return;
    }

    if (wardQuestion && answers[wardQuestion.id]?.text === 'no') {
      showIneligible('ward');
      return;
    }

    const address = addressQuestion ? (answers[addressQuestion.id]?.text ?? '') : '';
    if (!addressQuestion || !address.trim()) return;

    saving = true;
    const result = await applicationApi.checkWard(siteName, audience, address.trim());
    saving = false;
    if (!result) {
      formError = applicationApi.error || $t('applications.public.submit_failed');
      return;
    }

    if (result.data.status === 'eligible') {
      eligibilityPassed = true;
      eligibilityMessage = $t('applications.public.eligibility_pass');
      advance();
      return;
    }

    if (result.data.status === 'outside') {
      showIneligible('ward');
      return;
    }

    formError = result.data.message;
  }

  function advance() {
    const next = steps[currentIndex + 1];
    if (!next) return;

    void goTo(next.key);
  }

  function goBack() {
    if (stepKey === 'ineligible') {
      const eligibility = steps.find((step) => step.questionIds.some((id) => id === dateQuestion?.id));
      void goTo(eligibility?.key ?? steps[0]?.key ?? '');
      return;
    }

    const previous = steps[currentIndex - 1];
    if (!previous) return;

    void goTo(previous.key);
  }

  async function continueStep() {
    if (!currentStep || !form) return;

    formError = '';
    if (currentStep.kind === 'review') {
      const reviewQuestions = questionsFor(currentStep);
      if (!(await validateQuestions(reviewQuestions))) return;

      void submitForm();
      return;
    }

    if (currentStep.kind === 'guardian') {
      if (
        !consent.guardianName.trim() ||
        !consent.relationship.trim() ||
        !consent.email.trim() ||
        !consent.phone.trim()
      ) {
        shakeTick += 1;
        formError = $t('applications.public.consent_required');
        document.getElementById('guardian-name')?.focus();
        return;
      }

      advance();
      return;
    }

    const questions = questionsFor(currentStep);
    if (!(await validateQuestions(questions))) return;

    const checksEligibility = questions.some(
      (question) => question.config?.role === 'date_of_birth' || question.config?.role === 'home_address'
    );
    if (checksEligibility && audience === 'fellow') {
      void checkEligibility();
      return;
    }

    advance();
  }

  function reviewValue(question: PublicApplicationQuestion): string {
    if (question.type === 'file') {
      const names = (answers[question.id]?.documentIds ?? []).map((id) => fileNames[id]).filter(Boolean);
      if (names.length > 0) return names.join(', ');
    }

    return displayApplicationAnswer(answers[question.id] ?? {});
  }

  async function submitForm() {
    if (!form) return;
    if (
      guardianRequired &&
      (!consent.guardianName.trim() || !consent.relationship.trim() || !consent.email.trim() || !consent.phone.trim())
    ) {
      formError = $t('applications.public.consent_required');
      const guardian = steps.find((step) => step.kind === 'guardian');
      if (guardian) void goTo(guardian.key);
      return;
    }

    await flushDraft();
    const ready = await ensureServerDraft();
    if (!ready || !draftId) {
      formError = $t('applications.public.submit_failed');
      return;
    }

    stopAutosave();
    saving = true;
    const result = await applicationApi.submit(
      siteName,
      audience,
      draftId,
      answers,
      guardianRequired
        ? {
            guardianName: consent.guardianName.trim(),
            relationship: consent.relationship.trim(),
            email: consent.email.trim(),
            phone: consent.phone.trim()
          }
        : undefined
    );
    saving = false;
    if (!result) {
      autosaveOpen = true;
      formError = applicationApi.error || $t('applications.public.submit_failed');
      return;
    }

    localStorage.removeItem(storageKey());
    reference = result.data.submissionId;
    emailSent = result.data.emailSent;
    submittedOn = result.data.submittedOn;
    stepKey = 'done';
    await focusStep();
  }

  async function saveInterest() {
    if (!form || !dateQuestion) return;
    if (!interest.name.trim() || !interest.email.trim()) {
      formError = $t('applications.public.check_form');
      return;
    }

    formError = '';
    saving = true;
    const saved = await applicationApi.recordInterest(siteName, audience, {
      name: interest.name.trim(),
      email: interest.email.trim(),
      phone: interest.phone.trim(),
      dateOfBirth: answers[dateQuestion.id]?.date,
      address: addressQuestion ? answers[addressQuestion.id]?.text : undefined,
      reason: ineligibleReason
    });
    saving = false;
    if (!saved) {
      formError = applicationApi.error || $t('applications.public.submit_failed');
      return;
    }

    interestSaved = true;
  }

  onMount(() => {
    void resumeDraft();
  });

  $effect(() => {
    if (!form || phase !== 'open' || !stepKey || stepKey === 'done' || stepKey === 'ineligible') return;
    if (steps.some((step) => step.key === stepKey)) return;

    const index = firstIncompleteWizardStep(steps, stepComplete);
    stepKey = steps[index]?.key ?? steps[0]?.key ?? '';
  });
</script>

{#snippet questionField(question: PublicApplicationQuestion)}
  <Field.Field data-question-id={question.id}>
    {#if question.type === 'certification'}
      <div class="flex items-start gap-3">
        <Checkbox
          id={question.id}
          class={choiceControlClass}
          checked={answers[question.id]?.checked === true}
          onCheckedChange={(checked) => setChecked(question.id, checked === true)}
          aria-invalid={Boolean(errors[question.id])}
        />
        <Field.Label for={question.id} class={questionLabelClass}>{question.label}</Field.Label>
      </div>
    {:else}
      <Field.Label for={question.id} class={questionLabelClass}>
        {question.label}{question.required ? '' : ` (${$t('applications.public.optional')})`}
      </Field.Label>
      {#if question.description}
        <Field.Description id="{question.id}-help" class={helperTextClass}>{question.description}</Field.Description>
      {/if}
      {#if question.type === 'long_text'}
        <Textarea
          id={question.id}
          class={textareaClass}
          value={answers[question.id]?.text ?? ''}
          aria-describedby={question.description ? `${question.id}-help` : undefined}
          aria-invalid={Boolean(errors[question.id])}
          oninput={(event) => setText(question.id, event.currentTarget.value)}
        />
      {:else if question.type === 'yes_no'}
        <RadioGroup.Root
          id={question.id}
          tabindex={-1}
          class="gap-3"
          value={answers[question.id]?.text ?? ''}
          onValueChange={(value) => setText(question.id, value)}
        >
          <label
            class="{choiceCardClass} {answers[question.id]?.text === 'yes' ? 'is-active' : ''}"
            for="{question.id}-yes"
          >
            <RadioGroup.Item value="yes" id="{question.id}-yes" class={choiceControlClass} />
            <span class="{optionLabelClass} flex-1">{$t('applications.public.yes')}</span>
            {#if answers[question.id]?.text === 'yes'}
              <span class="er-check" aria-hidden="true">✓</span>
            {/if}
          </label>
          <label
            class="{choiceCardClass} {answers[question.id]?.text === 'no' ? 'is-active' : ''}"
            for="{question.id}-no"
          >
            <RadioGroup.Item value="no" id="{question.id}-no" class={choiceControlClass} />
            <span class="{optionLabelClass} flex-1">{$t('applications.public.no')}</span>
            {#if answers[question.id]?.text === 'no'}
              <span class="er-check" aria-hidden="true">✓</span>
            {/if}
          </label>
        </RadioGroup.Root>
      {:else if question.type === 'single_choice'}
        <RadioGroup.Root
          id={question.id}
          tabindex={-1}
          class="gap-3"
          value={answers[question.id]?.text ?? ''}
          onValueChange={(value) => setText(question.id, value)}
        >
          {#each question.options as option (option)}
            <label
              class="{choiceCardClass} {answers[question.id]?.text === option ? 'is-active' : ''}"
              for="{question.id}-{option}"
            >
              <RadioGroup.Item value={option} id="{question.id}-{option}" class={choiceControlClass} />
              <span class="{optionLabelClass} flex-1">{option}</span>
              {#if answers[question.id]?.text === option}
                <span class="er-check" aria-hidden="true">✓</span>
              {/if}
            </label>
          {/each}
        </RadioGroup.Root>
      {:else if question.type === 'multi_choice'}
        {@const selectedChoices = answers[question.id]?.choices ?? []}
        {@const maxSelections = question.config?.maxSelections}
        {#if maxSelections}
          <div>
            <p
              class="er-count mb-1 inline-flex w-fit rounded-full bg-[#A5EBF3]/40 px-3 py-1 text-base font-semibold text-[#0D2A68]"
            >
              {$t('applications.public.selected_of', { count: selectedChoices.length, max: maxSelections })}
            </p>
          </div>
        {/if}
        <div
          id={question.id}
          tabindex="-1"
          role="group"
          class="flex flex-col gap-3"
          aria-describedby={errors[question.id] ? `${question.id}-error` : undefined}
        >
          {#each question.options as option (option)}
            {@const selected = selectedChoices.includes(option)}
            <label class="{choiceCardClass} {selected ? 'is-active' : ''}" for="{question.id}-{option}">
              {#key `${question.id}-${option}-${selected}-${errors[question.id] ?? ''}-${choiceRejectTick}`}
                <Checkbox
                  id="{question.id}-{option}"
                  class={choiceControlClass}
                  checked={selected}
                  onCheckedChange={(checked) => toggleChoice(question.id, option, checked === true)}
                />
              {/key}
              <span class="{optionLabelClass} flex-1">{option}</span>
              {#if selected}
                <span class="er-check" aria-hidden="true">✓</span>
              {/if}
            </label>
          {/each}
        </div>
      {:else if question.type === 'date'}
        <Input
          id={question.id}
          class={controlClass}
          type="date"
          value={answers[question.id]?.date ?? ''}
          aria-invalid={Boolean(errors[question.id])}
          oninput={(event) => setDate(question.id, event.currentTarget.value)}
        />
      {:else if question.type === 'file'}
        <Input
          id={question.id}
          class="{controlClass} pt-2"
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          aria-invalid={Boolean(errors[question.id])}
          oninput={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void uploadFile(question.id, file);
          }}
        />
        {#each answers[question.id]?.documentIds ?? [] as documentId (documentId)}
          <p class="text-base">{fileNames[documentId] ?? $t('applications.public.file_ready')}</p>
        {/each}
      {:else}
        <Input
          id={question.id}
          class={controlClass}
          type={question.type === 'email' ? 'email' : question.type === 'phone' ? 'tel' : 'text'}
          value={answers[question.id]?.text ?? ''}
          aria-describedby={question.description ? `${question.id}-help` : undefined}
          aria-invalid={Boolean(errors[question.id])}
          oninput={(event) => setText(question.id, event.currentTarget.value)}
        />
      {/if}
    {/if}
    {#if errors[question.id]}
      <p id="{question.id}-error" class={errorTextClass} role="alert">{errors[question.id]}</p>
    {/if}
  </Field.Field>
{/snippet}

<svelte:head>
  <title>{pageTitle}</title>
  {#if form?.description}
    <meta name="description" content={form.description} />
  {/if}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link
    href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@1,9..144,500;1,9..144,600&family=Source+Sans+3:wght@300;400;700;800;900&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<LandingThemeScope theme="sankofa" class="ui:font-sans">
  <div style="font-family: 'Source Sans 3', ui-sans-serif, system-ui, sans-serif; font-weight: 400;">
    <header class="border-b border-[var(--landing-border-soft)]">
      <div class="mx-auto flex max-w-[1180px] items-center px-5 py-3 md:px-8">
        <a
          href="/"
          class="rounded-sm text-[var(--landing-fg)] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--landing-fg)]"
        >
          <EastRiverHeaderLogo />
        </a>
      </div>
    </header>
    <main class="mx-auto w-full max-w-2xl px-5 py-10 md:py-16">
      {#if phase === 'before_open'}
        {#if form?.title}<p class={introKickerClass}>{form.title}</p>{/if}
        <h1 class="mt-4 {introHeadingClass}">
          {form && new Date(form.opensAt).getTime() <= Date.now()
            ? $t('applications.public.apply_now')
            : $t('applications.public.open', { date: openDate })}
        </h1>
        <p class="mt-3 text-lg leading-relaxed text-[var(--landing-fg-muted)]">
          {$t('applications.public.closed_body')}
        </p>
      {:else if phase === 'closed'}
        <h1 class={introHeadingClass}>{$t('applications.public.closed')}</h1>
        <p class="mt-3 text-lg leading-relaxed text-[var(--landing-fg-muted)]">
          {$t('applications.public.closed_body')}
        </p>
        {#if form?.title}<p class="mt-2 text-base text-[var(--landing-fg)]">{form.title}</p>{/if}
      {:else if phase !== 'open' || !form}
        {#if form?.title}<p class={introKickerClass}>{form.title}</p>{/if}
        <h1 class="mt-4 {introHeadingClass}">
          {phase === 'unpublished' ? $t('applications.public.unpublished') : $t('applications.public.missing')}
        </h1>
      {:else if stepKey === 'done'}
        <div class="er-done relative mb-6 flex justify-center">
          <svg class="er-done-mark" viewBox="0 0 72 72" aria-hidden="true">
            <circle cx="36" cy="36" r="30" fill="none" stroke="#0D2A68" stroke-width="3" />
            <path d="M22 37.5 31.5 47 51 26" fill="none" stroke="#21C02B" stroke-width="4" stroke-linecap="round" />
          </svg>
          <span class="er-burst" aria-hidden="true"></span>
        </div>
        <h1 bind:this={headingEl} tabindex="-1" class="{introHeadingClass} outline-none">
          {$t('applications.public.received')}
        </h1>
        <p class="mt-3 text-lg leading-relaxed">{form.title}</p>
        <p class="mt-4 text-base leading-relaxed">
          {$t('applications.public.reference')} <strong>{reference}</strong>
        </p>
        <p class="mt-2 text-base text-[var(--landing-fg)]">{submittedOn}</p>
        {#if emailSent}
          <p class="mt-4 text-base leading-relaxed">{$t('applications.public.email_sent')}</p>
        {/if}
      {:else if stepKey === 'ineligible'}
        <h1 bind:this={headingEl} tabindex="-1" class="{introHeadingClass} outline-none">
          {ineligibleReason === 'age'
            ? $t('applications.public.eligibility_age')
            : $t('applications.public.eligibility_ward')}
        </h1>
        {#if interestSaved}
          <p class="mt-4 text-base" role="status">{$t('applications.public.eligibility_saved')}</p>
        {:else}
          <p class="mt-3 text-lg leading-relaxed text-[var(--landing-fg-muted)]">
            {$t('applications.public.eligibility_interest')}
          </p>
          <Field.Group class="mt-8">
            <Field.Field>
              <Field.Label for="interest-name" class={questionLabelClass}
                >{$t('applications.public.interest_name')}</Field.Label
              >
              <Input id="interest-name" class={controlClass} bind:value={interest.name} />
            </Field.Field>
            <Field.Field>
              <Field.Label for="interest-email" class={questionLabelClass}
                >{$t('applications.public.interest_email')}</Field.Label
              >
              <Input id="interest-email" class={controlClass} type="email" bind:value={interest.email} />
            </Field.Field>
            <Field.Field>
              <Field.Label for="interest-phone" class={questionLabelClass}
                >{$t('applications.public.interest_phone')}</Field.Label
              >
              <Input id="interest-phone" class={controlClass} type="tel" bind:value={interest.phone} />
            </Field.Field>
          </Field.Group>
          {#if formError}<p class="mt-4 {errorTextClass}" role="alert">{formError}</p>{/if}
          <div class="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" class={actionButtonClass} onclick={goBack}>
              {$t('applications.public.back')}
            </Button>
            <Button type="button" class={actionButtonClass} disabled={saving} onclick={() => void saveInterest()}>
              {$t('applications.public.save_interest')}
            </Button>
          </div>
        {/if}
      {:else if currentStep}
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class={introKickerClass}>
            {$t('applications.public.step_count', {
              current: currentIndex + 1,
              total: steps.length
            })}
          </p>
          {#if autosaveState !== 'idle'}
            <p class="flex items-center gap-2 text-base text-[var(--landing-fg-muted)]" role="status">
              <span class="er-save-dot {autosaveState === 'saved' ? 'is-saved' : ''}" aria-hidden="true"></span>
              {autosaveState === 'saving' ? $t('applications.public.saving') : $t('applications.public.saved')}
            </p>
          {/if}
        </div>
        <p class="mt-1 text-base leading-relaxed text-[var(--landing-fg)]">{$t('applications.public.progress')}</p>
        <div
          class="mt-4 flex gap-1"
          role="progressbar"
          aria-label={$t('applications.public.steps')}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={currentIndex + 1}
        >
          {#each steps as step, index (step.key)}
            <span
              class="er-progress h-1.5 flex-1 {index <= currentIndex ? 'bg-[#0D2A68]' : 'bg-[var(--landing-border)]'}"
            ></span>
          {/each}
        </div>
        {#key `${stepKey}-${shakeTick}`}
          <div
            class="er-step mt-10 {stepDirection === 'back' ? 'from-back' : 'from-next'} {shakeTick > 0
              ? 'er-shake'
              : ''}"
          >
            <h1
              bind:this={headingEl}
              tabindex="-1"
              class="{introHeadingClass} outline-none"
              aria-label={$t('applications.public.step_progress', {
                current: currentIndex + 1,
                total: steps.length,
                name: currentStep.title
              })}
            >
              {currentStep.title}
            </h1>
            {#if currentIndex === 0 && form.description}
              <p class="mt-4 text-lg leading-relaxed text-[var(--landing-fg-muted)] md:text-xl">{form.description}</p>
            {/if}
            {#if currentIndex === 0 && showDataUse}
              <p class="mt-6 rounded-[4px] bg-[var(--landing-bg-section)] px-5 py-4 text-base leading-relaxed">
                {$t('applications.public.data_use')}
              </p>
            {/if}
            {#if currentStep.kind === 'review'}
              <p class="mt-3 text-lg leading-relaxed text-[var(--landing-fg-muted)]">
                {$t('applications.public.review_intro')}
              </p>
              <div class="mt-8 flex flex-col gap-8">
                {#each steps.filter((step) => step.kind !== 'review') as step (step.key)}
                  <section>
                    <div class="flex items-center justify-between gap-3">
                      <h2 class="text-lg font-medium">{step.title}</h2>
                      <Button type="button" variant="outline" class={actionButtonClass} onclick={() => goTo(step.key)}>
                        {$t('applications.public.edit_step')}
                      </Button>
                    </div>
                    {#if step.kind === 'guardian'}
                      <dl class="mt-3 flex flex-col gap-3">
                        <div>
                          <dt class="text-[17px] font-semibold">{$t('applications.public.guardian_name')}</dt>
                          <dd class="text-base leading-relaxed">{consent.guardianName}</dd>
                        </div>
                        <div>
                          <dt class="text-[17px] font-semibold">{$t('applications.public.guardian_relationship')}</dt>
                          <dd class="text-base leading-relaxed">{consent.relationship}</dd>
                        </div>
                        <div>
                          <dt class="text-[17px] font-semibold">{$t('applications.public.guardian_email')}</dt>
                          <dd class="text-base leading-relaxed">{consent.email}</dd>
                        </div>
                        <div>
                          <dt class="text-[17px] font-semibold">{$t('applications.public.guardian_phone')}</dt>
                          <dd class="text-base leading-relaxed">{consent.phone}</dd>
                        </div>
                      </dl>
                    {:else}
                      <dl class="mt-3 flex flex-col gap-3">
                        {#each questionsFor(step) as question (question.id)}
                          <div>
                            <dt class="text-[17px] font-semibold">{question.label}</dt>
                            <dd class="text-base leading-relaxed whitespace-pre-wrap text-[var(--landing-fg-muted)]">
                              {reviewValue(question)}
                            </dd>
                          </div>
                        {/each}
                      </dl>
                    {/if}
                  </section>
                {/each}
              </div>
            {:else if currentStep.kind === 'guardian'}
              <p class="mt-3 text-lg leading-relaxed text-[var(--landing-fg-muted)]">
                {$t('applications.public.guardian_intro')}
              </p>
            {/if}
            <form
              class="mt-8 flex flex-col gap-7"
              onsubmit={(event) => {
                event.preventDefault();
                void continueStep();
              }}
            >
              {#if currentStep.kind === 'guardian'}
                <Field.Group>
                  <Field.Field>
                    <Field.Label for="guardian-name" class={questionLabelClass}
                      >{$t('applications.public.guardian_name')}</Field.Label
                    >
                    <Input
                      id="guardian-name"
                      class={controlClass}
                      bind:value={consent.guardianName}
                      oninput={scheduleSave}
                      required
                    />
                  </Field.Field>
                  <Field.Field>
                    <Field.Label for="guardian-relationship" class={questionLabelClass}
                      >{$t('applications.public.guardian_relationship')}</Field.Label
                    >
                    <Input
                      id="guardian-relationship"
                      class={controlClass}
                      bind:value={consent.relationship}
                      oninput={scheduleSave}
                      required
                    />
                  </Field.Field>
                  <Field.Field>
                    <Field.Label for="guardian-email" class={questionLabelClass}
                      >{$t('applications.public.guardian_email')}</Field.Label
                    >
                    <Input
                      id="guardian-email"
                      class={controlClass}
                      type="email"
                      bind:value={consent.email}
                      oninput={scheduleSave}
                      required
                    />
                  </Field.Field>
                  <Field.Field>
                    <Field.Label for="guardian-phone" class={questionLabelClass}
                      >{$t('applications.public.guardian_phone')}</Field.Label
                    >
                    <Input
                      id="guardian-phone"
                      class={controlClass}
                      type="tel"
                      bind:value={consent.phone}
                      oninput={scheduleSave}
                      required
                    />
                  </Field.Field>
                </Field.Group>
              {:else}
                {#each questionsFor(currentStep) as question (question.id)}
                  {@render questionField(question)}
                {/each}
              {/if}
              {#if eligibilityMessage && currentStep.questionIds.some((id) => id === addressQuestion?.id)}
                <p class="text-base leading-relaxed" role="status">{eligibilityMessage}</p>
              {/if}
              {#if formError}<p class={errorTextClass} role="alert">{formError}</p>{/if}
              <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                {#if currentIndex > 0}
                  <Button type="button" variant="outline" class={actionButtonClass} onclick={goBack}>
                    {$t('applications.public.back')}
                  </Button>
                {/if}
                <Button
                  type="submit"
                  class={actionButtonClass}
                  disabled={saving}
                  style="background-color: var(--landing-fg); color: var(--landing-bg);"
                >
                  {#if saving}
                    <span class="er-spin mr-2 inline-block size-4 rounded-full border-2 border-white/40 border-t-white"
                    ></span>
                  {/if}
                  {currentStep.kind === 'review' ? $t('applications.public.submit') : $t('applications.public.next')}
                  <span class="er-next-arrow ml-1 inline-block" aria-hidden="true">→</span>
                </Button>
              </div>
            </form>
          </div>
        {/key}
      {:else}
        <p class="text-base leading-relaxed text-[var(--landing-fg)]">{$t('applications.public.progress')}</p>
      {/if}
    </main>
    <footer class="border-t border-[var(--landing-border-soft)] px-5 py-8">
      <p class="mx-auto max-w-2xl text-center text-sm leading-relaxed text-[var(--landing-fg-muted)]">
        {$t('applications.public.operated_by')}
      </p>
    </footer>
    <ScrollToTop label={$t('common.scroll_to_top')} />
  </div>
</LandingThemeScope>

<style>
  .er-choice.is-active {
    border-color: #0d2a68;
    background: rgb(165 235 243 / 0.2);
  }

  .er-check {
    display: inline-flex;
    width: 1.25rem;
    height: 1.25rem;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    background: #0d2a68;
    color: white;
    font-size: 0.75rem;
    animation: er-pop 0.22s ease;
  }

  .er-kicker::before {
    content: '';
    width: 2.5rem;
    height: 2px;
    flex: none;
    background: #fb182d;
  }

  .er-progress {
    transition: background-color 0.28s ease;
  }

  .er-step.from-next {
    animation: er-slide-next 0.22s ease;
  }

  .er-step.from-back {
    animation: er-slide-back 0.22s ease;
  }

  .er-shake {
    animation: er-shake 0.28s ease;
  }

  .er-save-dot {
    width: 0.55rem;
    height: 0.55rem;
    border-radius: 9999px;
    background: #ffb81f;
    animation: er-pulse 1s ease infinite;
  }

  .er-save-dot.is-saved {
    background: #21c02b;
    animation: none;
  }

  .er-next:hover .er-next-arrow {
    transform: translateX(4px);
  }

  .er-next-arrow {
    transition: transform 0.18s ease;
  }

  .er-spin {
    animation: er-spin 0.7s linear infinite;
  }

  .er-done-mark circle {
    stroke-dasharray: 190;
    stroke-dashoffset: 190;
    animation: er-draw 0.6s ease forwards;
  }

  .er-done-mark path {
    stroke-dasharray: 48;
    stroke-dashoffset: 48;
    animation: er-draw 0.4s ease 0.35s forwards;
  }

  .er-burst::before,
  .er-burst::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(circle, #ffb81f 0 4px, transparent 5px) 18% 30% / 8px 8px no-repeat,
      radial-gradient(circle, #1766d9 0 4px, transparent 5px) 78% 22% / 8px 8px no-repeat,
      radial-gradient(circle, #21c02b 0 4px, transparent 5px) 82% 70% / 8px 8px no-repeat,
      radial-gradient(circle, #5a01a7 0 4px, transparent 5px) 20% 74% / 8px 8px no-repeat,
      radial-gradient(circle, #a5ebf3 0 4px, transparent 5px) 50% 12% / 8px 8px no-repeat,
      radial-gradient(circle, #fb182d 0 3px, transparent 4px) 62% 82% / 7px 7px no-repeat,
      radial-gradient(circle, #fd87bc 0 3px, transparent 4px) 36% 84% / 7px 7px no-repeat;
    animation: er-burst 1s ease forwards;
  }

  @keyframes er-pop {
    from {
      transform: scale(0.4);
      opacity: 0;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }

  @keyframes er-slide-next {
    from {
      opacity: 0;
      transform: translateX(18px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes er-slide-back {
    from {
      opacity: 0;
      transform: translateX(-18px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes er-shake {
    0%,
    100% {
      transform: translateX(0);
    }
    30% {
      transform: translateX(-5px);
    }
    60% {
      transform: translateX(5px);
    }
  }

  @keyframes er-pulse {
    50% {
      opacity: 0.35;
    }
  }

  @keyframes er-spin {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes er-draw {
    to {
      stroke-dashoffset: 0;
    }
  }

  @keyframes er-burst {
    from {
      opacity: 1;
      transform: scale(0.6);
    }
    to {
      opacity: 0;
      transform: scale(1.25);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .er-check,
    .er-progress,
    .er-step,
    .er-shake,
    .er-save-dot,
    .er-next-arrow,
    .er-spin,
    .er-done-mark circle,
    .er-done-mark path,
    .er-burst::before,
    .er-burst::after {
      animation: none;
      transition: none;
      transform: none;
      opacity: 1;
      stroke-dashoffset: 0;
    }

    .er-burst {
      display: none;
    }
  }
</style>
