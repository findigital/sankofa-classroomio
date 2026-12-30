<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { EastRiverWordmark } from '@cio/ui/custom/east-river-wordmark';
  import { FIELDS } from './fields';

  const { Story } = defineMeta({
    title: 'Molecule/EastRiverWordmark',
    component: EastRiverWordmark,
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
      <EastRiverWordmark {...args} tone="onDark" />
    </div>
  {/snippet}
</Story>
