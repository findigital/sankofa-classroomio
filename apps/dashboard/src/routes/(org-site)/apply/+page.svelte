<script lang="ts">
  import ApplicationPublic from '$features/application/pages/application-public.svelte';

  let { data } = $props();
</script>

<ApplicationPublic
  audience="fellow"
  siteName={data.siteName}
  orgName={data.orgName}
  accent={data.accent}
  application={data.application}
/>
