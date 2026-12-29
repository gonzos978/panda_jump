import Phaser from 'phaser'

// The art is several times larger than it appears on screen. Plain linear
// filtering skips most of those pixels, which gives jagged, shimmering edges
// in motion. Mipmaps fix that, but WebGL 1 only allows them on power-of-two
// textures, so the GPU copy is stretched to the nearest such size. Frames use
// relative coordinates, so sizes, atlases and hitboxes are unaffected.
//
// Call it after any Spine atlas is created: Spine sets its own filters then.
export function smoothTextures(scene: Phaser.Scene, keys: string[]) {
  const renderer = scene.game.renderer
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return
  const { gl } = renderer
  const nearestPowerOfTwo = (size: number) => Math.min(2 ** Math.round(Math.log2(size)), renderer.getMaxTextureSize())

  for (const key of keys) {
    for (const source of scene.textures.get(key).source) {
      const texture = source.glTexture
      if (!texture || texture.minFilter === gl.LINEAR_MIPMAP_LINEAR) continue
      const canvas = document.createElement('canvas')
      canvas.width = nearestPowerOfTwo(source.width)
      canvas.height = nearestPowerOfTwo(source.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) continue
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(source.image as CanvasImageSource, 0, 0, canvas.width, canvas.height)
      texture.update(
        canvas, canvas.width, canvas.height, texture.flipY,
        gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, texture.format,
      )
    }
  }
}
