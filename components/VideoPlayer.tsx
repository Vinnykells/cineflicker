'use client'

import { forwardRef, useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { getServersByTier, type ServerKey, type VideoServerConfig } from '@/lib/servers'

export type { ServerKey }

const PRIMARY_SERVERS = getServersByTier('primary')
const MORE_SERVERS = getServersByTier('more')

const IFRAME_EXTRA_PROPS: Record<string, string | boolean> = {
  'webkit-playsinline': 'true',
  playsInline: true,
  scrolling: 'no',
}

interface ServerButtonProps {
  server: VideoServerConfig
  isActive: boolean
  compact?: boolean
  fullWidth?: boolean
  onSelect: (server: ServerKey) => void
}

function ServerButton({
  server,
  isActive,
  compact = false,
  fullWidth = false,
  onSelect,
}: ServerButtonProps) {
  const sizeClasses = compact
    ? fullWidth
      ? 'px-2 py-1 text-[11px]'
      : 'px-2 py-0.5 text-[11px]'
    : fullWidth
      ? 'px-3 py-1.5 text-xs'
      : 'px-3 py-1 text-xs'

  const stateClasses = isActive
    ? 'bg-flicker-red text-white border border-flicker-red'
    : fullWidth
      ? 'bg-flicker-dark text-flicker-gray border border-flicker-border hover:text-white hover:border-white/30'
      : 'bg-flicker-dark text-flicker-gray border border-transparent hover:text-white'

  return (
    <button
      type="button"
      onClick={() => onSelect(server.id)}
      aria-pressed={isActive}
      className={`${sizeClasses} ${
        fullWidth ? 'w-full text-center truncate' : ''
      } rounded-full font-medium transition ${stateClasses}`}
    >
      {server.label}
    </button>
  )
}

interface MoreServersToggleProps {
  expanded: boolean
  hasActiveMore: boolean
  controlsId: string
  compact?: boolean
  onToggle: () => void
}

function MoreServersToggle({
  expanded,
  hasActiveMore,
  controlsId,
  compact = false,
  onToggle,
}: MoreServersToggleProps) {
  if (MORE_SERVERS.length === 0) return null

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={controlsId}
      className={`inline-flex items-center gap-1.5 rounded-full font-medium border transition ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${
        expanded
          ? 'bg-flicker-dark border-white/30 text-white'
          : hasActiveMore
            ? 'bg-flicker-dark border-flicker-red/60 text-white'
            : 'bg-flicker-dark/60 border-flicker-border text-flicker-gray hover:text-white hover:border-white/30'
      }`}
    >
      {!expanded && hasActiveMore && (
        <span className="w-1.5 h-1.5 rounded-full bg-flicker-red flex-shrink-0" aria-hidden="true" />
      )}
      <span>{expanded ? 'Less Servers' : 'More Servers'}</span>
      <svg
        className={`w-3 h-3 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2.5 4.5L6 8L9.5 4.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

interface MoreServersDrawerProps {
  id: string
  open: boolean
  activeServer: ServerKey
  compact?: boolean
  onSelectServer: (server: ServerKey) => void
}

function MoreServersDrawer({
  id,
  open,
  activeServer,
  compact = false,
  onSelectServer,
}: MoreServersDrawerProps) {
  return (
    <AnimatePresence initial={false}>
      {open && MORE_SERVERS.length > 0 && (
        <motion.div
          id={id}
          role="region"
          aria-label="Additional video servers"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div
            className={`border-t border-flicker-border bg-flicker-black/40 ${
              compact ? 'px-3 py-2' : 'px-4 py-3'
            }`}
          >
            <div
              className={
                compact
                  ? 'grid grid-cols-3 gap-1.5'
                  : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2'
              }
            >
              {MORE_SERVERS.map((server) => (
                <ServerButton
                  key={server.id}
                  server={server}
                  isActive={activeServer === server.id}
                  compact={compact}
                  fullWidth
                  onSelect={onSelectServer}
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface VideoPlayerProps {
  embedUrl: string
  iframeKey: string
  activeServer: ServerKey
  onSelectServer: (server: ServerKey) => void
  showPlayer: boolean
  onClose: () => void
  title: string
  episodeLabel?: string
  className?: string
}

const VideoPlayer = forwardRef<HTMLDivElement, VideoPlayerProps>(function VideoPlayer(
  {
    embedUrl,
    iframeKey,
    activeServer,
    onSelectServer,
    showPlayer,
    onClose,
    title,
    episodeLabel,
    className = '',
  },
  ref
) {
  const [pipSupported, setPipSupported] = useState(false)
  const [pipContainer, setPipContainer] = useState<HTMLDivElement | null>(null)
  const [showMoreServers, setShowMoreServers] = useState(false)
  const [showPipMoreServers, setShowPipMoreServers] = useState(false)
  const pipWindowRef = useRef<DocumentPictureInPictureWindow | null>(null)
  const moreServersPanelId = useId()
  const pipMoreServersPanelId = useId()

  const isMoreServerActive = MORE_SERVERS.some((server) => server.id === activeServer)

  useEffect(() => {
    setPipSupported(typeof window !== 'undefined' && 'documentPictureInPicture' in window)
  }, [])

  const closePip = useCallback(() => {
    if (pipWindowRef.current) {
      pipWindowRef.current.close()
      pipWindowRef.current = null
    }
    setPipContainer(null)
    setShowPipMoreServers(false)
  }, [])

  useEffect(() => {
    if (!showPlayer) {
      closePip()
      setShowMoreServers(false)
    }
  }, [showPlayer, closePip])

  useEffect(() => {
    return () => {
      closePip()
    }
  }, [closePip])

  const openPip = async () => {
    if (!window.documentPictureInPicture) return

    if (pipWindowRef.current) {
      closePip()
      return
    }

    try {
      const pipWin = await window.documentPictureInPicture.requestWindow({
        width: 560,
        height: 360,
      })

      Array.from(document.styleSheets).forEach((styleSheet) => {
        try {
          if (styleSheet.href) {
            const link = pipWin.document.createElement('link')
            link.rel = 'stylesheet'
            link.href = styleSheet.href
            pipWin.document.head.appendChild(link)
          } else if (styleSheet.cssRules) {
            const style = pipWin.document.createElement('style')
            style.textContent = Array.from(styleSheet.cssRules)
              .map((rule) => rule.cssText)
              .join('\n')
            pipWin.document.head.appendChild(style)
          }
        } catch {
          // Ignore cross-origin stylesheet security errors
        }
      })

      const baseStyle = pipWin.document.createElement('style')
      baseStyle.textContent =
        'html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #0a0a0a; color: #f5f5f7; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }'
      pipWin.document.head.appendChild(baseStyle)
      pipWin.document.title = episodeLabel ? `${title} · ${episodeLabel}` : title

      const container = pipWin.document.createElement('div')
      container.style.width = '100%'
      container.style.height = '100%'
      pipWin.document.body.appendChild(container)

      pipWindowRef.current = pipWin
      setPipContainer(container)

      pipWin.addEventListener('pagehide', () => {
        pipWindowRef.current = null
        setPipContainer(null)
      })
    } catch {
      // User dismissed or browser blocked PiP request
    }
  }

  const handleClosePlayer = () => {
    closePip()
    setShowMoreServers(false)
    onClose()
  }

  const renderIframe = (keySuffix: string) => (
    <iframe
      key={`${iframeKey}-${keySuffix}`}
      src={showPlayer ? embedUrl : undefined}
      className="w-full h-full border-0"
      allowFullScreen
      allow="autoplay; fullscreen *; encrypted-media; picture-in-picture"
      referrerPolicy="no-referrer"
      {...IFRAME_EXTRA_PROPS}
    />
  )

  return (
    <>
      <div
        ref={ref}
        className={`${className} rounded-2xl border border-flicker-border overflow-hidden transition-all duration-300 ${
          showPlayer ? 'opacity-100' : 'opacity-0 pointer-events-none h-0 overflow-hidden border-0'
        }`}
      >
        <div className="bg-flicker-card border-b border-flicker-border">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div className="flex flex-wrap items-center gap-3">
              {episodeLabel && <span className="text-white text-sm font-medium">{episodeLabel}</span>}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-flicker-gray text-xs">Server:</span>
                {PRIMARY_SERVERS.map((server) => (
                  <ServerButton
                    key={server.id}
                    server={server}
                    isActive={activeServer === server.id}
                    onSelect={onSelectServer}
                  />
                ))}
                <MoreServersToggle
                  expanded={showMoreServers}
                  hasActiveMore={isMoreServerActive}
                  controlsId={moreServersPanelId}
                  onToggle={() => setShowMoreServers((prev) => !prev)}
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={openPip}
                disabled={!pipSupported}
                title={
                  pipSupported
                    ? pipContainer
                      ? 'Return player to tab'
                      : 'Pop out floating Picture-in-Picture window'
                    : 'Document Picture-in-Picture requires desktop Chrome or Edge'
                }
                className={`px-3 py-1 text-xs rounded-full font-medium border transition ${
                  !pipSupported
                    ? 'border-flicker-border text-flicker-gray/40 cursor-not-allowed'
                    : pipContainer
                      ? 'bg-flicker-red border-flicker-red text-white'
                      : 'bg-flicker-dark border-flicker-border text-white hover:border-white/40'
                }`}
              >
                {pipContainer ? (
                  '↙ Return to tab'
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <span>⧉ PiP</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-full bg-flicker-red text-white leading-none">
                      New
                    </span>
                  </span>
                )}
              </button>
              <button
                onClick={handleClosePlayer}
                className="text-flicker-gray text-xs hover:text-white transition"
              >
                ✕ Close
              </button>
            </div>
          </div>

          <MoreServersDrawer
            id={moreServersPanelId}
            open={showMoreServers}
            activeServer={activeServer}
            onSelectServer={onSelectServer}
          />
        </div>

        <div className="aspect-video w-full bg-flicker-dark">
          {pipContainer ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="text-3xl">⧉</span>
              <p className="text-white text-sm font-medium">Playing in floating Picture-in-Picture window</p>
              <p className="text-flicker-gray text-xs max-w-sm">
                You can keep watching while working in other apps. Closing the floating window brings the player back here.
              </p>
              <button
                onClick={closePip}
                className="mt-1 px-5 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 transition"
              >
                Return to tab
              </button>
            </div>
          ) : (
            renderIframe('inline')
          )}
        </div>
      </div>

      {pipContainer &&
        showPlayer &&
        createPortal(
          <div className="w-full h-full flex flex-col bg-flicker-black">
            <div className="bg-flicker-card border-b border-flicker-border flex-shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-white text-xs font-medium truncate">
                    {episodeLabel ? `${title} · ${episodeLabel}` : title}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                  {PRIMARY_SERVERS.map((server) => (
                    <ServerButton
                      key={server.id}
                      server={server}
                      isActive={activeServer === server.id}
                      compact
                      onSelect={onSelectServer}
                    />
                  ))}
                  <MoreServersToggle
                    expanded={showPipMoreServers}
                    hasActiveMore={isMoreServerActive}
                    controlsId={pipMoreServersPanelId}
                    compact
                    onToggle={() => setShowPipMoreServers((prev) => !prev)}
                  />
                  <button
                    onClick={closePip}
                    className="ml-1 px-2.5 py-0.5 text-[11px] rounded-full bg-white/10 text-white hover:bg-white/20 transition"
                  >
                    ↙ Tab
                  </button>
                </div>
              </div>

              <MoreServersDrawer
                id={pipMoreServersPanelId}
                open={showPipMoreServers}
                activeServer={activeServer}
                compact
                onSelectServer={onSelectServer}
              />
            </div>
            <div className="flex-1 w-full min-h-0">{renderIframe('pip')}</div>
          </div>,
          pipContainer
        )}
    </>
  )
})

export default VideoPlayer
