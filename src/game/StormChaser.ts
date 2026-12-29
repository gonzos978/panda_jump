import Phaser from 'phaser'
import { GAME_WIDTH } from './constants'

// Art is made at 2x so it stays crisp on high-density phones.
export const RES = 2
// World size of the cloud bands in public/assets/storm (see tools/storm-art.swift).
const BAND_HEIGHT = 230
const BODY_SIZE = 512
const BODY_COLOR = '#1c1233'
// Wide enough to cover landscape screens beyond the play corridor.
const STORM_WIDTH = 2600
const STORM_DEPTH = 2400

// Back to front: hazy and pale behind, dark and heavy in front of the panda.
const BANDS = [
  { key: 'storm-back', top: -80, depth: 3.4, alpha: 0.75, drift: 10, bob: 5 },
  { key: 'storm-mid', top: -52, depth: 3.5, alpha: 0.97, drift: -17, bob: 4 },
  { key: 'storm-front', top: -22, depth: 4.4, alpha: 1, drift: 26, bob: 3 },
]

export function preloadStorm(scene: Phaser.Scene) {
  for (const { key } of BANDS) scene.load.image(key, `${import.meta.env.BASE_URL}assets/storm/${key}.png`)
}

export function paintCanvas(scene: Phaser.Scene, key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) return
  const texture = scene.textures.createCanvas(key, width * RES, height * RES)
  if (!texture) return
  const ctx = texture.getContext()
  ctx.scale(RES, RES)
  paint(ctx)
  texture.refresh()
}

// Draws a circle and its wrapped copies so the texture tiles without a seam.
function wrappedCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: (x: number, y: number) => string | CanvasGradient) {
  for (const dx of [-BODY_SIZE, 0, BODY_SIZE]) {
    if (x + dx + r < 0 || x + dx - r > BODY_SIZE) continue
    ctx.fillStyle = fill(x + dx, y)
    ctx.beginPath()
    ctx.arc(x + dx, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function createTextures(scene: Phaser.Scene) {
  const random = new Phaser.Math.RandomDataGenerator(['panda-storm'])

  // Low-contrast billows, so the inside of the storm is not a flat colour.
  paintCanvas(scene, 'storm-body', BODY_SIZE, BODY_SIZE, (ctx) => {
    ctx.fillStyle = BODY_COLOR
    ctx.fillRect(0, 0, BODY_SIZE, BODY_SIZE)
    for (let i = 0; i < 46; i++) {
      const x = random.between(0, BODY_SIZE)
      const y = random.between(0, BODY_SIZE)
      const r = random.between(40, 95)
      const tint = i % 3 === 0 ? '12, 7, 26' : '88, 62, 146'
      for (const dy of [-BODY_SIZE, 0, BODY_SIZE]) {
        wrappedCircle(ctx, x, y + dy, r, (cx, cy) => {
          const gradient = ctx.createRadialGradient(cx, cy - r * 0.3, 0, cx, cy, r)
          gradient.addColorStop(0, `rgba(${tint}, 0.3)`)
          gradient.addColorStop(1, `rgba(${tint}, 0)`)
          return gradient
        })
      }
    }
  })

  for (const [key, size, color] of [['storm-glow', 256, '176, 156, 255'], ['storm-puff', 64, '120, 94, 178']] as const) {
    paintCanvas(scene, key, size, size, (ctx) => {
      const c = size / 2
      const gradient = ctx.createRadialGradient(c, c, 0, c, c, c)
      gradient.addColorStop(0, `rgba(${color}, 0.9)`)
      gradient.addColorStop(0.4, `rgba(${color}, 0.4)`)
      gradient.addColorStop(1, `rgba(${color}, 0)`)
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, size, size)
    })
  }
}

// The look of the rising storm. MainScene owns its height and the catch check;
// this only draws it around the given world y.
export class StormChaser {
  private readonly bands: Phaser.GameObjects.TileSprite[]
  private readonly body: Phaser.GameObjects.TileSprite
  private readonly mist: Phaser.GameObjects.Particles.ParticleEmitter
  private readonly glow: Phaser.GameObjects.Image
  private readonly bolt: Phaser.GameObjects.Graphics
  private elapsed = 0
  private nextStrike = 1200
  private strikeAge = Infinity
  private strikeX = 0
  private strikeOffset = 0

  constructor(scene: Phaser.Scene, y: number) {
    createTextures(scene)
    const cx = GAME_WIDTH / 2

    // Inset by one unit so the opaque bottom row never bleeds in as a line on top.
    this.bands = BANDS.map((band) =>
      scene.add.tileSprite(cx, y, STORM_WIDTH, BAND_HEIGHT - 2, band.key)
        .setOrigin(0.5, 0).setTileScale(1 / RES).setTilePosition(0, RES).setDepth(band.depth).setAlpha(band.alpha))
    this.body = scene.add.tileSprite(cx, y, STORM_WIDTH, STORM_DEPTH, 'storm-body')
      .setOrigin(0.5, 0).setTileScale(1 / RES).setDepth(4.39)
    this.glow = scene.add.image(cx, y, 'storm-glow').setDepth(4.45).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0)
    this.bolt = scene.add.graphics().setDepth(4.46).setAlpha(0)
    this.mist = scene.add.particles(cx, y, 'storm-puff', {
      x: { min: -GAME_WIDTH / 2, max: GAME_WIDTH / 2 },
      y: { min: 0, max: 24 },
      speedY: { min: -46, max: -16 },
      speedX: { min: -22, max: 22 },
      lifespan: { min: 1100, max: 1900 },
      scale: { start: 0.35, end: 1.1 },
      alpha: { start: 0.5, end: 0 },
      frequency: 90,
    }).setDepth(3.45)
    this.place(y, 0)
  }

  // closeness: 0 = far below the panda, 1 = about to catch it
  update(y: number, delta: number, closeness: number) {
    this.elapsed += delta
    this.place(y, closeness)
    const speed = (1 + closeness) * (delta / 1000)
    BANDS.forEach((band, i) => { this.bands[i].tilePositionX += band.drift * RES * speed })
    this.body.tilePositionX -= 9 * RES * speed
    this.body.tilePositionY += 14 * RES * speed
    this.updateLightning(y, delta, closeness)
  }

  private place(y: number, closeness: number) {
    BANDS.forEach((band, i) => {
      const wave = Math.sin(this.elapsed / 620 + i * 2.1) * band.bob * (1 + closeness)
      this.bands[i].y = y + band.top + wave
    })
    this.body.y = y + BANDS[2].top + BAND_HEIGHT - 60
    this.mist.y = y
  }

  // One soft pulse at a time and at least 1.5s apart, to stay well below
  // flash rates that can trouble photosensitive players.
  private updateLightning(y: number, delta: number, closeness: number) {
    this.nextStrike -= delta
    this.strikeAge += delta
    if (this.nextStrike <= 0) {
      this.nextStrike = Phaser.Math.Between(1500, 3600 - 1500 * closeness)
      this.strikeAge = 0
      this.strikeX = Phaser.Math.Between(50, GAME_WIDTH - 50)
      this.strikeOffset = Phaser.Math.Between(84, 130)
      this.drawBolt()
    }
    const strength = Math.max(0, 1 - this.strikeAge / 420)
    this.bolt.setPosition(this.strikeX, y + this.strikeOffset).setAlpha(strength)
    this.glow.setPosition(this.strikeX, y + this.strikeOffset + 40).setScale(1 + closeness * 0.4).setAlpha(strength * 0.75)
  }

  private drawBolt() {
    const points = [new Phaser.Math.Vector2(0, 0)]
    for (let i = 1; i <= 7; i++) {
      points.push(new Phaser.Math.Vector2(points[i - 1].x + Phaser.Math.Between(-20, 20), i * Phaser.Math.Between(17, 21)))
    }
    const fork = [points[3], new Phaser.Math.Vector2(points[3].x + 24, points[3].y + 20), new Phaser.Math.Vector2(points[3].x + 32, points[3].y + 46)]
    this.bolt.clear()
    for (const [width, color, alpha] of [[9, 0x9b7bff, 0.3], [4.5, 0xcdbcff, 0.7], [2, 0xffffff, 1]] as const) {
      this.bolt.lineStyle(width, color, alpha)
      this.bolt.strokePoints(points)
      this.bolt.strokePoints(fork)
    }
  }
}
