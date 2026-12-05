<script lang="ts">
  interface Props {
    class?: string;
  }

  let { class: className = '' }: Props = $props();
</script>

<svg viewBox="0 0 120 120" fill="none" aria-hidden="true" class={className}>
  <circle cx="60" cy="60" r="52" stroke="currentColor" stroke-width="1.25" />
  <circle cx="60" cy="60" r="36" stroke="currentColor" stroke-width="1.25" />
  <path d="M60 18 L92 60 L60 102 L28 60 Z" stroke="currentColor" stroke-width="1.25" />
  <path d="M60 34c14 8 22 18 22 26" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" />
  <circle cx="84" cy="40" r="5" fill="currentColor" />
</svg>
