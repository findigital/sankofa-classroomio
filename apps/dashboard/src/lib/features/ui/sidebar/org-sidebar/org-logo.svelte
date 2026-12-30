<script lang="ts">
  import * as Sidebar from '@cio/ui/base/sidebar';
  import { Skeleton } from '@cio/ui/base/skeleton';
  import { currentOrg } from '$lib/utils/store/org';
  import { basePath } from '$lib/utils/store/app';
  import OrgBrandMark from '$features/ui/org-brand-mark.svelte';
</script>

<Sidebar.Menu>
  <Sidebar.MenuItem>
    <Sidebar.MenuButton
      size="sm"
      class="ui:data-[state=open]:bg-sidebar-accent ui:data-[state=open]:text-sidebar-accent-foreground"
    >
      {#snippet child({ props })}
        <a href={$basePath} {...props}>
          {#if $currentOrg.name}
            <OrgBrandMark siteName={$currentOrg.siteName} avatarUrl={$currentOrg.avatarUrl} name={$currentOrg.name} />
            <span class="truncate text-sm">{$currentOrg.name}</span>
          {:else}
            <Skeleton class="h-4 w-24" />
          {/if}
        </a>
      {/snippet}
    </Sidebar.MenuButton>
  </Sidebar.MenuItem>
</Sidebar.Menu>
