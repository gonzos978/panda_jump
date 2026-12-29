// Builds the rising storm's cloud bands from the game's painted clouds.
// Run from the project root: swift tools/storm-art.swift
import AppKit

let W = 1400, H = 460
let space = CGColorSpace(name: CGColorSpace.sRGB)!
func context(_ w: Int, _ h: Int) -> CGContext {
  let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  c.interpolationQuality = .high
  return c
}
func smooth(_ a: Double, _ b: Double, _ x: Double) -> Double { let t = min(max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t) }

let sheet = NSBitmapImageRep(data: NSData(contentsOfFile: "public/assets/bcg_layers/01-rear-clouds.png")! as Data)!.cgImage!
// Whole clouds on the sheet: x, y, width, height from the top left.
let crops = [CGRect(x: 318, y: 92, width: 500, height: 344), CGRect(x: 120, y: 264, width: 366, height: 342),
             CGRect(x: 0, y: 72, width: 262, height: 314), CGRect(x: 312, y: 556, width: 580, height: 364), CGRect(x: 590, y: 1440, width: 351, height: 232)]

typealias RGB = (Double, Double, Double)
func hex(_ v: Int) -> RGB { (Double(v >> 16 & 255), Double(v >> 8 & 255), Double(v & 255)) }
func mix(_ a: RGB, _ b: RGB, _ t: Double) -> RGB { (a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t, a.2 + (b.2 - a.2) * t) }

// Recolours a cloud by brightness and feathers its cut sides and base.
func stamp(_ crop: CGRect, _ shade: RGB, _ light: RGB, _ rim: RGB) -> CGImage {
  let w = Int(crop.width), h = Int(crop.height), c = context(w, h)
  c.draw(sheet.cropping(to: crop)!, in: CGRect(x: 0, y: 0, width: w, height: h))
  let p = c.data!.bindMemory(to: UInt8.self, capacity: w * h * 4)
  for y in 0..<h { for x in 0..<w {
    let i = (y * w + x) * 4, a = Double(p[i + 3]) / 255
    if a == 0 { continue }
    let t = smooth(150, 252, Double(p[i]) / a)
    let color = t < 0.55 ? mix(shade, light, t / 0.55) : mix(light, rim, (t - 0.55) / 0.45)
    let edge = smooth(0, 80, Double(min(x, w - 1 - x))) * smooth(0, 44, Double(y)) * smooth(0, 90, Double(h - 1 - y))
    let alpha = smooth(0.25, 0.8, a) * edge
    p[i] = UInt8(color.0 * alpha); p[i + 1] = UInt8(color.1 * alpha); p[i + 2] = UInt8(color.2 * alpha); p[i + 3] = UInt8(255 * alpha)
  } }
  return c.makeImage()!
}

let body = hex(0x1c1233)
func band(_ name: String, seed: UInt64, shade: Int, light: Int, rim: Int) {
  var state = seed
  func random(_ a: Double, _ b: Double) -> Double { state = state &* 6364136223846793005 &+ 1442695040888963407; return a + (b - a) * Double(state >> 40) / Double(1 << 24) }
  let c = context(W, H)
  // Rows from the skyline down; each is darker, so depth builds toward the base.
  for row in 0..<4 {
    let dark = Double(row) * 0.2
    let stamps = crops.map { stamp($0, mix(hex(shade), body, dark), mix(hex(light), body, dark), mix(hex(rim), body, dark)) }
    let count = 6, step = Double(W) / Double(count)
    for i in 0..<count {
      let image = stamps[(i * 2 + row * 3 + Int(seed)) % stamps.count]
      let width = random(380, 520), height = width * Double(image.height) / Double(image.width)
      let x = (Double(i) + (row % 2 == 0 ? 0 : 0.5)) * step + random(-40, 40), top = Double(row) * 62 - 6 + random(0, 58)
      let flip = random(0, 1) > 0.5
      for dx in [-Double(W), 0, Double(W)] {
        c.saveGState()
        c.translateBy(x: x + dx, y: Double(H) - top - height)
        if flip { c.translateBy(x: width, y: 0); c.scaleBy(x: -1, y: 1) }
        c.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        c.restoreGState()
      }
    }
  }
  // Fill gaps low in the band, melt it into the storm body, then fade out so
  // the body behind shows through without a seam.
  let p = c.data!.bindMemory(to: UInt8.self, capacity: W * H * 4)
  for y in 0..<H {
    let fill = smooth(150, 290, Double(y)), melt = smooth(210, Double(H) - 90, Double(y)), fade = 1 - smooth(Double(H) - 90, Double(H) - 6, Double(y))
    for x in 0..<W {
      let i = (y * W + x) * 4, a = Double(p[i + 3]) / 255, out = a + (1 - a) * fill
      for (k, b) in [body.0, body.1, body.2].enumerated() {
        let v = Double(p[i + k]) + b * (1 - a) * fill
        p[i + k] = UInt8(min(255, (v + (b * out - v) * melt) * fade))
      }
      p[i + 3] = UInt8(255 * out * fade)
    }
  }
  try! NSBitmapImageRep(cgImage: c.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "public/assets/storm/\(name).png"))
}
band("storm-back", seed: 3, shade: 0x7d69b3, light: 0xa594d6, rim: 0xe4d9ff)
band("storm-mid", seed: 11, shade: 0x46337a, light: 0x6a53a3, rim: 0xb7a2e8)
band("storm-front", seed: 24, shade: 0x281a4a, light: 0x453173, rim: 0x8a72c4)
