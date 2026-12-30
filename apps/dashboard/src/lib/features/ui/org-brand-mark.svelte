<script lang="ts">
  import * as Avatar from '@cio/ui/base/avatar';
  import { EastRiverMark } from '@cio/ui/custom/east-river-mark';
  import { EAST_RIVER_LOGO_ALT, isEastRiverSite } from '@cio/utils/constants/east-river-program';
  import { shortenName } from '$lib/utils/functions/string';

  interface Props {
    siteName?: string | null;
    avatarUrl?: string | null;
    name?: string | null;
    class?: string;
  }

  let { siteName, avatarUrl, name, class: className = 'size-6' }: Props = $props();

  const eastRiver = $derived(isEastRiverSite(siteName));
  const label = $derived(eastRiver ? EAST_RIVER_LOGO_ALT : name || '');
</script>

{#if eastRiver}
  <EastRiverMark class="ui:h-6 {className}" />
{:else}
  <Avatar.Root class="flex {className} items-center justify-center rounded-md">
    <Avatar.Image src={avatarUrl} alt={label} />
    <Avatar.Fallback class="rounded-md text-xs">{shortenName(name || '')}</Avatar.Fallback>
  </Avatar.Root>
{/if}
