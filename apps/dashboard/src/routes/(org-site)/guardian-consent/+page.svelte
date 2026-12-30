<script lang="ts">
  import { onMount } from 'svelte';

  import { Button } from '@cio/ui/base/button';
  import { Input } from '@cio/ui/base/input';
  import * as Field from '@cio/ui/base/field';
  import LandingThemeScope from '@cio/ui/custom/org-landing-page/landing-theme-scope.svelte';
  import { t } from '$lib/utils/functions/translations';

  import { applicationApi } from '$features/application/api/application.svelte';

  let { data } = $props();

  let loading = $state(true);
  let saving = $state(false);
  let confirmedName = $state('');
  let error = $state('');
  let done = $state(false);
  let applicantName = $state('');
  let guardianName = $state('');
  let statementText = $state('');

  async function loadConsent() {
    if (!data.token) {
      error = $t('applications.public.guardian_confirm_invalid');
      loading = false;
      return;
    }

    const result = await applicationApi.readGuardianConsent(data.siteName, data.token);
    loading = false;
    if (!result) {
      error = applicationApi.error || $t('applications.public.guardian_confirm_invalid');
      return;
    }

    applicantName = result.data.applicantName;
    guardianName = result.data.guardianName;
    statementText = result.data.statementText;
    confirmedName = result.data.guardianName;
  }

  async function confirm() {
    if (!confirmedName.trim()) {
      error = $t('applications.public.check_form');
      return;
    }

    saving = true;
    error = '';
    const result = await applicationApi.confirmGuardianConsent(data.siteName, data.token, confirmedName.trim());
    saving = false;
    if (!result) {
      error = applicationApi.error || $t('applications.public.guardian_confirm_invalid');
      return;
    }

    done = true;
  }

  onMount(() => {
    void loadConsent();
  });
</script>

<svelte:head>
  <title>{$t('applications.public.guardian_confirm_heading')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link
    href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@1,9..144,500;1,9..144,600&family=Source+Sans+3:wght@300;400;700;800;900&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<LandingThemeScope theme="sankofa" class="ui:font-sans">
  <div style="font-family: 'Source Sans 3', ui-sans-serif, system-ui, sans-serif; font-weight: 400;">
    <main class="mx-auto w-full max-w-2xl px-5 py-8 md:py-12">
      <h1 class="text-3xl font-extrabold tracking-tight">{$t('applications.public.guardian_confirm_heading')}</h1>
      {#if loading}
        <p class="mt-4 text-base">{$t('applications.public.progress')}</p>
      {:else if done}
        <p class="mt-4 text-base" role="status">{$t('applications.public.guardian_confirm_done')}</p>
      {:else if error && !statementText}
        <p class="mt-4 text-sm text-red-700" role="alert">{error}</p>
      {:else}
        <p class="mt-3 text-base text-[var(--landing-fg-muted)]">{$t('applications.public.guardian_confirm_intro')}</p>
        <p class="mt-4 text-base">
          {$t('applications.public.guardian_applicant')}: {applicantName}
        </p>
        <p class="mt-2 text-base">{guardianName}</p>
        <p class="mt-4 text-base">{statementText}</p>
        <Field.Field class="mt-6">
          <Field.Label for="guardian-confirm-name">{$t('applications.public.guardian_confirm_name')}</Field.Label>
          <Input id="guardian-confirm-name" bind:value={confirmedName} />
        </Field.Field>
        {#if error}<p class="mt-4 text-sm text-red-700" role="alert">{error}</p>{/if}
        <div class="mt-6">
          <Button type="button" size="sm" disabled={saving} onclick={() => void confirm()}>
            {$t('applications.public.guardian_confirm_submit')}
          </Button>
        </div>
      {/if}
    </main>
  </div>
</LandingThemeScope>
