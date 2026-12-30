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

  const numeralColors = ['#1766D9', '#5A01A7', '#FB182D', '#0D2A68'];
  const displayFont =
    'font-family: var(--landing-mono-family); letter-spacing: var(--landing-heading-tracking); font-weight: var(--landing-heading-weight);';
  const serifItalic = 'font-family: Fraunces, ui-serif, Georgia, serif; font-style: italic; font-weight: 500;';

  let listEl = $state<HTMLOListElement | null>(null);
  let activeIndex = $state(0);

  function stepId(index: number) {
    return `path-step-${index + 1}`;
  }

  function numeral(index: number) {
    return String(index + 1).padStart(2, '0');
  }

  onMount(() => {
    const steps = listEl ? Array.from(listEl.querySelectorAll<HTMLElement>('[data-step]')) : [];
    if (steps.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          activeIndex = Number((entry.target as HTMLElement).dataset.step ?? 0);
        }
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );
    for (const step of steps) observer.observe(step);

    return () => observer.disconnect();
  });
</script>

<section
  id="path"
  class="ui:scroll-mt-28 ui:px-5 ui:py-20 ui:md:scroll-mt-24 ui:md:px-8 ui:md:py-28"
  aria-labelledby="sankofa-path-heading"
>
  <div class="ui:mx-auto ui:grid ui:max-w-[1180px] ui:gap-12 ui:lg:grid-cols-12 ui:lg:gap-8">
    <div class="ui:lg:col-span-4">
      <div class="ui:lg:sticky ui:lg:top-28">
        <h2
          id="sankofa-path-heading"
          class="ui:m-0 ui:text-5xl ui:leading-[0.95] ui:text-[var(--landing-fg)] ui:md:text-6xl"
          style={displayFont}
        >
          {heading}
        </h2>
        {#if description.trim()}
          <p class="ui:mt-5 ui:mb-0 ui:max-w-sm ui:text-lg ui:leading-relaxed ui:text-[var(--landing-fg-muted)]">
            {description}
          </p>
        {/if}
        {#if items.length > 1}
          <nav class="ui:mt-12 ui:hidden ui:lg:block" aria-label={heading}>
            <ol class="ui:m-0 ui:list-none ui:border-b ui:border-[var(--landing-border)] ui:p-0">
              {#each items as item, index (item.title)}
                <li class="ui:border-t ui:border-[var(--landing-border)]">
                  <a
                    href="#{stepId(index)}"
                    class="er-index ui:relative ui:flex ui:items-baseline ui:gap-4 ui:py-3.5 ui:pl-5 ui:text-base ui:font-semibold ui:no-underline ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)] {activeIndex ===
                    index
                      ? 'is-active ui:text-[var(--landing-fg)]'
                      : 'ui:text-[var(--landing-fg-faint)]'}"
                    aria-current={activeIndex === index ? 'step' : undefined}
                    onclick={() => (activeIndex = index)}
                  >
                    <span class="ui:text-sm" style={serifItalic} aria-hidden="true">{numeral(index)}</span>
                    {item.title}
                  </a>
                </li>
              {/each}
            </ol>
          </nav>
        {/if}
      </div>
    </div>

    <ol bind:this={listEl} class="ui:m-0 ui:list-none ui:p-0 ui:lg:col-span-7 ui:lg:col-start-6">
      {#each items as item, index (item.title)}
        {@const color = numeralColors[index % numeralColors.length]}
        <li
          id={stepId(index)}
          data-step={index}
          class="er-step ui:grid ui:scroll-mt-32 ui:grid-cols-[4.5rem_minmax(0,1fr)] ui:gap-x-4 ui:border-t ui:border-[var(--landing-border)] ui:py-10 ui:first:border-t-2 ui:first:border-[var(--landing-fg)] ui:md:grid-cols-[7.5rem_minmax(0,1fr)] ui:md:gap-x-8 ui:md:py-14"
          style="--er-step-color: {color};"
        >
          <span
            class="er-numeral ui:text-[3.5rem] ui:leading-[0.85] ui:md:text-[6rem] {activeIndex === index
              ? 'is-active'
              : ''}"
            style={serifItalic}
            aria-hidden="true">{numeral(index)}</span
          >
          <div>
            <h3
              class="ui:m-0 ui:text-3xl ui:leading-[1.02] ui:text-[var(--landing-fg)] ui:md:text-5xl"
              style={displayFont}
            >
              {item.title}
            </h3>
            {#if item.description.trim()}
              <p class="ui:mt-4 ui:mb-0 ui:max-w-xl ui:text-lg ui:leading-relaxed ui:text-[var(--landing-fg-muted)]">
                {item.description}
              </p>
            {/if}
          </div>
        </li>
      {/each}
    </ol>
  </div>
</section>

<style>
  .er-index::before {
    content: '';
    position: absolute;
    top: 0.6rem;
    bottom: 0.6rem;
    left: 0;
    width: 3px;
    background: #ffb81f;
    transform: scaleY(0);
    transform-origin: center;
    transition: transform 0.22s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .er-index {
    transition: color 0.2s ease;
  }

  .er-index:hover {
    color: var(--landing-fg);
  }

  .er-index.is-active::before {
    transform: scaleY(1);
  }

  .er-numeral {
    color: var(--landing-border);
    transition: color 0.35s ease;
  }

  .er-numeral.is-active {
    color: var(--er-step-color);
  }

  @media (max-width: 1023px) {
    .er-numeral {
      color: var(--er-step-color);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .er-index,
    .er-index::before,
    .er-numeral {
      transition: none;
    }
  }
</style>
