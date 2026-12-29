// Builds the in-game panda atlas from the full-size one:
//   swift tools/pack-panda.swift
// The original packs its parts 2px apart, so they bleed into each other when
// the panda is drawn small. This one leaves a wide gap, uses a power-of-two
// page (needed for mipmaps) and shrinks the two oversized heads.
import AppKit

let dir = "public/assets/hero/"
let pageWidth = 2048, pageHeight = 1024, gap = 16
let scales = ["head-blink": 0.4, "head-smile": 0.4]

struct Part { var name = ""; var bounds: [Int] = []; var offsets: [Int] = []; var rotated = false }
var parts: [Part] = []
let lines = try! String(contentsOfFile: dir + "panda-idle-1080p.atlas", encoding: .utf8).split(separator: "\n").dropFirst(3)
for line in lines {
  let pair = line.split(separator: ":")
  if pair.count == 1 { parts.append(Part(name: String(line))); continue }
  let numbers = pair[1].split(separator: ",").compactMap { Int($0) }
  switch pair[0] {
  case "bounds": parts[parts.count - 1].bounds = numbers
  case "offsets": parts[parts.count - 1].offsets = numbers
  case "rotate": precondition(numbers == [90]); parts[parts.count - 1].rotated = true
  default: fatalError("Unknown atlas entry: \(line)")
  }
}

let source = NSBitmapImageRep(data: try! Data(contentsOf: URL(fileURLWithPath: dir + "panda-idle-1080p.png")))!.cgImage!
let page = CGContext(data: nil, width: pageWidth, height: pageHeight, bitsPerComponent: 8, bytesPerRow: 0,
                     space: source.colorSpace!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
page.interpolationQuality = .high

func scaled(_ part: Part) -> (w: Int, h: Int) {
  let s = scales[part.name] ?? 1
  return (Int((Double(part.bounds[2]) * s).rounded()), Int((Double(part.bounds[3]) * s).rounded()))
}
func storedHeight(_ part: Part) -> Int { part.rotated ? scaled(part).w : scaled(part).h }

var x = gap, y = gap, rowHeight = 0
var atlas = "panda-game.png\nsize:\(pageWidth),\(pageHeight)\nfilter:Linear,Linear\n"
for part in parts.sorted(by: { (storedHeight($0), $0.name) > (storedHeight($1), $1.name) }) {
  let (w, h) = scaled(part)
  let (sw, sh) = part.rotated ? (h, w) : (w, h)
  if x + sw + gap > pageWidth { x = gap; y += rowHeight + gap; rowHeight = 0 }
  precondition(y + sh + gap <= pageHeight, "Does not fit")
  let b = part.bounds
  let crop = source.cropping(to: CGRect(x: b[0], y: b[1], width: part.rotated ? b[3] : b[2], height: part.rotated ? b[2] : b[3]))!
  page.draw(crop, in: CGRect(x: x, y: pageHeight - y - sh, width: sw, height: sh))
  let s = scales[part.name] ?? 1
  let offsets = part.offsets.map { String(Int((Double($0) * s).rounded())) }.joined(separator: ",")
  atlas += "\(part.name)\nbounds:\(x),\(y),\(w),\(h)\noffsets:\(offsets)\n" + (part.rotated ? "rotate:90\n" : "")
  x += sw + gap
  rowHeight = max(rowHeight, sh)
}
try! NSBitmapImageRep(cgImage: page.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: dir + "panda-game.png"))
try! atlas.write(toFile: dir + "panda-game.atlas", atomically: true, encoding: .utf8)
