<script lang="ts">
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import * as Avatar from '@cio/ui/base/avatar';
  import { t } from '$lib/utils/functions/translations';
  import { currentOrg } from '$lib/utils/store/org';
  import { appBrandName } from '$lib/utils/functions/brand';
  import { GoogleIconColored } from '$features/ui/icons';
  import { authClient } from '$lib/utils/services/auth/client';
  import { snackbar } from '$features/ui/snackbar/store';
  import * as Card from '@cio/ui/base/card';
  import { Button } from '@cio/ui/base/button';
  import { Separator } from '@cio/ui/base/separator';
  import { preventDefault } from '$lib/utils/functions/svelte';
  import { ROUTE } from '$lib/utils/constants/routes';
  import BrandWash from '@cio/ui/custom/animation/brand-wash/brand-wash.svelte';
  import MachineTrainingLine from '@cio/ui/custom/animation/machines/training-line.svelte';
  import { EastRiverWordmark } from '@cio/ui/custom/east-river-wordmark';
  import { EAST_RIVER_LOGO_ALT, isEastRiverSite } from '@cio/utils/constants/east-river-program';

  interface Props {
    isLogin?: boolean;
    showOnlyContent?: boolean;
    isLoading?: boolean;
    showLogo?: boolean;
    logoUrl?: string | null;
    logoName?: string;
    logoAlt?: string;
    plainLogo?: boolean;
    hideGoogleAuth?: boolean;
    redirectPathname?: string;
    newUserCallbackPathname?: string;
    handleSubmit?: () => void;
    children?: Snippet;
    footer?: Snippet;
    getPasswordAuthAlternative?: Snippet;
  }

  let {
    isLogin = true,
    showOnlyContent = false,
    isLoading = false,
    showLogo = false,
    logoUrl,
    logoName,
    logoAlt,
    plainLogo = false,
    hideGoogleAuth = false,
    redirectPathname = '',
    newUserCallbackPathname,
    handleSubmit = () => {},
    children,
    footer,
    getPasswordAuthAlternative
  }: Props = $props();

  async function signInWithGoogle() {
    if (isLoading) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    console.log({ params });
    // const redirectTo = `https://app.classroomio.com?forwardTo=${
    //   window.location.origin + params.get('redirect')
    // }`;
    const pathname = redirectPathname || params.get('redirect') || '';
    const redirectTo = `${window.location.origin + pathname}`;
    const errorCallbackURL = `${window.location.origin + ROUTE.AUTH_FAILED}`;
    const newUserCallbackURL = newUserCallbackPathname
      ? `${window.location.origin}${newUserCallbackPathname}`
      : undefined;

    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: redirectTo,
        errorCallbackURL,
        ...(newUserCallbackURL ? { newUserCallbackURL } : {})
      });

      if (result?.error) {
        snackbar.error('snackbar.social_auth_not_enabled');
      }
    } catch (error) {
      console.log('catch error', error);
    }
  }

  const authBackgroundUrl = $derived($currentOrg.customization.auth?.backgroundImage?.trim() ?? '');
  const eastRiver = $derived(isEastRiverSite(page.data.org?.siteName) || isEastRiverSite($currentOrg.siteName));
  const brandName = $derived(logoName ?? $currentOrg.name);
  const brandLabel = $derived(eastRiver ? EAST_RIVER_LOGO_ALT : brandName || appBrandName());
  const brandAvatarUrl = $derived(logoName !== undefined ? logoUrl : $currentOrg.avatarUrl);
  const showBlockFooter = $derived(page.data.isOrgSite === false);
  const hideSignupFooter = $derived(isLogin && !!page.data.selfSignupDisabled);
</script>

<div
  class="auth-ui-background ui:bg-background relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 pt-4 {footer
    ? 'pb-16'
    : 'pb-4'}"
>
  {#if showBlockFooter}
    <div class="absolute inset-0 z-0 hidden translate-x-[16%] md:block" style:--machine-face="var(--background)">
      <MachineTrainingLine />
    </div>
  {/if}
  {#if authBackgroundUrl}
    <div class="absolute inset-0 z-0">
      <img src={authBackgroundUrl} alt="" class="h-full w-full object-cover" decoding="async" />
      <div class="absolute inset-0 bg-black/45" aria-hidden="true"></div>
    </div>
  {:else}
    <BrandWash />
  {/if}
  <div
    class="relative z-10 w-full max-w-[400px] drop-shadow-[0_10px_20px_color-mix(in_srgb,var(--primary)_12%,transparent)]"
  >
    <Card.Root class="ui:notch-cutout w-full shadow-none">
      {#if !showOnlyContent || showLogo}
        <Card.Header class="flex flex-col items-center gap-4">
          <a
            href={resolve(ROUTE.HOME, {})}
            class="inline-flex"
            aria-label={eastRiver ? EAST_RIVER_LOGO_ALT : logoAlt || brandLabel}
          >
            {#if eastRiver}
              <EastRiverWordmark class="ui:h-10 ui:max-w-[18rem]" />
            {:else if plainLogo && brandAvatarUrl}
              <img
                src={brandAvatarUrl}
                alt={logoAlt || brandLabel}
                width="246"
                height="96"
                class="h-12 w-auto object-contain"
              />
            {:else}
              <Avatar.Root>
                <Avatar.Image src={brandAvatarUrl ? brandAvatarUrl : '/logo-192.png'} alt={logoAlt || brandLabel} />
                <Avatar.Fallback>{brandLabel}</Avatar.Fallback>
              </Avatar.Root>
            {/if}
          </a>

          {#if logoName && !eastRiver}
            <p class="text-center text-sm font-medium">{logoName}</p>
            <p class="ui:text-muted-foreground text-center text-xs">{$t('login.fellowship')}</p>
          {/if}
          {#if !showOnlyContent}
            <a href="/">
              <Card.Title class="text-2xl font-normal!">
                {isLogin ? $t('login.welcome') : $t('login.create_account')}
              </Card.Title>
            </a>
            {#if isLogin}
              <Card.Description class="text-center">{$t('login.sign_in_to_continue')}</Card.Description>
            {/if}
          {/if}
        </Card.Header>
      {/if}

      <Card.Content>
        <form onsubmit={preventDefault(handleSubmit)}>
          {@render children?.()}
        </form>

        {#if !showOnlyContent && !hideGoogleAuth}
          <div class="mt-6 flex flex-col gap-6">
            <div class="relative flex items-center justify-center">
              <Separator />
              <span class="ui:bg-card ui:text-muted-foreground absolute px-2 text-sm">{$t('login.continue_with')}</span>
            </div>

            {#if getPasswordAuthAlternative}
              {@render getPasswordAuthAlternative()}
            {:else}
              <Button variant="outline" onclick={signInWithGoogle} disabled={isLoading} class="w-full">
                <GoogleIconColored />
                <span>
                  {isLogin ? $t('login.login_with_google') : $t('login.signup_with_google')}
                </span>
              </Button>
            {/if}
          </div>
        {/if}
      </Card.Content>
      {#if !showOnlyContent && !hideSignupFooter}
        <Card.Footer class="flex-col gap-2 border-t pt-6">
          <p class="ui:text-muted-foreground text-center text-sm">
            {#if isLogin}
              {$t('login.not_registered_yet')}
              <a
                class="ui:text-primary inline-flex min-h-6 items-center hover:underline"
                href="/signup{page.url.search}">{$t('login.signup')}</a
              >
            {:else}
              {$t('login.already_have_account')}
              <a class="ui:text-primary inline-flex min-h-6 items-center hover:underline" href="/login{page.url.search}"
                >{$t('login.login')}</a
              >
            {/if}
          </p>
        </Card.Footer>
      {/if}
    </Card.Root>
  </div>
  {#if footer}
    <div class="absolute inset-x-0 bottom-4 z-20 flex justify-center">
      {@render footer()}
    </div>
  {/if}
</div>
