// Han logosu: gece mavisi zemin üstünde turuncu kervansaray kapısı (sivri kemer), içinde sıcak ışık.
import AppKit
let boyut: CGFloat = 1024
let img = NSImage(size: NSSize(width: boyut, height: boyut))
img.lockFocus()
let c = NSGraphicsContext.current!.cgContext
let kare = CGRect(x: 100, y: 100, width: 824, height: 824)
let zemin = CGPath(roundedRect: kare, cornerWidth: 185, cornerHeight: 185, transform: nil)
c.addPath(zemin); c.clip()
let g = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [
  NSColor(red: 0.16, green: 0.12, blue: 0.20, alpha: 1).cgColor, NSColor(red: 0.07, green: 0.06, blue: 0.09, alpha: 1).cgColor] as CFArray, locations: [0, 1])!
c.drawLinearGradient(g, start: CGPoint(x: 512, y: 924), end: CGPoint(x: 512, y: 100), options: [])
// sivri kemer: dış (taş, turuncu) ve iç (ışık)
func kemer(_ x0: CGFloat, _ x1: CGFloat, _ alt: CGFloat, _ omuz: CGFloat, _ tepe: CGFloat) -> CGPath {
  let p = CGMutablePath(); let mx = (x0+x1)/2
  p.move(to: CGPoint(x: x0, y: alt)); p.addLine(to: CGPoint(x: x0, y: omuz))
  p.addCurve(to: CGPoint(x: mx, y: tepe), control1: CGPoint(x: x0, y: omuz + (tepe-omuz)*0.62), control2: CGPoint(x: mx - (x1-x0)*0.18, y: tepe - (tepe-omuz)*0.12))
  p.addCurve(to: CGPoint(x: x1, y: omuz), control1: CGPoint(x: mx + (x1-x0)*0.18, y: tepe - (tepe-omuz)*0.12), control2: CGPoint(x: x1, y: omuz + (tepe-omuz)*0.62))
  p.addLine(to: CGPoint(x: x1, y: alt)); p.closeSubpath(); return p
}
// ışık hâlesi
let hale = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [NSColor(red: 1, green: 0.48, blue: 0.10, alpha: 0.35).cgColor, NSColor(red: 1, green: 0.48, blue: 0.10, alpha: 0).cgColor] as CFArray, locations: [0, 1])!
c.drawRadialGradient(hale, startCenter: CGPoint(x: 512, y: 420), startRadius: 0, endCenter: CGPoint(x: 512, y: 420), endRadius: 430, options: [])
c.addPath(kemer(262, 762, 230, 520, 800)); c.setFillColor(NSColor(red: 1, green: 0.478, blue: 0.102, alpha: 1).cgColor); c.fillPath()
c.addPath(kemer(352, 672, 230, 500, 700))
c.saveGState(); c.clip()
let ic = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [NSColor(red: 1, green: 0.86, blue: 0.55, alpha: 1).cgColor, NSColor(red: 1, green: 0.66, blue: 0.25, alpha: 1).cgColor] as CFArray, locations: [0, 1])!
c.drawLinearGradient(ic, start: CGPoint(x: 512, y: 700), end: CGPoint(x: 512, y: 230), options: [])
c.restoreGState()
// kapı kanatlarının ortası ve eşik
c.setFillColor(NSColor(red: 0.07, green: 0.06, blue: 0.09, alpha: 0.85).cgColor)
c.fill(CGRect(x: 505, y: 230, width: 14, height: 300))
c.setFillColor(NSColor(red: 0.85, green: 0.38, blue: 0.06, alpha: 1).cgColor)
c.fill(CGRect(x: 230, y: 200, width: 564, height: 34))
img.unlockFocus()
let rep = NSBitmapImageRep(data: img.tiffRepresentation!)!
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
