<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';

  import { Button } from '@cio/ui/base/button';
  import * as Page from '@cio/ui/base/page';
  import { Skeleton } from '@cio/ui/base/skeleton';
  import {
    DEFAULT_GUARDIAN_CONSENT_STATEMENT,
    FELLOW_APPLICATION_CLOSES_AT,
    FELLOW_APPLICATION_OPENS_AT
  } from '@cio/utils/constants/application';
  import { t } from '$lib/utils/functions/translations';
  import { currentOrg } from '$lib/utils/store/org';

  import { applicationApi } from '../api/application.svelte';

  let listedOrgId = '';

  const orgPath = $derived(`/org/${page.params.slug}`);

  $effect(() => {
    const organizationId = $currentOrg.id;
    if (!organizationId || organizationId === listedOrgId) return;

    listedOrgId = organizationId;
    applicationApi.forms = null;
    void applicationApi.list();
  });

  async function createForm(audience: 'fellow' | 'mentor') {
    const created = await applicationApi.create({
      audience,
      title:
        audience === 'fellow'
          ? $t('applications.admin.default_fellow_title')
          : $t('applications.admin.default_mentor_title'),
      description: '',
      opensAt: FELLOW_APPLICATION_OPENS_AT,
      closesAt: FELLOW_APPLICATION_CLOSES_AT,
      timezone: 'America/New_York',
      consentStatement: DEFAULT_GUARDIAN_CONSENT_STATEMENT
    });
    const formId = created?.data.id;
    if (!formId) return;

    await goto(`${orgPath}/applications/${formId}`);
  }
</script>

<Page.Root>
  <Page.Header>
    <Page.HeaderContent>
      <Page.Title>{$t('applications.admin.heading')}</Page.Title>
      <Page.Subtitle>{$t('applications.admin.description')}</Page.Subtitle>
    </Page.HeaderContent>
    <Page.Action>
      <Button type="button" variant="secondary" size="sm" onclick={() => void createForm('mentor')}>
        {$t('applications.admin.new_mentor')}
      </Button>
      <Button type="button" size="sm" onclick={() => void createForm('fellow')}>
        {$t('applications.admin.new_fellow')}
      </Button>
    </Page.Action>
  </Page.Header>
  <Page.Body>
    {#snippet child()}
      {#if !applicationApi.forms}
        <div class="grid gap-3">
          {#each [0, 1] as index (index)}
            <Skeleton class="h-24 w-full" />
          {/each}
        </div>
      {:else if applicationApi.forms.length === 0}
        <p>{$t('applications.admin.empty')}</p>
      {:else}
        <ul class="grid gap-3">
          {#each applicationApi.forms as form (form.id)}
            <li class="rounded-lg border p-4">
              <a class="text-lg font-semibold" href="{orgPath}/applications/{form.id}">{form.title}</a>
              <p class="ui:text-muted-foreground mt-1 text-sm">
                {$t(`applications.admin.audience.${form.audience}`)}, {$t(`applications.admin.status.${form.status}`)}
              </p>
              <a class="mt-3 inline-block text-sm underline" href="{orgPath}/applications/{form.id}/submissions">
                {$t('applications.admin.view_submissions')}
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    {/snippet}
  </Page.Body>
</Page.Root>
