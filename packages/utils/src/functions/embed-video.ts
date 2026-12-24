const YOUTUBE_HOSTS = new Set(['youtube.com', 'm.youtube.com', 'www.youtube.com', 'youtu.be', 'www.youtu.be']);

export type EmbeddableVideo = {
  kind: 'youtube' | 'file' | 'empty';
  src: string;
};

export function embeddableVideo(value: string | undefined): EmbeddableVideo {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return { kind: 'empty', src: '' };

  const localFile = sameOriginVideoPath(trimmed);
  if (localFile) return { kind: 'file', src: localFile };

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { kind: 'empty', src: '' };
  }

  if (url.protocol !== 'https:') return { kind: 'empty', src: '' };

  const host = url.hostname.toLowerCase();
  if (YOUTUBE_HOSTS.has(host)) {
    const id = youtubeId(url);
    if (!id || !/^[\w-]{6,}$/.test(id)) return { kind: 'empty', src: '' };

    return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}` };
  }

  if (/\.(mp4|webm)$/i.test(url.pathname)) {
    return { kind: 'file', src: url.href };
  }

  return { kind: 'empty', src: '' };
}

function sameOriginVideoPath(value: string): string | undefined {
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\') || value.includes('..')) {
    return undefined;
  }

  const pathOnly = value.split(/[?#]/)[0] ?? '';
  if (!/\.(mp4|webm)$/i.test(pathOnly)) return undefined;

  return value;
}

function youtubeId(url: URL): string {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] ?? '';

  const queryId = url.searchParams.get('v');
  if (queryId) return queryId;

  const parts = url.pathname.split('/').filter(Boolean);
  const embedIndex = parts.findIndex((part) => part === 'embed' || part === 'shorts');
  if (embedIndex >= 0) return parts[embedIndex + 1] ?? '';

  return '';
}
