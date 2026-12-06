<script lang="ts">
  import MenuIcon from '@lucide/svelte/icons/menu';
  import type { LandingNavAuthAction, NavItem, OrgLandingPageProps } from '../types';
  import { safeHref } from '../safe-href';
  import EditableLandingSection from '../editable-section.svelte';
  import LearnerMenu from '../learner-menu.svelte';
  import LandingButton from '../landing-button.svelte';
  import { isLoginHref } from './auth-href';
  import * as Sheet from '../../../base/sheet';
  import { buttonVariants } from '../../../base/button/button.svelte';
  import type { Attachment } from 'svelte/attachments';

  interface Props {
    orgName: string;
    logoUrl?: string;
    navItems: NavItem[];
    authAction?: LandingNavAuthAction;
    learnerAccount?: OrgLandingPageProps['learnerAccount'];
    labels?: OrgLandingPageProps['labels'];
  }

  let { orgName, logoUrl, navItems, authAction, learnerAccount, labels }: Props = $props();

  let menuOpen = $state(false);
  let portalTarget = $state<HTMLElement | undefined>(undefined);

  // bits-ui portals the sheet to document.body, outside the theme scope that sets --landing-*.
  const bindThemeScope: Attachment = (node) => {
    let current: HTMLElement | null = node;
    while (current && !current.style.getPropertyValue('--landing-bg')) {
      current = current.parentElement;
    }
    portalTarget = current ?? undefined;
  };

  const focus =
    'ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)]';

  const menuButtonClass = $derived(
    `${buttonVariants({ variant: 'secondary', size: 'icon' })} ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:text-[var(--landing-fg)] ui:md:hidden ${focus}`
  );
  const menuLabel = $derived(labels?.menuLabel || 'Menu');
  const loginLabel = $derived(
    authAction && isLoginHref(authAction.href) ? labels?.fellowLogInLabel || 'Fellow log in' : authAction?.label
  );

  function closeMenu() {
    menuOpen = false;
  }
</script>

<EditableLandingSection sectionKey="navigation" capPlacement="inside">
  <header
    {@attach bindThemeScope}
    class="ui:sticky ui:top-0 ui:z-50 ui:border-b ui:border-[var(--landing-border-soft)] ui:backdrop-blur-md"
    style="background: color-mix(in srgb, var(--landing-bg) 88%, transparent);"
  >
    <div
      class="ui:mx-auto ui:flex ui:max-w-[1180px] ui:items-center ui:justify-between ui:gap-3 ui:px-5 ui:py-3 ui:md:gap-6 ui:md:px-8"
    >
      <a
        href="/"
        class="ui:flex ui:min-w-0 ui:items-center ui:gap-2.5 ui:text-[var(--landing-fg)] ui:no-underline {focus}"
      >
        {#if logoUrl}
          <img src={logoUrl} alt="" class="ui:h-8 ui:w-8 ui:shrink-0 ui:rounded-full ui:object-cover" />
        {/if}
        <span class="ui:truncate ui:text-[15px] ui:font-semibold ui:tracking-tight">{orgName}</span>
      </a>

      {#if navItems.length > 0}
        <nav class="ui:hidden ui:min-w-0 ui:items-center ui:gap-6 ui:md:flex ui:lg:gap-7" aria-label={orgName}>
          {#each navItems as item (item.href + item.label)}
            <a
              href={safeHref(item.href)}
              class="ui:shrink-0 ui:text-sm ui:font-medium ui:text-[var(--landing-fg)] ui:no-underline ui:hover:text-[var(--landing-accent)] {focus}"
            >
              {item.label}
            </a>
          {/each}
        </nav>
      {/if}

      <div class="ui:flex ui:shrink-0 ui:items-center ui:gap-2">
        {#if authAction && loginLabel}
          <div class="ui:hidden ui:md:block">
            <LandingButton
              href={authAction.href}
              size="sm"
              loading={authAction.loading}
              disabled={authAction.disabled}
              class="ui:h-9 ui:rounded-full ui:px-3.5 ui:whitespace-nowrap ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2 ui:focus-visible:ring-offset-[var(--landing-bg)] ui:md:px-4"
            >
              {loginLabel}
            </LandingButton>
          </div>
        {/if}
        {#if learnerAccount}
          <LearnerMenu account={learnerAccount} {authAction} theme="sankofa" />
        {/if}

        <Sheet.Root bind:open={menuOpen}>
          <Sheet.Trigger class={menuButtonClass} aria-label={menuLabel}>
            <MenuIcon />
          </Sheet.Trigger>
          <Sheet.Content
            side="right"
            portalProps={portalTarget ? { to: portalTarget } : undefined}
            class="ui:w-full ui:max-w-none ui:gap-0 ui:border-[var(--landing-border)] ui:bg-[var(--landing-bg)] ui:p-0 ui:text-[var(--landing-fg)] ui:sm:max-w-sm"
          >
            <Sheet.Header class="ui:border-b ui:border-[var(--landing-border-soft)] ui:px-5 ui:py-4 ui:text-left">
              <Sheet.Title class="ui:text-base ui:font-semibold ui:text-[var(--landing-fg)]">{orgName}</Sheet.Title>
              <Sheet.Description class="ui:sr-only">{menuLabel}</Sheet.Description>
            </Sheet.Header>
            <nav class="ui:flex ui:flex-1 ui:flex-col ui:px-3 ui:py-3" aria-label={orgName}>
              {#each navItems as item (item.href + item.label)}
                <a
                  href={safeHref(item.href)}
                  class="ui:rounded-xl ui:px-3 ui:py-3 ui:text-lg ui:font-medium ui:text-[var(--landing-fg)] ui:no-underline ui:hover:bg-[var(--landing-bg-section)] {focus}"
                  onclick={closeMenu}
                >
                  {item.label}
                </a>
              {/each}
            </nav>
            {#if authAction && loginLabel}
              <div class="ui:border-t ui:border-[var(--landing-border-soft)] ui:p-5">
                <LandingButton
                  href={authAction.href}
                  loading={authAction.loading}
                  disabled={authAction.disabled}
                  class="ui:h-11 ui:w-full ui:rounded-full ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2"
                  onclick={closeMenu}
                >
                  {loginLabel}
                </LandingButton>
              </div>
            {/if}
          </Sheet.Content>
        </Sheet.Root>
      </div>
    </div>
  </header>
</EditableLandingSection>
