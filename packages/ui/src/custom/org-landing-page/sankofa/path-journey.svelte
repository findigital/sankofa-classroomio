<script lang="ts">
  import { onMount } from 'svelte';

  interface Milestone {
    title: string;
    description: string;
  }

  interface Props {
    heading: string;
    description?: string;
    items: Milestone[];
  }

  let { heading, description = '', items }: Props = $props();

  const colors = ['#1766D9', '#21C02B', '#FFB81F', '#5A01A7'];
  const displayFont =
    'font-family: var(--landing-mono-family); letter-spacing: var(--landing-heading-tracking); font-weight: var(--landing-heading-weight);';

  let sectionEl = $state<HTMLElement | null>(null);
  let activeIndex = $state(0);
  let fill = $state(0);

  const active = $derived(items[activeIndex] ?? items[0]);
  const activeColor = $derived(colors[activeIndex % colors.length]);

  function select(index: number) {
    activeIndex = index;
  }

  function onNodeKey(event: KeyboardEvent, index: number) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      select(Math.min(items.length - 1, index + 1));
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      select(Math.max(0, index - 1));
    }
    if (event.key === 'Home') {
      event.preventDefault();
      select(0);
    }
    if (event.key === 'End') {
      event.preventDefault();
      select(items.length - 1);
    }
  }

  onMount(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      fill = 1;
      return;
    }

    const update = () => {
      if (!sectionEl) return;

      const rect = sectionEl.getBoundingClientRect();
      const view = window.innerHeight || 1;
      const start = view * 0.85;
      const end = view * 0.2;
      const progress = (start - rect.top) / (start - end + rect.height * 0.35);
      fill = Math.max(0, Math.min(1, progress));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  });
</script>

<section
  bind:this={sectionEl}
  id="path"
  class="ui:scroll-mt-28 ui:px-5 ui:py-16 ui:md:scroll-mt-24 ui:md:px-8 ui:md:py-24"
  aria-labelledby="sankofa-path-heading"
>
  <div class="ui:mx-auto ui:max-w-[1180px]">
    <div class="ui:max-w-2xl">
      <h2
        id="sankofa-path-heading"
        class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:[font-weight:var(--landing-heading-weight)] ui:md:text-5xl"
        style={displayFont}
      >
        {heading}
      </h2>
      {#if description.trim()}
        <p class="ui:mt-4 ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg-muted)] ui:md:text-lg">
          {description}
        </p>
      {/if}
    </div>

    <div class="ui:mt-12">
      <div class="ui:relative ui:hidden ui:md:block">
        <div class="ui:absolute ui:top-5 ui:right-6 ui:left-6 ui:h-1 ui:rounded-full ui:bg-[var(--landing-border)]">
          <div
            class="ui:h-full ui:rounded-full ui:bg-[#0D2A68] ui:transition-[width] ui:duration-200"
            style="width: {fill * 100}%;"
          ></div>
        </div>
        <ol class="ui:relative ui:m-0 ui:grid ui:list-none ui:grid-cols-4 ui:gap-4 ui:p-0">
          {#each items as item, index (item.title)}
            {@const color = colors[index % colors.length]}
            <li class="ui:flex ui:flex-col ui:items-center ui:text-center">
              <button
                type="button"
                class="er-path-node ui:relative ui:z-10 ui:flex ui:size-10 ui:items-center ui:justify-center ui:rounded-full ui:border-2 ui:bg-[var(--landing-card)] ui:text-sm ui:font-bold ui:text-[var(--landing-fg)] ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[#0D2A68]"
                style="border-color: {color}; {activeIndex === index
                  ? `background: ${color}; color: ${color === '#FFB81F' ? '#0D2A68' : '#FFFFFF'};`
                  : ''}"
                aria-pressed={activeIndex === index}
                aria-controls="sankofa-path-detail"
                onmouseenter={() => select(index)}
                onfocus={() => select(index)}
                onclick={() => select(index)}
                onkeydown={(event) => onNodeKey(event, index)}
              >
                {String(index + 1).padStart(2, '0')}
              </button>
              <p class="ui:mt-3 ui:mb-0 ui:text-sm ui:font-semibold ui:text-[var(--landing-fg)]">{item.title}</p>
            </li>
          {/each}
        </ol>
      </div>

      <ol class="ui:relative ui:m-0 ui:flex ui:list-none ui:flex-col ui:gap-4 ui:p-0 ui:md:hidden">
        <div
          class="ui:absolute ui:top-3 ui:bottom-3 ui:left-[19px] ui:w-1 ui:rounded-full ui:bg-[var(--landing-border)]"
        >
          <div
            class="ui:w-full ui:rounded-full ui:bg-[#0D2A68] ui:transition-[height] ui:duration-200"
            style="height: {fill * 100}%;"
          ></div>
        </div>
        {#each items as item, index (item.title)}
          {@const color = colors[index % colors.length]}
          <li class="ui:relative ui:flex ui:gap-4">
            <button
              type="button"
              class="ui:relative ui:z-10 ui:flex ui:size-10 ui:shrink-0 ui:items-center ui:justify-center ui:rounded-full ui:border-2 ui:bg-[var(--landing-card)] ui:text-sm ui:font-bold ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[#0D2A68]"
              style="border-color: {color}; {activeIndex === index
                ? `background: ${color}; color: ${color === '#FFB81F' ? '#0D2A68' : '#FFFFFF'};`
                : ''}"
              aria-pressed={activeIndex === index}
              aria-controls="sankofa-path-detail"
              onclick={() => select(index)}
              onfocus={() => select(index)}
              onkeydown={(event) => onNodeKey(event, index)}
            >
              {String(index + 1).padStart(2, '0')}
            </button>
            <button
              type="button"
              class="ui:flex-1 ui:rounded-2xl ui:border ui:bg-[var(--landing-card)] ui:p-4 ui:text-left ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[#0D2A68]"
              style="border-color: {activeIndex === index ? color : 'var(--landing-border)'};"
              onclick={() => select(index)}
            >
              <span class="ui:block ui:text-lg ui:font-extrabold ui:text-[var(--landing-fg)]">{item.title}</span>
              <span class="ui:mt-2 ui:block ui:text-sm ui:leading-relaxed ui:text-[var(--landing-fg-muted)]"
                >{item.description}</span
              >
            </button>
          </li>
        {/each}
      </ol>

      {#if active}
        <article
          id="sankofa-path-detail"
          class="ui:mt-8 ui:hidden ui:rounded-3xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:p-6 ui:md:block ui:md:p-8"
          style="border-top: 4px solid {activeColor};"
        >
          <p
            class="ui:m-0 ui:text-[11px] ui:font-semibold ui:tracking-[0.16em] ui:uppercase"
            style="color: {activeColor};"
          >
            {String(activeIndex + 1).padStart(2, '0')}
            {active.title}
          </p>
          <h3
            class="ui:mt-3 ui:mb-0 ui:text-3xl ui:leading-tight ui:[font-weight:var(--landing-heading-weight)]"
            style={displayFont}
          >
            {active.title}
          </h3>
          <p
            class="ui:mt-3 ui:mb-0 ui:max-w-3xl ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg-muted)] ui:md:text-lg"
          >
            {active.description}
          </p>
        </article>
      {/if}
    </div>
  </div>
</section>

<style>
  .er-path-node {
    transition: transform 0.18s ease;
  }

  .er-path-node:hover {
    transform: scale(1.05);
  }

  @media (prefers-reduced-motion: reduce) {
    .er-path-node,
    .er-path-node:hover {
      transition: none;
      transform: none;
    }
  }
</style>
