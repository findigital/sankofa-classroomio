<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { ScrollToTop } from '@cio/ui/custom/scroll-to-top';
  import { FIELDS } from './fields';

  const { Story } = defineMeta({
    title: 'Molecule/ScrollToTop',
    component: ScrollToTop,
    parameters: {
      layout: 'fullscreen',
      controls: {
        include: FIELDS
      }
    },
    tags: ['autodocs'],
    args: {
      label: 'Back to top',
      clearance: 'default',
      forceVisible: true
    },
    argTypes: {
      label: { control: 'text' },
      clearance: { control: 'select', options: ['default', 'mobile-nav', 'ask-ai'] },
      forceVisible: { control: 'boolean' },
      target: { control: false }
    }
  });
</script>

<Story name="Visible">
  {#snippet template(args)}
    <div class="relative h-40">
      <ScrollToTop {...args} />
    </div>
  {/snippet}
</Story>

<Story name="Hidden" args={{ forceVisible: false }}>
  {#snippet template(args)}
    <div class="relative h-40">
      <p class="p-6 text-sm">The button stays hidden until the page has scrolled one viewport.</p>
      <ScrollToTop {...args} />
    </div>
  {/snippet}
</Story>
