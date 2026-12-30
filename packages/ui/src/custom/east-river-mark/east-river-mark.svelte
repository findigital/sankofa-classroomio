<script lang="ts">
  import { EAST_RIVER_LOGO_ALT, EAST_RIVER_MARK } from '@cio/utils/constants/east-river-program';
  import { cn } from '../../tools';

  interface Props {
    tone?: 'default' | 'onDark';
    class?: string;
  }

  let { tone = 'default', class: className = '' }: Props = $props();

  const src = $derived(tone === 'onDark' ? EAST_RIVER_MARK.srcOnDark : EAST_RIVER_MARK.src);
  const srcWebp = $derived(tone === 'onDark' ? EAST_RIVER_MARK.srcOnDarkWebp : EAST_RIVER_MARK.srcWebp);
</script>

<picture>
  <source srcset={srcWebp} type="image/webp" />
  <img
    {src}
    alt={EAST_RIVER_LOGO_ALT}
    width={EAST_RIVER_MARK.width}
    height={EAST_RIVER_MARK.height}
    class={cn('ui:h-9 ui:w-auto ui:object-contain', className)}
  />
</picture>
