<script lang="ts">
  import type { LandingNavAuthAction, NavItem, OrgLandingPageProps } from '../types';
  import { safeHref } from '../safe-href';
  import EditableLandingSection from '../editable-section.svelte';
  import LearnerMenu from '../learner-menu.svelte';
  import LandingButton from '../landing-button.svelte';

  interface Props {
    orgName: string;
    logoUrl?: string;
    navItems: NavItem[];
    authAction?: LandingNavAuthAction;
    learnerAccount?: OrgLandingPageProps['learnerAccount'];
  }

  let { orgName, logoUrl, navItems, authAction, learnerAccount }: Props = $props();

  const focus =
    'ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)]';
</script>

<EditableLandingSection sectionKey="navigation" capPlacement="inside">
  <header
    class="ui:sticky ui:top-0 ui:z-50 ui:border-b ui:border-[var(--landing-border-soft)] ui:backdrop-blur-md"
    style="background: color-mix(in srgb, var(--landing-bg) 88%, transparent);"
  >
    <div
      class="ui:mx-auto ui:flex ui:max-w-[1180px] ui:items-center ui:justify-between ui:gap-4 ui:px-5 ui:py-3 ui:md:px-8"
    >
      <a
        href="/"
        class="ui:flex ui:min-w-0 ui:items-center ui:gap-2.5 ui:no-underline ui:text-[var(--landing-fg)] {focus}"
      >
        {#if logoUrl}
          <img src={logoUrl} alt="" class="ui:h-8 ui:w-8 ui:shrink-0 ui:rounded-full ui:object-cover" />
        {/if}
        <span class="ui:truncate ui:text-[15px] ui:font-semibold ui:tracking-tight">{orgName}</span>
      </a>

      {#if navItems.length > 0}
        <nav class="ui:hidden ui:items-center ui:gap-7 ui:md:flex" aria-label={orgName}>
          {#each navItems as item (item.href + item.label)}
            <a
              href={safeHref(item.href)}
              class="ui:text-sm ui:font-medium ui:text-[var(--landing-fg)] ui:no-underline ui:hover:text-[var(--landing-accent)] {focus}"
            >
              {item.label}
            </a>
          {/each}
        </nav>
      {/if}

      {#if authAction || learnerAccount}
        <div class="ui:flex ui:shrink-0 ui:items-center ui:gap-2">
          {#if authAction}
            <LandingButton
              href={authAction.href}
              size="sm"
              loading={authAction.loading}
              disabled={authAction.disabled}
              class="ui:h-9 ui:rounded-full ui:px-4 ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2 ui:focus-visible:ring-offset-[var(--landing-bg)]"
            >
              {authAction.label}
            </LandingButton>
          {/if}
          {#if learnerAccount}
            <LearnerMenu account={learnerAccount} {authAction} theme="sankofa" />
          {/if}
        </div>
      {/if}
    </div>

    {#if navItems.length > 0}
      <nav
        class="ui:mx-auto ui:flex ui:max-w-[1180px] ui:gap-4 ui:overflow-x-auto ui:px-5 ui:pb-3 ui:md:hidden"
        aria-label={orgName}
      >
        {#each navItems as item (item.href + item.label)}
          <a
            href={safeHref(item.href)}
            class="ui:shrink-0 ui:text-sm ui:font-medium ui:text-[var(--landing-fg)] ui:no-underline {focus}"
          >
            {item.label}
          </a>
        {/each}
      </nav>
    {/if}
  </header>
</EditableLandingSection>
