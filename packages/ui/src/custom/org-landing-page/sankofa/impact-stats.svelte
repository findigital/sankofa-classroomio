<script lang="ts">
  import CountUp from './count-up.svelte';

  interface Stat {
    label: string;
    value: string;
    countTo?: number;
    prefix?: string;
  }

  interface Props {
    stats: Stat[];
  }

  let { stats }: Props = $props();

  const accents = ['#1766D9', '#21C02B', '#FFB81F', '#5A01A7'];
  const displayFont = 'font-family: Fraunces, ui-serif, Georgia, serif; font-style: italic; font-weight: 500;';
</script>

<section class="ui:px-5 ui:py-10 ui:md:px-8 ui:md:py-14" aria-label="Fellowship facts">
  <div class="ui:mx-auto ui:grid ui:max-w-[1180px] ui:gap-4 ui:sm:grid-cols-2 ui:lg:grid-cols-4">
    {#each stats as stat, index (stat.label + stat.value)}
      <article
        class="ui:relative ui:overflow-hidden ui:rounded-3xl ui:bg-[var(--landing-card)] ui:px-5 ui:py-6 ui:md:px-6 ui:md:py-8"
      >
        <span
          class="ui:absolute ui:inset-x-0 ui:top-0 ui:h-1.5"
          style="background: {accents[index % accents.length]};"
          aria-hidden="true"
        ></span>
        <p
          class="ui:m-0 ui:text-[clamp(1.6rem,3.4vw,2.6rem)] ui:leading-tight ui:text-[var(--landing-fg)]"
          style={displayFont}
        >
          {#if stat.countTo}
            <CountUp value={stat.countTo} prefix={stat.prefix ?? ''} />
          {:else}
            {stat.value}
          {/if}
        </p>
        <p
          class="ui:mt-3 ui:mb-0 ui:text-[12px] ui:font-semibold ui:tracking-[0.16em] ui:text-[var(--landing-fg-muted)] ui:uppercase"
        >
          {stat.label}
        </p>
      </article>
    {/each}
  </div>
</section>
