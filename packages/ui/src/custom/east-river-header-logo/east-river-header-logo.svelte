<script lang="ts">
  import { EastRiverMark } from '../east-river-mark';
  import { EastRiverWordmark } from '../east-river-wordmark';

  interface Props {
    tone?: 'default' | 'onDark';
  }

  let { tone = 'default' }: Props = $props();
</script>

<span class="ui:inline-flex ui:md:hidden">
  <EastRiverMark {tone} />
</span>
<span class="ui:hidden ui:md:inline-flex">
  <EastRiverWordmark {tone} />
</span>
