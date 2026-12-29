import { SpinePlugin } from '@esotericsoftware/spine-phaser-v4'
import Phaser from 'phaser'
import { useEffect, useRef } from 'react'
import { FULL_VIEWPORT, RENDER_SCALE } from './platform'
import { GAME_HEIGHT, GAME_WIDTH } from './constants'
import { MainScene } from './scenes/MainScene'

interface PhaserGameProps {
  onReady?: (game: Phaser.Game) => void
}

// Module-scoped (not a ref) so it survives React StrictMode's dev-only
// mount->cleanup->mount cycle. The Spine plugin registers its `add.spine`
// factory as a shared mixin that isn't safe to install/tear down/reinstall
// across multiple Phaser.Game instances in quick succession, so this game is
// created once for the page's lifetime and never destroyed on cleanup.
let sharedGame: Phaser.Game | null = null

// Phaser's own RESIZE mode only draws at CSS resolution. In full-viewport
// builds the canvas is sized here instead, in real screen pixels, and the
// scale manager's zoom brings it back to the container's CSS size.
function fitToContainer(game: Phaser.Game, container: HTMLElement) {
  const width = Math.round(container.clientWidth * RENDER_SCALE)
  const height = Math.round(container.clientHeight * RENDER_SCALE)
  if (!width || !height || !game.isBooted) return
  if (width !== game.scale.width || height !== game.scale.height) game.scale.resize(width, height)
}

function watchContainer(game: Phaser.Game, container: HTMLElement) {
  if (!FULL_VIEWPORT) return
  const observer = new ResizeObserver(() => fitToContainer(game, container))
  observer.observe(container)
  return () => observer.disconnect()
}

export function PhaserGame({ onReady }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    if (sharedGame) {
      // StrictMode remounted us into a new container div, or we're
      // returning to the game screen for a new run - the game (and its
      // canvas) already exist, so just re-parent it. Moving the canvas
      // ourselves doesn't tell Phaser's Scale Manager the parent changed, so
      // without setParent+refresh it keeps sizing against the old (possibly
      // now-detached) container and the canvas renders into only a corner.
      if (sharedGame.canvas.parentElement !== containerRef.current) {
        containerRef.current.appendChild(sharedGame.canvas)
        sharedGame.scale.parent = containerRef.current
        sharedGame.scale.getParentBounds()
        sharedGame.scale.refresh()
        if (FULL_VIEWPORT) fitToContainer(sharedGame, containerRef.current)
      }
      onReady?.(sharedGame)
      return watchContainer(sharedGame, containerRef.current)
    }

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: FULL_VIEWPORT ? Math.round(containerRef.current.clientWidth * RENDER_SCALE) || GAME_WIDTH : GAME_WIDTH,
      height: FULL_VIEWPORT ? Math.round(containerRef.current.clientHeight * RENDER_SCALE) || GAME_HEIGHT : GAME_HEIGHT,
      parent: containerRef.current,
      backgroundColor: '#aee4ff',
      physics: {
        default: 'arcade',
        arcade: {
          debug: false,
        },
      },
      scale: {
        mode: FULL_VIEWPORT ? Phaser.Scale.NONE : Phaser.Scale.FIT,
        zoom: 1 / RENDER_SCALE,
        autoCenter: FULL_VIEWPORT ? Phaser.Scale.NO_CENTER : Phaser.Scale.CENTER_BOTH,
      },
      plugins: {
        scene: [{ key: 'spine.SpinePlugin', plugin: SpinePlugin, mapping: 'spine' }],
      },
      scene: [MainScene],
    }

    const game = new Phaser.Game(config)
    sharedGame = game
    onReady?.(game)
    return watchContainer(game, containerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div id="game-container" ref={containerRef} />
}
