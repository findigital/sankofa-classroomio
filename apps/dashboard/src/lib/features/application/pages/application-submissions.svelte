<script lang="ts">
  import { page } from '$app/state';

  import { Button } from '@cio/ui/base/button';
  import { Input } from '@cio/ui/base/input';
  import * as Page from '@cio/ui/base/page';
  import * as Select from '@cio/ui/base/select';
  import { Skeleton } from '@cio/ui/base/skeleton';
  import * as Table from '@cio/ui/base/table';
  import { APPLICATION_SUBMISSION_STATUSES } from '@cio/utils/constants/application';
  import { DebouncedSearch } from '$lib/utils/functions/debounced-search.svelte';
  import { t } from '$lib/utils/functions/translations';
  import { currentOrg } from '$lib/utils/store/org';

  import { applicationApi } from '../api/application.svelte';

  let loadedKey = '';
  let status = $state('all');
  const search = new DebouncedSearch({
    onApply: () => {
      loadedKey = '';
    }
  });

  const formId = $derived(page.params.formId ?? '');
  const orgPath = $derived(`/org/${page.params.slug}`);

  async function load() {
    await applicationApi.listSubmissions(formId, status === 'all' ? undefined : status, search.applied || undefined);
  }

  $effect(() => {
    const organizationId = $currentOrg.id;
    if (!organizationId || !formId) return;

    const key = `${organizationId}:${formId}:${status}:${search.applied}`;
    if (key === loadedKey) return;

    loadedKey = key;
    applicationApi.submissions = null;
    void load();
  });

  async function exportCsv() {
    const exported = await applicationApi.exportCsv(formId, status === 'all' ? undefined : status);
    if (!exported) return;

    const blob = new Blob([exported.data.csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = exported.data.fileName;
    link.click();
    URL.revokeObjectURL(url);
  }
</script>

<Page.Root>
  <Page.Header>
    <Page.HeaderContent>
      <Page.Title>{$t('applications.admin.submissions')}</Page.Title>
      <Page.Subtitle>
        <a class="underline" href="{orgPath}/applications/{formId}">{$t('applications.admin.back_to_form')}</a>
      </Page.Subtitle>
    </Page.HeaderContent>
    <Page.Action>
      <Button type="button" variant="secondary" size="sm" onclick={() => void exportCsv()}>
        {$t('applications.admin.export')}
      </Button>
    </Page.Action>
  </Page.Header>
  <Page.Body>
    {#snippet child()}
      <div class="mb-4 flex flex-col gap-3 sm:flex-row">
        <Input
          class="w-full max-w-sm"
          value={search.draft}
          placeholder={$t('applications.admin.search')}
          aria-label={$t('applications.admin.search')}
          oninput={(event) => search.input(event.currentTarget.value)}
        />
      </div>
      <Select.Root
        type="single"
        value={status}
        onValueChange={(value) => {
          if (value) status = value;
        }}
      >
        <Select.Trigger class="w-full max-w-xs">{$t(`applications.admin.submission_status.${status}`)}</Select.Trigger>
        <Select.Content>
          <Select.Item value="all">{$t('applications.admin.submission_status.all')}</Select.Item>
          {#each APPLICATION_SUBMISSION_STATUSES as item (item)}
            <Select.Item value={item}>{$t(`applications.admin.submission_status.${item}`)}</Select.Item>
          {/each}
        </Select.Content>
      </Select.Root>
      {#if !applicationApi.submissions}
        <Skeleton class="h-48 w-full" />
      {:else if applicationApi.submissions.submissions.length === 0}
        <p>{$t('applications.admin.no_submissions')}</p>
      {:else}
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>{$t('applications.admin.applicant')}</Table.Head>
              <Table.Head>{$t('applications.admin.email')}</Table.Head>
              <Table.Head>{$t('applications.admin.age')}</Table.Head>
              <Table.Head>{$t('applications.admin.consent')}</Table.Head>
              <Table.Head>{$t('applications.admin.permission_slip')}</Table.Head>
              <Table.Head>{$t('applications.admin.submission_state')}</Table.Head>
              <Table.Head>{$t('applications.admin.address_check_column')}</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {#each applicationApi.submissions.submissions as submission (submission.id)}
              <Table.Row>
                <Table.Cell>
                  <a class="underline" href="{orgPath}/applications/{formId}/submissions/{submission.id}">
                    {submission.applicantName || $t('applications.admin.unnamed')}
                  </a>
                </Table.Cell>
                <Table.Cell>{submission.applicantEmail}</Table.Cell>
                <Table.Cell>{submission.applicantAgeYears ?? ''}</Table.Cell>
                <Table.Cell>
                  {submission.consentRequired
                    ? $t('applications.admin.consent_required')
                    : $t('applications.admin.consent_not_required')}
                </Table.Cell>
                <Table.Cell>
                  {#if submission.applicantAgeYears !== null && submission.applicantAgeYears < 18}
                    {submission.guardianPermissionSlipCompleted
                      ? $t('applications.public.yes')
                      : $t('applications.public.no')}
                  {/if}
                </Table.Cell>
                <Table.Cell>{$t(`applications.admin.submission_status.${submission.status}`)}</Table.Cell>
                <Table.Cell>
                  {#if submission.addressCheckStatus}
                    {$t(`applications.admin.address_check.${submission.addressCheckStatus}`)}
                  {/if}
                </Table.Cell>
              </Table.Row>
            {/each}
          </Table.Body>
        </Table.Root>
      {/if}
    {/snippet}
  </Page.Body>
</Page.Root>
