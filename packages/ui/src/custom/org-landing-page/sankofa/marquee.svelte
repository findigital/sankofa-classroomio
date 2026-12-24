<script lang="ts">
  interface Props {
    items: readonly string[];
  }

  let { items }: Props = $props();

  const loop = $derived([...items, ...items]);
</script>

<div
  class="er-marquee ui:overflow-hidden ui:bg-[#0D2A68] ui:text-white"
  role="region"
  aria-label="Fellowship highlights"
>
  <button type="button" class="ui:sr-only">Pause fellowship highlights</button>
  <div class="er-marquee-track ui:flex ui:w-max ui:items-center ui:gap-0 ui:py-3">
    {#each loop as item, index (`${item}-${index}`)}
      <span
        class="ui:flex ui:items-center ui:whitespace-nowrap ui:px-4 ui:text-sm ui:font-semibold ui:tracking-[0.04em] ui:md:text-base"
      >
        {item}
      </span>
      <span
        class="ui:size-1.5 ui:shrink-0 ui:rounded-full {index % 2 === 0 ? 'ui:bg-[#FFB81F]' : 'ui:bg-[#A5EBF3]'}"
        aria-hidden="true"
      ></span>
    {/each}
  </div>
  <ul
    class="er-marquee-static ui:m-0 ui:hidden ui:list-none ui:flex-wrap ui:justify-center ui:gap-2 ui:px-4 ui:py-3 ui:p-0"
  >
    {#each items as item, index (item)}
      <li
        class="ui:inline-flex ui:items-center ui:gap-2 ui:rounded-full ui:border ui:border-white/20 ui:px-3 ui:py-1 ui:text-sm ui:font-semibold"
      >
        <span
          class="ui:size-1.5 ui:rounded-full {index % 2 === 0 ? 'ui:bg-[#FFB81F]' : 'ui:bg-[#A5EBF3]'}"
          aria-hidden="true"
        ></span>
        {item}
      </li>
    {/each}
  </ul>
</div>

<style>
  .er-marquee-track {
    animation: er-marquee 32s linear infinite;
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
