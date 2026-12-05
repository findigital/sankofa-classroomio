<script lang="ts">
  import { PageRestricted } from '$features/ui';
  import { currentOrg } from '$lib/utils/store/org';
  import { onMount } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { analytics } from '@cio/analytics/client';
  import { getRequestBaseUrl } from '$lib/utils/services/api';
  import type { Snippet } from 'svelte';
  import type { PublicOrg } from '$features/app/types';
  import SourceOffer from '$features/ui/source-offer.svelte';

  interface Props {
    children?: Snippet;
    data: {
      isOrgSite: boolean;
      org: PublicOrg | null;
    };
  }

  let { children, data }: Props = $props();

  function courseIdOnPage(): string | undefined {
    const pageData = page.data as {
      course?: { id?: string };
      tree?: { course?: { id?: string } };
    };

    return pageData.course?.id || pageData.tree?.course?.id;
  }

  function trackPageView(pathname: string) {
    const courseId = courseIdOnPage();
    if (courseId) {
      analytics.pageView({ kind: 'course', courseId, path: pathname });

      return;
    }

    if (/\/course\//.test(pathname)) return;

    analytics.pageView({ kind: 'landing', path: pathname });
  }

  onMount(() => {
    const apiBaseUrl = getRequestBaseUrl();
    if (!apiBaseUrl) return;

    analytics.init({
      endpoint: `${apiBaseUrl.replace(/\/$/, '')}/dash/track`,
      orgId: data.org?.id ?? undefined
    });
    trackPageView(window.location.pathname);
  });

  afterNavigate(({ to }) => {
    if (!to) return;

    trackPageView(to.url.pathname);
  });
</script>

{#if data.org?.isRestricted || $currentOrg.isRestricted}
  <PageRestricted />
{:else}
  {@render children?.()}
{/if}
<SourceOffer class="py-2 text-[11px] opacity-70" />
