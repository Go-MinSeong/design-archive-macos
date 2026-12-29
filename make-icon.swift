import AppKit

let output = URL(fileURLWithPath: CommandLine.arguments[1])
func rect(_ x: Double, _ y: Double, _ w: Double, _ h: Double, _ r: Double) -> NSBezierPath {
    NSBezierPath(roundedRect: NSRect(x: x, y: y, width: w, height: h), xRadius: r, yRadius: r)
}
func color(_ hex: Int) -> NSColor {
    NSColor(
        srgbRed: CGFloat(hex >> 16) / 255, green: CGFloat((hex >> 8) & 255) / 255, blue: CGFloat(hex & 255) / 255,
        alpha: 1)
}
func drawIcon(_ size: Int, to url: URL) throws {
    let bitmap = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    NSGraphicsContext.current!.cgContext.scaleBy(x: CGFloat(size) / 1024, y: CGFloat(size) / 1024)
    let tile = rect(100, 100, 824, 824, 194)
    NSGraphicsContext.saveGraphicsState()
    let shadow = NSShadow()
    shadow.shadowOffset = NSSize(width: 0, height: -13)
    shadow.shadowBlurRadius = 22
    shadow.shadowColor = .black.withAlphaComponent(0.25)
    shadow.set()
    color(0x09508f).setFill()
    tile.fill()
    NSGraphicsContext.restoreGraphicsState()
    NSGradient(starting: color(0x66E4DF), ending: color(0x1443A1))!.draw(in: tile, angle: -70)
    NSColor.white.withAlphaComponent(0.26).setStroke()
    tile.lineWidth = 4
    tile.stroke()
    for (x, angle, top, bottom) in [
        (378.0, 18.0, 0xFFD799, 0xF87450), (512.0, 0.0, 0xC3F6FB, 0x5DA8DD), (645.0, -18.0, 0xffffff, 0xf5f4ff),
    ] {
        NSGraphicsContext.saveGraphicsState()
        let context = NSGraphicsContext.current!.cgContext
        context.translateBy(x: x, y: x == 512 ? 554 : 500)
        context.rotate(by: angle * .pi / 180)
        let card = rect(-150, -226, 300, 452, 50)
        NSGraphicsContext.saveGraphicsState()
        shadow.shadowColor = color(0x12294B).withAlphaComponent(0.35)
        shadow.shadowBlurRadius = 24
        shadow.set()
        color(bottom).setFill()
        card.fill()
        NSGraphicsContext.restoreGraphicsState()
        NSGradient(starting: color(top), ending: color(bottom))!.draw(in: card, angle: -90)
        if x > 512 {
            color(0x106DA9).setFill()
            NSBezierPath(ovalIn: NSRect(x: -94, y: -26, width: 176, height: 176)).fill()
            color(0x53C4C6).setFill()
            rect(-93, -134, 186, 65, 18).fill()
        }
        NSGraphicsContext.restoreGraphicsState()
    }
    NSGraphicsContext.restoreGraphicsState()
    try bitmap.representation(using: .png, properties: [:])!.write(to: url, options: .atomic)
}
for points in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let name = "icon_\(points)x\(points)" + (scale == 2 ? "@2x" : "") + ".png"
        try drawIcon(points * scale, to: output.appendingPathComponent(name))
    }
}
