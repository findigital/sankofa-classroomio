<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { OrgLandingPageTheme } from './types';
  import { themeStyle } from './theme-style';
  import { cn } from '../../tools';

  let {
    theme,
    accent,
    class: className = '',
    children
  }: {
    theme: OrgLandingPageTheme;
    accent?: string;
    class?: string;
    children: Snippet;
  } = $props();

  const style = $derived.by(() => {
    const base = themeStyle(theme);
    if (theme === 'sankofa') {
      return `${base}; --primary: #0D2A68; --primary-foreground: #FFFFFF; --ring: #0D2A68; --landing-accent: #1766D9; --landing-button-tertiary-fg: #1766D9; --landing-panel-bg-accent: #A5EBF3`;
    }

    if (!accent || !/^#[0-9a-fA-F]{3,6}$/.test(accent)) return base;

    return `${base}; --landing-accent: ${accent}; --landing-button-tertiary-fg: ${accent}; --landing-panel-bg-accent: ${accent}`;
  });
</script>

<div class={cn('ui:min-h-screen ui:bg-[var(--landing-bg)] ui:text-[var(--landing-fg)]', className)} {style}>
  {@render children()}
</div>
