<script lang="ts">
  import { EAST_RIVER_LOGO_ALT, EAST_RIVER_WORDMARK } from '@cio/utils/constants/east-river-program';
  import { cn } from '../../tools';

  interface Props {
    tone?: 'default' | 'onDark';
    class?: string;
  }

  let { tone = 'default', class: className = '' }: Props = $props();

  const src = $derived(tone === 'onDark' ? EAST_RIVER_WORDMARK.srcOnDark : EAST_RIVER_WORDMARK.src);
  const srcWebp = $derived(tone === 'onDark' ? EAST_RIVER_WORDMARK.srcOnDarkWebp : EAST_RIVER_WORDMARK.srcWebp);
</script>

<picture>
  <source srcset={srcWebp} type="image/webp" />
  <img
    {src}
    alt={EAST_RIVER_LOGO_ALT}
    width={EAST_RIVER_WORDMARK.width}
    height={EAST_RIVER_WORDMARK.height}
    class={cn('ui:h-10 ui:w-auto ui:max-w-[min(100%,22rem)] ui:object-contain', className)}
  />
</picture>
