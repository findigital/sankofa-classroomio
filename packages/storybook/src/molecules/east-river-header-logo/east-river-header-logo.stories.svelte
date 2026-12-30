<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { EastRiverHeaderLogo } from '@cio/ui/custom/east-river-header-logo';
  import { FIELDS } from './fields';

  const { Story } = defineMeta({
    title: 'Molecule/EastRiverHeaderLogo',
    component: EastRiverHeaderLogo,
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
      <EastRiverHeaderLogo {...args} tone="onDark" />
    </div>
  {/snippet}
</Story>

<Story name="Mobile">
  {#snippet template(args)}
    <div class="w-[375px]">
      <EastRiverHeaderLogo {...args} />
    </div>
  {/snippet}
</Story>
