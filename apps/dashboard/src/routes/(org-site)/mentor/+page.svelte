<script lang="ts">
  import ApplicationPublic from '$features/application/pages/application-public.svelte';

  let { data } = $props();
</script>

<ApplicationPublic audience="mentor" siteName={data.siteName} orgName={data.orgName} application={data.application} />
