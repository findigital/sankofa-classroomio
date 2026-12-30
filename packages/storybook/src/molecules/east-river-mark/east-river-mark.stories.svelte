<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { EastRiverMark } from '@cio/ui/custom/east-river-mark';
  import { FIELDS } from './fields';

  const { Story } = defineMeta({
    title: 'Molecule/EastRiverMark',
    component: EastRiverMark,
    parameters: {
      layout: 'centered',
      controls: {
        include: FIELDS
      }
    },
    tags: ['autodocs'],
    args: {
      tone: 'default'
    },
    argTypes: {
      tone: { control: 'select', options: ['default', 'onDark'] }
    }
  });
</script>

<Story name="Default" />

<Story name="OnDark">
  {#snippet template(args)}
    <div class="bg-[#0D2A68] p-6">
      <EastRiverMark {...args} tone="onDark" />
    </div>
  {/snippet}
</Story>
