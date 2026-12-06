<script lang="ts">
  import ArrowUpIcon from '@lucide/svelte/icons/arrow-up';

  import { Button } from '../../base/button';
  import { cn } from '../../tools';
  import { SCROLL_TO_TOP_HIDE_RATIO, SCROLL_TO_TOP_SHOW_RATIO } from './constants';

  interface Props {
    label: string;
    target?: HTMLElement | null;
    clearance?: 'default' | 'mobile-nav' | 'ask-ai';
    forceVisible?: boolean;
    class?: string;
  }

  let { label, target = null, clearance = 'default', forceVisible = false, class: className = '' }: Props = $props();

  let visible = $state(false);

  const clearanceClass = $derived(
    clearance === 'mobile-nav'
      ? 'ui:bottom-28 ui:lg:bottom-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))]'
      : clearance === 'ask-ai'
        ? 'ui:bottom-24 ui:md:bottom-6'
        : 'ui:bottom-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))]'
  );

  function metrics() {
    if (target) {
      return {
        scrollTop: target.scrollTop,
        clientHeight: target.clientHeight,
        scrollHeight: target.scrollHeight
      };
    }

    const scrolling = document.scrollingElement ?? document.documentElement;

    return {
      scrollTop: scrolling.scrollTop,
      clientHeight: window.innerHeight,
      scrollHeight: scrolling.scrollHeight
    };
  }

  function updateVisibility() {
    if (forceVisible) {
      visible = true;
      return;
    }

    const { scrollTop, clientHeight, scrollHeight } = metrics();
    if (scrollHeight <= clientHeight) {
      visible = false;
      return;
    }

    if (scrollTop >= SCROLL_TO_TOP_SHOW_RATIO * clientHeight) {
      visible = true;
      return;
    }

    if (scrollTop < SCROLL_TO_TOP_HIDE_RATIO * clientHeight) {
      visible = false;
    }
  }

  function scrollToTop() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reduceMotion ? 'instant' : 'smooth';
    if (target) {
      target.scrollTo({ top: 0, behavior });
      return;
    }

    window.scrollTo({ top: 0, behavior });
  }

  $effect(() => {
    forceVisible;
    target;
    updateVisibility();
  });

  $effect(() => {
    const node = target;
    if (!node) return;

    node.addEventListener('scroll', updateVisibility, { passive: true });

    return () => node.removeEventListener('scroll', updateVisibility);
  });
</script>

<svelte:window onscroll={updateVisibility} onresize={updateVisibility} />

{#if visible}
  <Button
    type="button"
    variant="secondary"
    size="icon"
    aria-label={label}
    onclick={scrollToTop}
    class={cn('ui:fixed ui:right-6 ui:z-30 ui:shadow-md', clearanceClass, className)}
  >
    <ArrowUpIcon />
  </Button>
{/if}
