import { describe, expect, it } from 'vitest';

import { embeddableVideo } from '../src/functions/embed-video';

describe('embeddable video', () => {
  it('turns a YouTube watch or unlisted link into a nocookie embed and leaves other pages empty', () => {
    expect(embeddableVideo('https://www.youtube.com/watch?v=abc_def-123')).toEqual({
      kind: 'youtube',
      src: 'https://www.youtube-nocookie.com/embed/abc_def-123'
    });
    expect(embeddableVideo('https://youtu.be/abc_def-123')).toEqual({
      kind: 'youtube',
      src: 'https://www.youtube-nocookie.com/embed/abc_def-123'
    });
    expect(embeddableVideo('https://cdn.example.com/hero.mp4').kind).toBe('file');
    expect(embeddableVideo('/landing/east-river/hero-november-14-incubator-saturday.mp4')).toEqual({
      kind: 'file',
      src: '/landing/east-river/hero-november-14-incubator-saturday.mp4'
    });
    expect(embeddableVideo('//cdn.example.com/hero.mp4').kind).toBe('empty');
    expect(embeddableVideo('/landing/../secret.mp4').kind).toBe('empty');
    expect(embeddableVideo('javascript:alert(1)').kind).toBe('empty');
    expect(embeddableVideo('').kind).toBe('empty');
  });
});
