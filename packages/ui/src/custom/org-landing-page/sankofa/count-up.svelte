<script lang="ts">
  import { onMount, untrack } from 'svelte';

  interface Props {
    value: number;
    prefix?: string;
    suffix?: string;
    class?: string;
  }

  let { value, prefix = '', suffix = '', class: className = '' }: Props = $props();

  let node = $state<HTMLElement | null>(null);
  let shown = $state(untrack(() => value));
  let started = $state(false);

  function format(amount: number): string {
    return `${prefix}${amount.toLocaleString('en-US')}${suffix}`;
  }

  onMount(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !node) {
      shown = value;
      started = true;
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || started) return;

        started = true;
        observer.disconnect();
        shown = 0;
        const startedAt = performance.now();
        const duration = 900;

        const tick = (now: number) => {
          const progress = Math.min(1, (now - startedAt) / duration);
          const eased = 1 - (1 - progress) ** 3;
          shown = Math.round(value * eased);
          if (progress < 1) requestAnimationFrame(tick);
        };

        requestAnimationFrame(tick);
      },
      { threshold: 0.45 }
    );

    observer.observe(node);

    return () => observer.disconnect();
  });
</script>

<span bind:this={node} class={className}>{format(shown)}</span>
