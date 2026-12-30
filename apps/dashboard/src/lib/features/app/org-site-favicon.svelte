<script lang="ts">
  import type { AccountOrg } from '$features/app/types';
  import { page } from '$app/state';
  import { getOrgFaviconHref } from '$lib/utils/functions/org-branding';
  import { EAST_RIVER_FAVICON, isEastRiverSite } from '@cio/utils/constants/east-river-program';

  interface Props {
    org: Pick<AccountOrg, 'favicon' | 'avatarUrl' | 'siteName'> | null | undefined;
  }

  let { org }: Props = $props();

  const eastRiver = $derived(isEastRiverSite(org?.siteName));
  const faviconHref = $derived(
    eastRiver ? new URL(EAST_RIVER_FAVICON.ico, page.url.origin).href : getOrgFaviconHref(org, page.url.origin)
  );
  const appleTouchHref = $derived(
    eastRiver ? new URL(EAST_RIVER_FAVICON.appleTouch, page.url.origin).href : faviconHref
  );
</script>

<svelte:head>
  {#if faviconHref}
    <link rel="icon" href={faviconHref} />
    <link rel="shortcut icon" href={faviconHref} />
    <link rel="apple-touch-icon" href={appleTouchHref} />
  {/if}
</svelte:head>
