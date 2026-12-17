<script lang="ts">
  import { cn } from '../../tools';

  interface Props {
    name: string;
    logoUrl?: string;
    class?: string;
  }

  let { name, logoUrl, class: className = '' }: Props = $props();
</script>

<span class="ui:inline-flex ui:min-w-0 ui:items-center">
  {#if logoUrl}
    <img src={logoUrl} alt={name} class={cn('ui:h-8 ui:w-auto ui:max-w-48 ui:object-contain', className)} />
  {:else}
    <span class={cn('ui:truncate ui:text-[15px] ui:font-semibold ui:tracking-tight', className)}>{name}</span>
  {/if}
</span>
