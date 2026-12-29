import AppKit
import ImageIO
import UniformTypeIdentifiers

func local(_ ko: String, _ en: String) -> String {
    Bundle.main.preferredLocalizations.first == "ko" ? ko : en
}

struct Entry: Encodable {
    let path: String
    let source: String
    let relative: String
    let app: String?
    let modified: Double
    let bytes: Int
    let width: Int?
    let height: Int?
    let body: String?
    let problem: String?
}

struct Catalog: Encodable {
    let root: String?
    let links: [String]
    let sample: Bool
    let entries: [Entry]
    let warnings: [String]
}

struct LibraryError: LocalizedError {
    let message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}

// Access is serialized on the library queue. Only indexed files can be requested by the view.
final class Library {
    private let files = FileManager.default
    private let home = FileManager.default.homeDirectoryForCurrentUser
    private var index: [String: URL] = [:]
    private let cache = NSCache<NSString, NSData>()

    init() {
        cache.totalCostLimit = 48 * 1024 * 1024
    }

    private func shortPath(_ url: URL) -> String {
        let path = url.path.precomposedStringWithCanonicalMapping
        return path.hasPrefix(home.path + "/") ? "~" + path.dropFirst(home.path.count) : path
    }

    private func file(_ path: String) throws -> URL {
        guard let indexed = index[path] else {
            throw LibraryError(local("자료 목록을 새로고침해 주세요.", "Refresh the library."))
        }
        // Directory enumeration caches metadata on each URL, even after a move.
        let url = URL(fileURLWithPath: indexed.path, isDirectory: false)
        guard url.resolvingSymlinksInPath().path == url.path,
            (try? url.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile) == true
        else {
            throw LibraryError(local("파일 위치가 변경되었습니다. 새로고침해 주세요.", "File location changed. Refresh the library."))
        }
        return url
    }

    // The largest frame in an ICNS or ICO is not always the first one.
    private func imageFrame(_ url: URL) -> (CGImageSource, Int, Int, Int)? {
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let multi = ["icns", "ico"].contains(url.pathExtension.lowercased())
        let count = CGImageSourceGetCount(source)
        var best: (CGImageSource, Int, Int, Int)?
        for i in 0..<(multi ? count : min(count, 1)) {
            guard let info = CGImageSourceCopyPropertiesAtIndex(source, i, nil) as? [CFString: Any],
                let w = info[kCGImagePropertyPixelWidth] as? Int,
                let h = info[kCGImagePropertyPixelHeight] as? Int,
                w > best?.2 ?? 0
            else { continue }
            best = (source, i, w, h)
        }
        return best
    }

    func scan(root: URL?, links: [URL], examples: URL) throws -> String {
        let sample = root == nil && links.isEmpty
        let base = sample ? examples : root
        var entries: [Entry] = []
        var warnings: [String] = []
        var next: [String: URL] = [:]
        let keys: Set<URLResourceKey> = [
            .isRegularFileKey, .fileSizeKey, .contentModificationDateKey, .isSymbolicLinkKey,
        ]
        var textBudget = 32_000_000
        func add(_ url: URL, source: String, relative: String, app: String? = nil) {
            let path = sample ? "Examples/" + relative : shortPath(url)
            guard next[path] == nil else { return }
            do {
                let info = try url.resourceValues(forKeys: keys)
                guard info.isRegularFile == true, info.isSymbolicLink != true,
                    url.resolvingSymlinksInPath().path == url.path
                else { return }
                let ext = url.pathExtension.lowercased()
                var body: String?
                var problem: String?
                let bytes = info.fileSize ?? 0
                let modified = info.contentModificationDate?.timeIntervalSince1970 ?? 0
                let isCode =
                    source == "design" && relative.hasPrefix("design-code/")
                    && ["ts", "tsx", "js", "jsx", "html"].contains(ext)
                if isCode || ["md", "txt", "json", "css"].contains(ext) {
                    if bytes > 4_000_000 {
                        problem = local("4 MB를 넘는 문서는 Finder에서 확인해 주세요.", "Open documents over 4 MB in Finder.")
                    } else if bytes > textBudget {
                        problem = local(
                            "문서 합계가 32 MB를 넘습니다. 더 작은 폴더를 선택하세요.",
                            "Text budget exceeded (32 MB). Choose a smaller folder.")
                    } else {
                        textBudget -= bytes
                        do { body = try String(contentsOf: url, encoding: .utf8) } catch {
                            problem = error.localizedDescription
                        }
                    }
                }
                let frame = UTType(filenameExtension: ext)?.conforms(to: .image) == true ? imageFrame(url) : nil
                entries.append(
                    Entry(
                        path: path, source: source, relative: relative.precomposedStringWithCanonicalMapping,
                        app: app, modified: modified, bytes: bytes, width: frame?.2, height: frame?.3,
                        body: body, problem: problem))
                next[path] = url
            } catch {
                warnings.append("\(path) · \(error.localizedDescription)")
            }
        }

        func readFolder(_ base: URL) {
            guard base.resolvingSymlinksInPath().path == base.path,
                (try? base.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true
            else {
                warnings.append(
                    local("폴더에 접근할 수 없습니다. 폴더를 다시 선택해 주세요.", "Folder unavailable. Choose the folder again."))
                return
            }
            if let iterator = files.enumerator(
                at: base, includingPropertiesForKeys: Array(keys),
                options: [.skipsHiddenFiles, .skipsPackageDescendants],
                errorHandler: { url, error in
                    warnings.append("\(self.shortPath(url)) · \(error.localizedDescription)")
                    return true
                })
            {
                for case let url as URL in iterator {
                    if next.count >= 10_000 {
                        warnings.append(
                            local(
                                "파일이 10,000개를 넘습니다. 더 작은 폴더를 선택하세요.",
                                "Showing the first 10,000 files. Choose a smaller folder."))
                        break
                    }
                    if url.lastPathComponent == "node_modules" {
                        iterator.skipDescendants()
                        continue
                    }
                    let relative = String(url.path.dropFirst(base.path.count + (base.path == "/" ? 0 : 1)))
                    add(url, source: "design", relative: relative)
                }
            } else {
                warnings.append(shortPath(base) + local(" 폴더를 열 수 없습니다.", " is unavailable."))
            }

        }
        for link in links {
            do {
                let target = try Self.attachment(link)
                add(target.file, source: target.source, relative: target.file.lastPathComponent, app: target.name)
            } catch {
                warnings.append("\(shortPath(link)) · \(error.localizedDescription)")
            }
        }
        if let base { readFolder(base) }
        let catalog = Catalog(
            root: root.map(shortPath), links: links.map(shortPath), sample: sample,
            entries: entries, warnings: warnings)
        let data = try JSONEncoder().encode(catalog)
        index = next
        return String(decoding: data, as: UTF8.self)
    }

    // A selected app contributes only the icon named by its property list.
    static func attachment(_ url: URL) throws -> (file: URL, source: String, name: String?) {
        let unavailable = LibraryError(local("연결한 파일을 읽을 수 없습니다.", "Cannot read this linked file."))
        guard url.resolvingSymlinksInPath().path == url.path else { throw unavailable }
        let ext = url.pathExtension.lowercased()
        if ext == "app" {
            let contents = url.appendingPathComponent("Contents")
            let info = contents.appendingPathComponent("Info.plist")
            guard info.resolvingSymlinksInPath().path == info.path,
                let data = try? Data(contentsOf: info),
                let plist = try? PropertyListSerialization.propertyList(from: data, format: nil) as? [String: Any],
                let icon = plist["CFBundleIconFile"] as? String, !icon.isEmpty, !icon.contains("/")
            else { throw LibraryError(local("앱에서 ICNS 아이콘을 찾지 못했습니다.", "This app has no declared ICNS icon.")) }
            let file = contents.appendingPathComponent("Resources").appendingPathComponent(
                icon.lowercased().hasSuffix(".icns") ? icon : icon + ".icns")
            guard file.resolvingSymlinksInPath().path == file.path,
                (try? file.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile) == true
            else { throw unavailable }
            return (file, "installed", url.deletingPathExtension().lastPathComponent)
        }
        guard (try? url.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile) == true else {
            throw unavailable
        }
        if url.lastPathComponent.lowercased() == "skill.md" { return (url, "skill", nil) }
        if ["png", "icns", "ico", "svg", "jpg", "jpeg", "webp"].contains(ext) {
            return (url, "icon", url.deletingPathExtension().lastPathComponent)
        }
        throw LibraryError(local("앱, 아이콘 또는 SKILL.md 파일을 선택하세요.", "Choose an app, icon or SKILL.md file."))
    }
    func preview(path: String, full: Bool) throws -> String {
        let url = try file(path)
        let info = try url.resourceValues(forKeys: [.fileSizeKey, .contentModificationDateKey])
        let ext = url.pathExtension.lowercased()
        if ext == "zip" {
            let process = Process()
            process.executableURL = URL(fileURLWithPath: "/usr/bin/unzip")
            process.arguments = ["-Z1", url.path]
            let pipe = Pipe()
            process.standardOutput = pipe
            try process.run()
            let data = pipe.fileHandleForReading.readDataToEndOfFile()
            process.waitUntilExit()
            guard process.terminationStatus == 0 else {
                throw LibraryError(local("압축 목록을 읽을 수 없습니다.", "Cannot list the archive."))
            }
            return String(decoding: data, as: UTF8.self)
        }
        if ["mp4", "mov", "m4v", "webm"].contains(ext) {
            guard info.fileSize ?? 0 <= 64_000_000 else {
                throw LibraryError(local("64 MB를 넘는 영상은 Finder에서 열어 주세요.", "Open videos over 64 MB in Finder."))
            }
            return try Data(contentsOf: url, options: .mappedIfSafe).base64EncodedString()
        }
        let version = info.contentModificationDate?.timeIntervalSince1970 ?? 0
        let key = "\(version):\(info.fileSize ?? 0):\(path)" as NSString
        if !full, let value = cache.object(forKey: key) { return (value as Data).base64EncodedString() }
        guard UTType(filenameExtension: ext)?.conforms(to: .image) == true else {
            throw LibraryError(local("이 형식은 Finder에서 확인할 수 있습니다.", "View this format in Finder."))
        }
        if full && ["png", "jpg", "jpeg", "webp", "gif"].contains(ext) && (info.fileSize ?? 0) < 64_000_000 {
            return try Data(contentsOf: url, options: .mappedIfSafe).base64EncodedString()
        }
        let data: Data
        if ext == "svg", let image = NSImage(contentsOf: url), let tiff = image.tiffRepresentation,
            let bitmap = NSBitmapImageRep(data: tiff),
            let png = bitmap.representation(using: .png, properties: [:])
        {
            data = png
        } else {
            guard let (source, index, width, height) = imageFrame(url) else {
                throw LibraryError(local("이미지 파일을 읽을 수 없습니다.", "Cannot read this image."))
            }
            let limit = full ? 8192 : 760
            let options: [CFString: Any] = [
                kCGImageSourceCreateThumbnailFromImageAlways: true,
                kCGImageSourceCreateThumbnailWithTransform: true,
                kCGImageSourceThumbnailMaxPixelSize: min(max(width, height), limit),
            ]
            guard let cg = CGImageSourceCreateThumbnailAtIndex(source, index, options as CFDictionary) else {
                throw LibraryError(local("이미지를 표시할 수 없습니다.", "Cannot display this image."))
            }
            let alpha = ![CGImageAlphaInfo.none, .noneSkipFirst, .noneSkipLast].contains(cg.alphaInfo)
            let png = alpha || full || ["icns", "ico"].contains(ext)
            let bitmap = NSBitmapImageRep(cgImage: cg)
            guard
                let result = bitmap.representation(
                    using: png ? .png : .jpeg, properties: [.compressionFactor: 0.9])
            else {
                throw LibraryError(local("미리보기를 만들지 못했습니다.", "Could not create preview."))
            }
            data = result
        }
        if !full { cache.setObject(data as NSData, forKey: key, cost: data.count) }
        return data.base64EncodedString()
    }

    func location(for path: String) throws -> URL { try file(path) }
}
