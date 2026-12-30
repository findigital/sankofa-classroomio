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

  const serifItalic = 'font-family: Fraunces, ui-serif, Georgia, serif; font-style: italic; font-weight: 500;';
  const lead = $derived(stats[0]);
  const rest = $derived(stats.slice(1));
</script>

{#snippet value(stat: Stat)}
  {#if stat.countTo}
    <CountUp value={stat.countTo} prefix={stat.prefix ?? ''} />
  {:else}
    {stat.value}
  {/if}
{/snippet}

{#if lead}
  <section class="ui:px-5 ui:pt-14 ui:pb-6 ui:md:px-8 ui:md:pt-20" aria-label="Fellowship facts">
    <dl
      class="ui:mx-auto ui:m-0 ui:grid ui:max-w-[1180px] ui:grid-cols-3 ui:border-t-2 ui:border-[var(--landing-fg)] ui:lg:grid-cols-12"
    >
      <div
        class="ui:col-span-3 ui:border-b ui:border-[var(--landing-border)] ui:pt-6 ui:pb-8 ui:lg:col-span-6 ui:lg:border-b-0 ui:lg:pr-10 ui:lg:pb-4"
      >
        <dt class="ui:text-[13px] ui:font-bold ui:tracking-[0.18em] ui:text-[var(--landing-fg-muted)] ui:uppercase">
          {lead.label}
        </dt>
        <dd
          class="ui:m-0 ui:mt-3 ui:max-w-[11em] ui:text-[clamp(2.4rem,5.2vw,4.25rem)] ui:leading-[0.98] ui:text-[var(--landing-fg)]"
          style={serifItalic}
        >
          {@render value(lead)}
        </dd>
      </div>
      {#each rest as stat (stat.label + stat.value)}
        <div class="er-fact ui:border-[var(--landing-border)] ui:pt-6 ui:pb-4 ui:lg:col-span-2 ui:lg:pl-6">
          <dt class="ui:text-[13px] ui:font-bold ui:tracking-[0.18em] ui:text-[var(--landing-fg-muted)] ui:uppercase">
            {stat.label}
          </dt>
          <dd
            class="ui:m-0 ui:mt-3 ui:text-2xl ui:leading-tight ui:font-extrabold ui:tracking-[-0.02em] ui:text-[var(--landing-fg)] ui:md:text-3xl"
          >
            {@render value(stat)}
          </dd>
        </div>
      {/each}
    </dl>
  </section>
{/if}

<style>
  .er-fact + .er-fact {
    border-left-width: 1px;
    padding-left: 1rem;
  }

  @media (min-width: 1024px) {
    .er-fact {
      border-left-width: 1px;
    }

    .er-fact + .er-fact {
      padding-left: 1.5rem;
    }
  }
</style>
