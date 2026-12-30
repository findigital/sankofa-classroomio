<script lang="ts">
  import * as Sidebar from '@cio/ui/base/sidebar';
  import { Badge } from '@cio/ui/base/badge';
  import { PLAN, PLAN_NAMES } from '@cio/utils/plans';
  import { appBrandName } from '$lib/utils/functions/brand';
  import { currentOrg, currentOrgPath, currentOrgPlan } from '$lib/utils/store/org';
  import { showOrgPlanBadge } from '$lib/utils/constants/promos';
  import OrgBrandMark from '$features/ui/org-brand-mark.svelte';

  const plan = $derived($currentOrgPlan?.planName || PLAN.BASIC);
  const brandName = $derived($currentOrg.name || appBrandName());
  const homeHref = $derived($currentOrgPath === '#' ? '/' : $currentOrgPath);
</script>

<Sidebar.Menu>
  <Sidebar.MenuItem>
    <Sidebar.MenuButton
      size="sm"
      class="ui:data-[state=open]:bg-sidebar-accent ui:data-[state=open]:text-sidebar-accent-foreground"
    >
      {#snippet child({ props })}
        <a href={homeHref} {...props}>
          <OrgBrandMark siteName={$currentOrg.siteName} avatarUrl={$currentOrg.avatarUrl} name={brandName} />

          <span class="truncate font-normal">{brandName}</span>
          {#if showOrgPlanBadge(plan)}
            <Badge variant="outline" class="capitalize">
              {PLAN_NAMES[plan] || plan}
            </Badge>
          {/if}
        </a>
      {/snippet}
    </Sidebar.MenuButton>
  </Sidebar.MenuItem>
</Sidebar.Menu>
