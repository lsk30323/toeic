const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

export interface YoutubeVideo {
  id: string;
  title: string;
  description: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
}

export interface YoutubeSearchOptions {
  maxResults?: number;
  videoDuration?: 'any' | 'short' | 'medium' | 'long';
  relevanceLanguage?: string;
}

function getApiKey(): string {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key || key === 'MY_YOUTUBE_API_KEY') {
    throw new Error(
      'YouTube API 키가 설정되지 않았습니다. .env.local 또는 AI Studio Secrets에 YOUTUBE_API_KEY를 추가하세요.'
    );
  }
  return key;
}

export async function searchYoutubeVideos(
  query: string,
  options: YoutubeSearchOptions = {}
): Promise<YoutubeVideo[]> {
  const apiKey = getApiKey();
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    q: query,
    maxResults: String(options.maxResults ?? 12),
    videoEmbeddable: 'true',
    relevanceLanguage: options.relevanceLanguage ?? 'en',
    key: apiKey,
  });

  if (options.videoDuration && options.videoDuration !== 'any') {
    params.set('videoDuration', options.videoDuration);
  }

  const res = await fetch(`${YOUTUBE_API_BASE}/search?${params.toString()}`);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`YouTube API 오류 (${res.status}): ${body}`);
  }

  const data = await res.json();
  const items: any[] = Array.isArray(data.items) ? data.items : [];

  return items
    .filter((item) => item?.id?.videoId)
    .map((item) => ({
      id: item.id.videoId as string,
      title: item.snippet?.title ?? '',
      description: item.snippet?.description ?? '',
      channelTitle: item.snippet?.channelTitle ?? '',
      publishedAt: item.snippet?.publishedAt ?? '',
      thumbnailUrl:
        item.snippet?.thumbnails?.medium?.url ??
        item.snippet?.thumbnails?.default?.url ??
        '',
    }));
}

export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
}

export function youtubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}
