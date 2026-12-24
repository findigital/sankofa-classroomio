<script lang="ts">
  import { page } from '$app/state';

  import { Button } from '@cio/ui/base/button';
  import { Input } from '@cio/ui/base/input';
  import { Textarea } from '@cio/ui/base/textarea';
  import * as Field from '@cio/ui/base/field';
  import * as Page from '@cio/ui/base/page';
  import * as Select from '@cio/ui/base/select';
  import { Switch } from '@cio/ui/base/switch';
  import { ScrollToTop } from '@cio/ui/custom/scroll-to-top';
  import { Skeleton } from '@cio/ui/base/skeleton';
  import { APPLICATION_QUESTION_TYPES } from '@cio/utils/constants/application';
  import { dateTimeLocalToInstant, instantToDateTimeLocal } from '@cio/utils/functions/application-eligibility';
  import { t } from '$lib/utils/functions/translations';
  import { currentOrg } from '$lib/utils/store/org';

  import { applicationApi } from '../api/application.svelte';
  import type { ApplicationQuestionDraft } from '../utils/types';

  let loadedKey = '';
  let title = $state('');
  let description = $state('');
  let opensAt = $state('');
  let closesAt = $state('');
  let timezone = $state('America/New_York');
  let status = $state<'draft' | 'published'>('draft');
  let consentStatement = $state('');
  let sections = $state<{ key: string; title: string }[]>([]);
  let questions = $state<ApplicationQuestionDraft[]>([]);
  let saved = $state('');
  let saving = $state(false);

  const formId = $derived(page.params.formId ?? '');
  const orgPath = $derived(`/org/${page.params.slug}`);
  const current = $derived(
    JSON.stringify({ title, description, opensAt, closesAt, timezone, status, consentStatement, sections, questions })
  );
  const hasChanges = $derived(saved !== '' && current !== saved);

  function fromForm() {
    const form = applicationApi.form;
    if (!form) return;

    title = form.title;
    description = form.description;
    timezone = form.timezone;
    status = form.status;
    consentStatement = form.consentStatement;
    sections = (form.sections ?? []).map((section) => ({ key: section.key, title: section.title }));
    opensAt = instantToDateTimeLocal(new Date(form.opensAt), form.timezone);
    closesAt = instantToDateTimeLocal(new Date(form.closesAt), form.timezone);
    questions = form.questions.map((question) => ({
      id: question.id,
      type: question.type,
      label: question.label,
      description: question.description,
      required: question.required,
      optionsText: (question.options ?? []).join('\n'),
      adminNote: question.config?.adminNote ?? '',
      section: question.config?.section ?? '',
      role: question.config?.role,
      maxSelections: question.config?.maxSelections,
      maxBytes: question.config?.maxBytes,
      showWhenQuestionId: question.config?.showWhenQuestionId,
      showWhenChoice: question.config?.showWhenChoice
    }));
    saved = JSON.stringify({
      title,
      description,
      opensAt,
      closesAt,
      timezone,
      status,
      consentStatement,
      sections,
      questions
    });
  }

  $effect(() => {
    const organizationId = $currentOrg.id;
    if (!organizationId || !formId) return;

    const key = `${organizationId}:${formId}`;
    if (key === loadedKey) return;

    loadedKey = key;
    applicationApi.form = null;
    void applicationApi.load(formId).then(() => fromForm());
  });

  function addQuestion() {
    questions.push({
      type: 'short_text',
      label: '',
      description: '',
      required: false,
      optionsText: '',
      adminNote: '',
      section: ''
    });
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const next = index + direction;
    const currentQuestion = questions[index];
    const swap = questions[next];
    if (!currentQuestion || !swap) return;

    questions[index] = swap;
    questions[next] = currentQuestion;
  }

  function discard() {
    fromForm();
  }

  async function save() {
    const opens = dateTimeLocalToInstant(opensAt, timezone);
    const closes = dateTimeLocalToInstant(closesAt, timezone);
    if (!opens || !closes) return;

    saving = true;
    const savedForm = await applicationApi.save(formId, {
      title,
      description,
      opensAt: opens.toISOString(),
      closesAt: closes.toISOString(),
      timezone,
      status,
      consentStatement,
      sections,
      questions: questions.map((question) => ({
        id: question.id,
        type: question.type,
        label: question.label,
        description: question.description,
        required: question.required,
        options: question.optionsText
          .split('\n')
          .map((option) => option.trim())
          .filter(Boolean),
        config: {
          ...(question.role ? { role: question.role } : {}),
          ...(question.maxSelections ? { maxSelections: question.maxSelections } : {}),
          ...(question.maxBytes ? { maxBytes: question.maxBytes } : {}),
          ...(question.adminNote ? { adminNote: question.adminNote } : {}),
          ...(question.section ? { section: question.section } : {}),
          ...(question.showWhenQuestionId ? { showWhenQuestionId: question.showWhenQuestionId } : {}),
          ...(question.showWhenChoice ? { showWhenChoice: question.showWhenChoice } : {})
        }
      }))
    });
    saving = false;
    if (savedForm) fromForm();
  }
</script>

<Page.Root>
  <Page.Header>
    <Page.HeaderContent>
      <Page.Title>{$t('applications.admin.builder')}</Page.Title>
      <Page.Subtitle>
        <a class="underline" href="{orgPath}/applications">{$t('applications.admin.back')}</a>
      </Page.Subtitle>
    </Page.HeaderContent>
    <Page.Action>
      <Button href="{orgPath}/applications/{formId}/submissions" variant="secondary" size="sm">
        {$t('applications.admin.view_submissions')}
      </Button>
    </Page.Action>
  </Page.Header>
  <Page.Body>
    {#snippet child()}
      {#if !applicationApi.form}
        <Skeleton class="h-80 w-full" />
      {:else}
        <Field.Group>
          <Field.Set>
            <Field.Legend>{$t('applications.admin.details')}</Field.Legend>
            <Field.Field>
              <Field.Label for="application-title">{$t('applications.admin.title')}</Field.Label>
              <Input id="application-title" bind:value={title} />
            </Field.Field>
            <Field.Field>
              <Field.Label for="application-description">{$t('applications.admin.form_description')}</Field.Label>
              <Textarea id="application-description" bind:value={description} />
            </Field.Field>
            <Field.Field>
              <Field.Label for="application-opens">{$t('applications.admin.opens')}</Field.Label>
              <Input id="application-opens" type="datetime-local" bind:value={opensAt} />
            </Field.Field>
            <Field.Field>
              <Field.Label for="application-closes">{$t('applications.admin.closes')}</Field.Label>
              <Input id="application-closes" type="datetime-local" bind:value={closesAt} />
            </Field.Field>
            <Field.Field>
              <Field.Label for="application-timezone">{$t('applications.admin.timezone')}</Field.Label>
              <Input id="application-timezone" bind:value={timezone} />
            </Field.Field>
            <Field.Field>
              <Field.Label>{$t('applications.admin.publication')}</Field.Label>
              <Select.Root type="single" bind:value={status}>
                <Select.Trigger class="w-full">{$t(`applications.admin.status.${status}`)}</Select.Trigger>
                <Select.Content>
                  <Select.Item value="draft">{$t('applications.admin.status.draft')}</Select.Item>
                  <Select.Item value="published">{$t('applications.admin.status.published')}</Select.Item>
                </Select.Content>
              </Select.Root>
            </Field.Field>
            <Field.Field>
              <Field.Label for="application-consent">{$t('applications.admin.consent_statement')}</Field.Label>
              <Textarea id="application-consent" bind:value={consentStatement} />
            </Field.Field>
          </Field.Set>
          <Field.Separator />
          <Field.Set>
            <Field.Legend>{$t('applications.admin.sections')}</Field.Legend>
            {#each sections as section, index (section.key)}
              <Field.Field>
                <Field.Label for="section-{index}">{$t('applications.admin.section_title')}</Field.Label>
                <Input id="section-{index}" bind:value={section.title} />
              </Field.Field>
            {/each}
          </Field.Set>
          <Field.Separator />
          <Field.Set>
            <Field.Legend>{$t('applications.admin.questions')}</Field.Legend>
            {#each questions as question, index (question.id ?? index)}
              <div class="rounded-lg border p-4">
                <div class="mb-3 flex gap-2">
                  <Button type="button" variant="secondary" size="sm" onclick={() => moveQuestion(index, -1)}>
                    {$t('applications.admin.move_up')}
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onclick={() => moveQuestion(index, 1)}>
                    {$t('applications.admin.move_down')}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onclick={() => questions.splice(index, 1)}>
                    {$t('applications.admin.remove')}
                  </Button>
                </div>
                <Field.Group>
                  <Field.Field>
                    <Field.Label>{$t('applications.admin.question_type')}</Field.Label>
                    <Select.Root type="single" bind:value={question.type}>
                      <Select.Trigger class="w-full">{$t(`applications.admin.types.${question.type}`)}</Select.Trigger>
                      <Select.Content>
                        {#each APPLICATION_QUESTION_TYPES as type (type)}
                          <Select.Item value={type}>{$t(`applications.admin.types.${type}`)}</Select.Item>
                        {/each}
                      </Select.Content>
                    </Select.Root>
                  </Field.Field>
                  <Field.Field>
                    <Field.Label for="question-{index}-label">{$t('applications.admin.question_label')}</Field.Label>
                    <Input id="question-{index}-label" bind:value={question.label} />
                  </Field.Field>
                  <Field.Field>
                    <Field.Label for="question-{index}-description"
                      >{$t('applications.admin.question_help')}</Field.Label
                    >
                    <Textarea id="question-{index}-description" bind:value={question.description} />
                  </Field.Field>
                  {#if question.type === 'single_choice' || question.type === 'multi_choice'}
                    <Field.Field>
                      <Field.Label for="question-{index}-options">{$t('applications.admin.options')}</Field.Label>
                      <Textarea id="question-{index}-options" bind:value={question.optionsText} />
                    </Field.Field>
                  {/if}
                  {#if sections.length > 0}
                    <Field.Field>
                      <Field.Label>{$t('applications.admin.section')}</Field.Label>
                      <Select.Root type="single" bind:value={question.section}>
                        <Select.Trigger class="w-full">
                          {sections.find((section) => section.key === question.section)?.title ||
                            $t('applications.admin.section')}
                        </Select.Trigger>
                        <Select.Content>
                          {#each sections as section (section.key)}
                            <Select.Item value={section.key}>{section.title}</Select.Item>
                          {/each}
                        </Select.Content>
                      </Select.Root>
                    </Field.Field>
                  {/if}
                  <Field.Field>
                    <Field.Label for="question-{index}-note">{$t('applications.admin.admin_note')}</Field.Label>
                    <Input id="question-{index}-note" bind:value={question.adminNote} />
                  </Field.Field>
                  <Field.Field orientation="horizontal">
                    <Switch bind:checked={question.required} />
                    <Field.Label>{$t('applications.admin.required')}</Field.Label>
                  </Field.Field>
                </Field.Group>
              </div>
            {/each}
            <Button type="button" variant="secondary" onclick={addQuestion}
              >{$t('applications.admin.add_question')}</Button
            >
          </Field.Set>
        </Field.Group>
      {/if}
    {/snippet}
  </Page.Body>
  <Page.SettingsActions
    {hasChanges}
    loading={saving}
    statusLabel={$t('common.unsaved_changes.label')}
    discardLabel={$t('common.discard')}
    saveLabel={$t('common.save_changes')}
    onSave={() => void save()}
    onDiscard={discard}
  />
</Page.Root>
<ScrollToTop label={$t('common.scroll_to_top')} />
