<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import { Wordmark } from '@cio/ui/custom/wordmark';
  import { FIELDS } from './fields';

  const { Story } = defineMeta({
    title: 'Molecule/Wordmark',
    component: Wordmark,
    parameters: {
      layout: 'centered',
      controls: {
        include: FIELDS
      }
    },
    tags: ['autodocs'],
    args: {
      name: 'East River'
    },
    argTypes: {
      name: { control: 'text' },
      logoUrl: { control: 'text' }
    }
  });
</script>

<Story name="Text" />

<Story name="Image" args={{ name: 'East River', logoUrl: '/landing/east-river/wordmark.png' }} />
