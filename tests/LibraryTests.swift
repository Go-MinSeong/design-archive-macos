import AppKit

@main
struct LibraryTests {
    // Sample tiles share the same inset. Linked artwork keeps its original shape.
    static func checkIcon(_ preview: String, path: String) {
        let icon = NSBitmapImageRep(data: Data(base64Encoded: preview)!)!
        let side = icon.pixelsWide
        precondition(side == icon.pixelsHigh, path)
        func solid(_ x: Int, _ y: Int) -> Bool {
            icon.colorAt(x: x * side / 100, y: y * side / 100)!.alphaComponent > 0.5
        }
        for edge in [8, 92] {
            precondition(!solid(edge, 50) && !solid(50, edge), path)
        }
        for edge in [12, 88] {
            precondition(solid(edge, 50) && solid(50, edge), path)
            precondition(!solid(edge, 12) && !solid(edge, 88), path)
        }
    }

    static func main() throws {
        let fm = FileManager.default
        let here = URL(fileURLWithPath: fm.currentDirectoryPath, isDirectory: true)
        let examples = here.appendingPathComponent("examples")
        let root = here.appendingPathComponent(".build/tests-" + UUID().uuidString)
        let folder = root.appendingPathComponent("Library")
        let lib = Library()

        func scan(_ base: URL?, _ links: [URL] = [], warnings: Bool = false) throws -> [[String: Any]] {
            let text = try lib.scan(root: base, links: links, examples: examples)
            let catalog = try JSONSerialization.jsonObject(with: Data(text.utf8)) as! [String: Any]
            precondition(catalog["sample"] as? Bool == (base == nil && links.isEmpty))
            precondition((catalog["warnings"] as! [String]).isEmpty != warnings)
            return catalog["entries"] as! [[String: Any]]
        }

        let bundled = try scan(nil)
        let manifest = try String(contentsOf: here.appendingPathComponent("examples.txt"), encoding: .utf8)
        let expected = Set(manifest.split(separator: "\n").map { "Examples/" + $0 })
        precondition(Set(bundled.map { $0["path"] as! String }) == expected)
        for example in bundled where ["svg", "png", "mp4"].contains((example["path"] as! NSString).pathExtension) {
            let path = example["path"] as! String
            let preview = try lib.preview(path: path, full: false)
            precondition(!preview.isEmpty)
            if path.hasPrefix("Examples/icons/") { checkIcon(preview, path: path) }
        }

        let missing = try scan(folder, warnings: true)
        precondition(missing.isEmpty)
        try fm.createDirectory(at: folder, withIntermediateDirectories: true)
        let empty = try scan(folder)
        precondition(empty.isEmpty)
        let doc = folder.appendingPathComponent("테스트.md")
        let skill = root.appendingPathComponent("SKILL.md")
        let icon = root.appendingPathComponent("Square.svg")
        let hidden = folder.appendingPathComponent(".hidden.txt")
        let outside = root.appendingPathComponent("private.txt")
        for file in [doc, skill, hidden, outside] {
            try "Notes".write(to: file, atomically: true, encoding: .utf8)
        }
        try fm.copyItem(at: examples.appendingPathComponent("icons/Reed.svg"), to: icon)
        try fm.createSymbolicLink(at: folder.appendingPathComponent("skip.md"), withDestinationURL: outside)
        let deps = folder.appendingPathComponent("node_modules")
        try fm.createDirectory(at: deps, withIntermediateDirectories: true)
        try fm.copyItem(at: doc, to: deps.appendingPathComponent("ignore.md"))
        let one = try scan(folder)
        precondition(one.count == 1 && one[0]["body"] as? String == "Notes")
        let key = one[0]["path"] as! String
        precondition((try? lib.location(for: "Examples/icons/Reed.svg")) == nil)
        try fm.moveItem(at: doc, to: folder.appendingPathComponent("moved.md"))
        try fm.createSymbolicLink(at: doc, withDestinationURL: outside)
        precondition((try? lib.location(for: key)) == nil)

        let app = root.appendingPathComponent("Demo.app")
        let contents = app.appendingPathComponent("Contents")
        let resources = contents.appendingPathComponent("Resources")
        try fm.createDirectory(at: resources, withIntermediateDirectories: true)
        let plist = try PropertyListSerialization.data(
            fromPropertyList: ["CFBundleIconFile": "Badge"], format: .xml, options: 0)
        try plist.write(to: contents.appendingPathComponent("Info.plist"))
        try Data().write(to: resources.appendingPathComponent("Badge.icns"))
        try fm.copyItem(at: outside, to: resources.appendingPathComponent("unrelated.txt"))
        let linked = try scan(nil, [skill, icon, app])
        precondition(linked.map { $0["source"] as! String } == ["skill", "icon", "installed"])
        precondition(linked.last?["relative"] as? String == "Badge.icns")
        let selected = try scan(folder, [skill, skill, outside], warnings: true)
        precondition(selected.count == 2)
        precondition(selected.allSatisfy { $0["body"] as? String == "Notes" })
        let restored = try scan(nil)
        precondition(restored.count == bundled.count)
        precondition((try? lib.location(for: linked[0]["path"] as! String)) == nil)
        print("Native checks passed: examples, media previews, folder scope, links and disconnect")
    }
}
