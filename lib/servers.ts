import type { MediaType } from '@/types/tmdb'

export type ServerTier = 'primary' | 'more'
export type ServerKey = string

export interface VideoServerConfig {
  id: ServerKey
  label: string
  tier: ServerTier
  movieUrl: string
  tvUrl: string
}

export interface ServerEmbedParams {
  type: MediaType
  tmdbId: number | string
  season?: number | null
  episode?: number | null
}

/**
 * Single source of truth for all watch-page video servers.
 * Reorder entries, change `tier` between 'primary' and 'more', or remove items here
 * without modifying any UI component logic.
 */
export const VIDEO_SERVERS: readonly VideoServerConfig[] = [
  {
    id: 'vidlink',
    label: 'Server 1',
    tier: 'primary',
    movieUrl: 'https://vidlink.pro/movie/{tmdbId}?autoplay=false',
    tvUrl: 'https://vidlink.pro/tv/{tmdbId}/{season}/{episode}?autoplay=false',
  },
  {
    id: 'vidsrc',
    label: 'Server 2',
    tier: 'primary',
    movieUrl: 'https://vidsrc.to/embed/movie/{tmdbId}',
    tvUrl: 'https://vidsrc.to/embed/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'multiembed',
    label: 'Server 3',
    tier: 'primary',
    movieUrl: 'https://multiembed.mov/?video_id={tmdbId}&tmdb=1',
    tvUrl: 'https://multiembed.mov/?video_id={tmdbId}&tmdb=1&s={season}&e={episode}',
  },
  {
    id: 'mappletv',
    label: 'MappleTV',
    tier: 'more',
    movieUrl: 'https://mapple.uk/watch/movie/{tmdbId}',
    tvUrl: 'https://mapple.uk/watch/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'vidrock',
    label: 'VidRock',
    tier: 'more',
    movieUrl: 'https://vidrock.net/movie/{tmdbId}',
    tvUrl: 'https://vidrock.net/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'autoembed',
    label: 'AutoEmbed',
    tier: 'more',
    movieUrl: 'https://autoembed.co/movie/tmdb/{tmdbId}',
    tvUrl: 'https://autoembed.co/tv/tmdb/{tmdbId}-{season}-{episode}',
  },
  {
    id: 'vidsrc-su',
    label: 'VidSrc.su',
    tier: 'more',
    movieUrl: 'https://vidsrc.su/embed/movie/{tmdbId}',
    tvUrl: 'https://vidsrc.su/embed/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'embedmaster',
    label: 'EmbedMaster',
    tier: 'more',
    movieUrl: 'https://embedmaster.link/movie/{tmdbId}',
    tvUrl: 'https://embedmaster.link/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'vidbolt',
    label: 'VidBolt',
    tier: 'more',
    movieUrl: 'https://vidbolt.net/embed/movie/{tmdbId}',
    tvUrl: 'https://vidbolt.net/embed/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'cinextream',
    label: 'Cinextream',
    tier: 'more',
    movieUrl: 'https://cinextream.com/embed/movie/{tmdbId}',
    tvUrl: 'https://cinextream.com/embed/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'nontongo',
    label: 'NontoGo',
    tier: 'more',
    movieUrl: 'https://www.nontongo.win/embed/movie/{tmdbId}',
    tvUrl: 'https://www.nontongo.win/embed/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'embedbandit',
    label: 'EmbedBandit',
    tier: 'more',
    movieUrl: 'https://embedbandit.com/embed/movie/{tmdbId}',
    tvUrl: 'https://embedbandit.com/embed/tv/{tmdbId}/{season}/{episode}',
  },
  {
    id: 'yapgrid',
    label: 'YapGrid',
    tier: 'more',
    movieUrl: 'https://yapgrid.com/embed/movie/{tmdbId}',
    tvUrl: 'https://yapgrid.com/embed/tv/{tmdbId}/{season}/{episode}',
  },
]

const IOS_PREFERRED_SERVER_ID = 'multiembed'

export function getServersByTier(tier: ServerTier): VideoServerConfig[] {
  return VIDEO_SERVERS.filter((server) => server.tier === tier)
}

export function getDefaultServerId(isIos = false): ServerKey {
  if (isIos) {
    const iosPreferred = VIDEO_SERVERS.find((server) => server.id === IOS_PREFERRED_SERVER_ID)
    if (iosPreferred) return iosPreferred.id
  }

  return (
    VIDEO_SERVERS.find((server) => server.tier === 'primary')?.id ??
    VIDEO_SERVERS[0]?.id ??
    ''
  )
}

export function getServerEmbedUrl(
  serverId: ServerKey,
  { type, tmdbId, season, episode }: ServerEmbedParams
): string {
  if (tmdbId === undefined || tmdbId === null || tmdbId === '') return ''

  const server = VIDEO_SERVERS.find((entry) => entry.id === serverId) ?? VIDEO_SERVERS[0]
  if (!server) return ''

  const isTvEpisode = type === 'tv' && season != null && episode != null
  const template = isTvEpisode ? server.tvUrl : server.movieUrl

  return template
    .replace(/\{tmdbId\}/g, String(tmdbId))
    .replace(/\{season\}/g, String(season ?? ''))
    .replace(/\{episode\}/g, String(episode ?? ''))
}
