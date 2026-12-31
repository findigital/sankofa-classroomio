<script lang="ts">
  import { onMount } from 'svelte';

  import { appInitApi } from '$features/app/init.svelte';
  import { Button } from '@cio/ui/base/button';
  import FrownIcon from '@lucide/svelte/icons/frown';
  import { Empty } from '@cio/ui/custom/empty';
  import { SimpleLogoNav } from '@cio/ui/custom/simple-logo-nav';
  import {
    applyMembersOnlyCatalogLinks,
    buildOrgLandingPageProps,
    isAuthEntryHref,
    normalizeLandingPageSettings,
    omitDuplicateSignedOutLoginLinks,
    withCatalogLockedLabels
  } from '$features/org/utils/landing-page';
  import { user, profile } from '$lib/utils/store/user';
  import { t } from '$lib/utils/functions/translations';
  import { resolveOrgLandingAuthAction } from '$features/org/utils/org-landing-auth-action';
  import { resolveOrgLandingLearnerAccount } from '$features/org/utils/org-landing-learner-account';
  import {
    EAST_RIVER_PROGRAM,
    eastRiverHeroSubheading,
    isEastRiverSite
  } from '@cio/utils/constants/east-river-program';
  import { appBrandName, defaultDocumentTitle, supportEmail } from '$lib/utils/functions/brand';
  import type { Component } from 'svelte';

  let { data } = $props();

  let BlockLoader = $state<Component | null>(null);

  const hasSetupError = $derived(!appInitApi.loading && !!appInitApi.error);

  const pageTitle = $derived(
    data.isOrgSite && data.org
      ? isEastRiverSite(data.org.siteName)
        ? EAST_RIVER_PROGRAM.name
        : data.org.name
      : defaultDocumentTitle()
  );
  const pageDescription = $derived(
    data.isOrgSite && isEastRiverSite(data.org?.siteName) ? eastRiverHeroSubheading() : ''
  );
  const helpAddress = $derived(supportEmail());

  const authAction = $derived(
    resolveOrgLandingAuthAction({
      org: data.org,
      locals: data.locals,
      user: $user,
      appInitApi,
      selfSignupDisabled: data.selfSignupDisabled
    })
  );

  const learnerAccount = $derived(
    resolveOrgLandingLearnerAccount({
      org: data.org,
      locals: data.locals,
      user: $user,
      profile: $profile,
      appInitApi,
      selfSignupDisabled: data.selfSignupDisabled
    })
  );

  const ThemeComponent = $derived(data.ThemeComponent);

  const landingPageProps = $derived.by(() => {
    if (!data.isOrgSite || !data.org) return null;

    const signedIn = Boolean(learnerAccount) || Boolean(authAction && !isAuthEntryHref(authAction.href));
    let landing = normalizeLandingPageSettings(data.org.landingpage);

    if (!signedIn && data.catalogLocked) {
      landing = applyMembersOnlyCatalogLinks(landing);
    }

    if (!signedIn && authAction && isAuthEntryHref(authAction.href)) {
      landing = omitDuplicateSignedOutLoginLinks(landing);
    }

    const props = buildOrgLandingPageProps(data.org, landing, data.courses, data.hasMoreCourses, authAction, {
      learnerAccount
    });

    return {
      ...withCatalogLockedLabels(props, data.catalogLocked),
      showCourses: false
    };
  });

  onMount(() => {
    if (!data.isOrgSite || !data.org) {
      void import('@cio/ui/custom/block').then((block) => {
        BlockLoader = block.Loader;
      });

      if (!appInitApi.loading) {
        appInitApi.setupApp(data.locals, {
          isOrgSite: data.isOrgSite,
          orgSiteName: data.orgSiteName
        });
      }
    }
  });
</script>

<svelte:head>
  <title>{pageTitle}</title>
  {#if pageDescription}
    <meta name="description" content={pageDescription} />
  {/if}
</svelte:head>

{#if data.isOrgSite && data.org}
  {#if ThemeComponent && landingPageProps}
    <ThemeComponent {...landingPageProps} />
  {/if}
{:else if hasSetupError}
  <Empty
    title="Something Went Wrong"
    description="We encountered an unexpected error. Please reload the page or contact us for support."
    icon={FrownIcon}
    variant="page"
    layout="full-page"
    showLogo={true}
    logoName={appBrandName()}
    logoHref="/"
  >
    <p class="my-2 text-red-500">{appInitApi.error}</p>
    <div class="flex gap-2">
      <Button variant="secondary" onclick={() => window.location.reload()}>Reload Page</Button>
      {#if helpAddress}
        <Button variant="default" href={`mailto:${helpAddress}`}>Contact Us</Button>
      {/if}
    </div>
  </Empty>
{:else}
  <div class="m-2 flex h-screen w-screen flex-col items-center justify-center font-sans sm:m-0">
    <SimpleLogoNav name={appBrandName()} href="/" />
    {#if BlockLoader}
      <BlockLoader
        blockText={false}
        title={$t('common.loading_states.opening_academy.title')}
        caption={$t('common.loading_states.opening_academy.caption')}
      />
    {/if}
  </div>
{/if}
