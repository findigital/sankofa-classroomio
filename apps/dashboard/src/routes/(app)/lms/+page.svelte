<script lang="ts">
  import { appBrandName } from '$lib/utils/functions/brand';
  import { DashboardPage } from '$features/lms/pages';
  import * as Page from '@cio/ui/base/page';
</script>

<svelte:head>
  <title>Student Dashboard - {appBrandName()}</title>
</svelte:head>

<Page.Root class="mx-auto w-full max-w-4xl">
  <Page.Body>
    {#snippet child()}
      <DashboardPage />
    {/snippet}
  </Page.Body>
</Page.Root>
