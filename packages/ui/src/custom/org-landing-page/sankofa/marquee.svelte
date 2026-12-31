<script lang="ts">
  interface Props {
    items: readonly string[];
  }

  let { items }: Props = $props();

  const loop = $derived([...items, ...items]);
  const glyphColors = ['#FFB81F', '#A5EBF3', '#FD87BC'];
</script>

{#snippet glyph(index: number)}
  <svg
    class="ui:size-3 ui:shrink-0"
    viewBox="0 0 12 12"
    aria-hidden="true"
    style="color: {glyphColors[index % glyphColors.length]};"
  >
    <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" fill="currentColor" />
  </svg>
{/snippet}

<div
  class="er-marquee ui:overflow-hidden ui:border-y ui:border-[#0D2A68] ui:bg-[#0D2A68] ui:text-white"
  role="region"
  aria-label="Fellowship highlights"
>
  <button type="button" class="ui:sr-only">Pause fellowship highlights</button>
  <div class="er-marquee-track ui:flex ui:w-max ui:items-center ui:py-4 ui:md:py-5" aria-hidden="true">
    {#each loop as item, index (`${item}-${index}`)}
      <span
        class="ui:px-6 ui:text-xl ui:whitespace-nowrap ui:md:px-8 ui:md:text-2xl {index % 2 === 0
          ? 'ui:font-extrabold ui:tracking-[-0.01em] ui:uppercase'
          : 'er-marquee-serif'}"
      >
        {item}
      </span>
      {@render glyph(index)}
    {/each}
  </div>
  <ul class="ui:sr-only">
    {#each items as item (item)}
      <li>{item}</li>
    {/each}
  </ul>
  <ul
    class="er-marquee-static ui:m-0 ui:hidden ui:list-none ui:flex-wrap ui:items-center ui:justify-center ui:gap-x-6 ui:gap-y-3 ui:px-5 ui:py-5"
    aria-hidden="true"
  >
    {#each items as item, index (item)}
      <li class="ui:inline-flex ui:items-center ui:gap-6 ui:text-lg ui:font-bold">
        {#if index > 0}{@render glyph(index)}{/if}
        {item}
      </li>
    {/each}
  </ul>
</div>

<style>
  .er-marquee-serif {
    font-family: Fraunces, ui-serif, Georgia, serif;
    font-style: italic;
    font-weight: 500;
  }

  .er-marquee-track {
    animation: er-marquee 40s linear infinite;
  }

  .er-marquee:hover .er-marquee-track,
  .er-marquee:focus-within .er-marquee-track {
    animation-play-state: paused;
  }

  @keyframes er-marquee {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(-50%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .er-marquee-track {
      display: none;
      animation: none;
    }

    .er-marquee-static {
      display: flex;
    }
  }
</style>
