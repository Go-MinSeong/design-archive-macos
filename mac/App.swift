import AppKit
import OSLog
import WebKit

// Handle the unused titlebar area synchronously, while AppKit still owns the actual mouse event.
private final class Titlebar: NSView {
    override func mouseDown(with event: NSEvent) {
        if event.clickCount == 2 { window?.performZoom(nil) } else { window?.performDrag(with: event) }
    }
}

class ArchiveApp: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    let window = NSWindow(
        contentRect: NSRect(x: 0, y: 0, width: 1320, height: 846),
        styleMask: [.titled, .fullSizeContentView, .resizable, .miniaturizable, .closable],
        backing: .buffered, defer: false)
    private let status = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
    private let library = Library()
    private let queue = DispatchQueue(label: "archive.library", qos: .userInitiated)
    private let defaults = UserDefaults.standard
    private let log = Logger(subsystem: Bundle.main.bundleIdentifier ?? "DesignArchiveViewer", category: "app")
    private let resources = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)
    private var startPage: URL { resources.appendingPathComponent("index.html") }
    private var root: URL? {
        defaults.string(forKey: "designFolder").map { URL(fileURLWithPath: $0, isDirectory: true) }
    }
    private var links: [String] {
        get { defaults.stringArray(forKey: "links") ?? [] }
        set { defaults.set(newValue, forKey: "links") }
    }
    private let examples = Bundle.main.resourceURL!.appendingPathComponent("Examples", isDirectory: true)
    private(set) var web: WKWebView!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        let language = local("ko", "en")
        config.userContentController.addUserScript(
            WKUserScript(
                source: "window.archiveLocale = '\(language)'", injectionTime: .atDocumentStart,
                forMainFrameOnly: true))
        config.websiteDataStore = .nonPersistent()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "archive")
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.allowsLinkPreview = false
        window.title = "Design Archive Viewer"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.titlebarSeparatorStyle = .none
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width: 740, height: 520)
        window.contentView = web
        let dragArea = Titlebar()
        dragArea.translatesAutoresizingMaskIntoConstraints = false
        web.addSubview(dragArea)
        NSLayoutConstraint.activate([
            dragArea.topAnchor.constraint(equalTo: web.topAnchor),
            dragArea.leadingAnchor.constraint(equalTo: web.leadingAnchor, constant: 80),
            dragArea.trailingAnchor.constraint(equalTo: web.trailingAnchor, constant: -385),
            dragArea.heightAnchor.constraint(equalToConstant: 26),
        ])
        window.center()
        window.setFrameAutosaveName("LibraryWindow")
        setAppearance(defaults.string(forKey: "appearance") ?? "system")
        installMenus()
        web.loadFileURL(startPage, allowingReadAccessTo: resources)
        showWindow()
    }

    private func installMenus() {
        let menu = NSMenu()
        NSApp.mainMenu = menu
        func section(_ title: String) -> NSMenu {
            let item = menu.addItem(withTitle: title, action: nil, keyEquivalent: "")
            let section = NSMenu(title: title)
            item.submenu = section
            return section
        }
        let main = section("Design Archive Viewer")
        main.addItem(
            withTitle: local("Design Archive Viewer 정보", "About Design Archive Viewer"),
            action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)),
            keyEquivalent: "")
        main.addItem(withTitle: local("설정…", "Settings…"), action: #selector(settings), keyEquivalent: ",")
        main.addItem(.separator())
        main.addItem(
            withTitle: local("Design Archive Viewer 가리기", "Hide Design Archive Viewer"),
            action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        main.addItem(
            withTitle: local("Design Archive Viewer 종료", "Quit Design Archive Viewer"),
            action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let file = section(local("파일", "File"))
        file.addItem(
            withTitle: local("아카이브 열기", "Open Library"), action: #selector(showWindow), keyEquivalent: "o")
        file.addItem(
            withTitle: local("창 닫기", "Close Window"), action: #selector(NSWindow.performClose(_:)),
            keyEquivalent: "w")
        let edit = section(local("편집", "Edit"))
        edit.addItem(withTitle: local("실행 취소", "Undo"), action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: local("실행 복귀", "Redo"), action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: local("오려두기", "Cut"), action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: local("복사", "Copy"), action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: local("붙여넣기", "Paste"), action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "모두 선택", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        edit.addItem(withTitle: local("검색", "Search"), action: #selector(search), keyEquivalent: "f")
        let view = section(local("보기", "View"))
        view.addItem(withTitle: local("새로고침", "Refresh"), action: #selector(refresh), keyEquivalent: "r")
        view.addItem(
            withTitle: local("최소화", "Minimize"), action: #selector(NSWindow.performMiniaturize(_:)),
            keyEquivalent: "m")
        view.addItem(
            withTitle: local("확대/축소", "Zoom"), action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        NSApp.windowsMenu = view
        let quick = NSMenu()
        quick.addItem(
            withTitle: local("Design Archive Viewer 열기", "Show Design Archive Viewer"),
            action: #selector(showWindow), keyEquivalent: "")
        quick.addItem(withTitle: local("검색", "Search"), action: #selector(search), keyEquivalent: "")
        quick.addItem(withTitle: local("설정…", "Settings…"), action: #selector(settings), keyEquivalent: "")
        quick.addItem(.separator())
        quick.addItem(withTitle: "종료", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "")
        status.button?.image = NSImage(
            systemSymbolName: "square.stack.3d.up", accessibilityDescription: "Design Archive Viewer")
        status.button?.toolTip = "Design Archive Viewer"
        status.menu = quick
    }

    @objc func showWindow() {
        if window.isMiniaturized { window.deminiaturize(nil) }
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        showWindow()
        return true
    }
    @objc func settings() {
        showWindow()
        web.evaluateJavaScript("window.dispatchEvent(new Event('settings'))")
    }
    @objc func search() {
        showWindow()
        web.evaluateJavaScript("window.dispatchEvent(new Event('search'))")
    }
    @objc func refresh() { web.evaluateJavaScript("window.dispatchEvent(new Event('refresh'))") }
    func applicationDidBecomeActive(_ notification: Notification) {
        if web?.url != nil && !web.isLoading { refresh() }
    }
    func applicationDidResignActive(_ notification: Notification) {
        web.evaluateJavaScript("document.querySelector('video')?.pause()")
    }

    private func setAppearance(_ mode: String) {
        let names: [String: NSAppearance.Name] = ["light": .aqua, "dark": .darkAqua]
        window.appearance = names[mode].flatMap(NSAppearance.init(named:))
    }

    private func choose(folder: Bool, suggested: String, reply: @escaping (Any?, String?) -> Void) {
        let panel = NSOpenPanel()
        panel.title = folder ? local("디자인 폴더 선택", "Choose a design folder") : local("파일 연결", "Link files")
        panel.prompt = local("연결", "Connect")
        panel.message =
            folder
            ? local("선택한 폴더와 하위 폴더의 파일을 읽습니다.", "The viewer reads files in this folder and its subfolders.")
            : local("앱, 아이콘 이미지 또는 SKILL.md를 선택하세요.", "Select apps, icon images or SKILL.md files.")
        panel.canChooseFiles = !folder
        panel.canChooseDirectories = folder
        panel.canCreateDirectories = false
        panel.allowsMultipleSelection = !folder
        if folder {
            panel.directoryURL =
                suggested.isEmpty
                ? root
                : URL(fileURLWithPath: (suggested as NSString).expandingTildeInPath, isDirectory: true)
        }
        panel.beginSheetModal(for: window) { response in
            guard response == .OK, let url = panel.urls.first else {
                reply(false, nil)
                return
            }
            if folder {
                self.defaults.set(url.resolvingSymlinksInPath().path, forKey: "designFolder")
            } else {
                do {
                    var paths = self.links
                    for file in panel.urls {
                        _ = try Library.attachment(file)
                        if !paths.contains(file.path) { paths.append(file.path) }
                    }
                    self.links = paths
                } catch {
                    reply(nil, error.localizedDescription)
                    return
                }
            }
            reply(true, nil)
        }
    }

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage, replyHandler reply: @escaping (Any?, String?) -> Void
    ) {
        guard message.frameInfo.isMainFrame,
            let body = message.body as? [String: String],
            let action = body["action"]
        else {
            reply(nil, local("잘못된 요청입니다.", "Invalid request."))
            return
        }
        let value = body["value"] ?? ""
        switch action {
        case "folder", "link": choose(folder: action == "folder", suggested: value, reply: reply)
        case "unlinkFolder":
            defaults.removeObject(forKey: "designFolder")
            reply(true, nil)
        case "unlink":
            if let index = Int(value), links.indices.contains(index) { links.remove(at: index) }
            reply(true, nil)
        case "showRoot":
            guard let root, (try? root.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true,
                root.resolvingSymlinksInPath().path == root.path
            else {
                reply(nil, local("폴더에 접근할 수 없습니다.", "Folder unavailable."))
                return
            }
            NSWorkspace.shared.activateFileViewerSelecting([root])
            reply(true, nil)
        case "appearance":
            if ["dark", "light", "system"].contains(value) {
                setAppearance(value)
                defaults.set(value, forKey: "appearance")
            }
            reply(defaults.string(forKey: "appearance") ?? "system", nil)
        case "version": reply(Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString"), nil)
        case "copy":
            let board = NSPasteboard.general
            board.clearContents()
            if board.setString(value, forType: .string) {
                reply(true, nil)
            } else {
                reply(nil, local("클립보드에 복사할 수 없습니다.", "Could not copy to the clipboard."))
            }
        default:
            let root = self.root
            let links = self.links.map { URL(fileURLWithPath: $0) }
            queue.async {
                do {
                    let result: String
                    switch action {
                    case "scan": result = try self.library.scan(root: root, links: links, examples: self.examples)
                    case "full", "thumb": result = try self.library.preview(path: value, full: action == "full")
                    case "reveal":
                        let url = try self.library.location(for: value)
                        DispatchQueue.main.async { NSWorkspace.shared.activateFileViewerSelecting([url]) }
                        result = ""
                    case "path": result = try self.library.location(for: value).path
                    default: throw LibraryError(local("지원하지 않는 동작입니다.", "Unsupported action."))
                    }
                    DispatchQueue.main.async { reply(result, nil) }
                } catch {
                    self.log.error("Library operation failed: \(error.localizedDescription, privacy: .private)")
                    DispatchQueue.main.async { reply(nil, error.localizedDescription) }
                }
            }
        }
    }

    func webView(
        _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        let url = action.request.url
        let allowed =
            url?.isFileURL == true && url?.standardizedFileURL.path == startPage.standardizedFileURL.path
            && action.targetFrame?.isMainFrame == true
        decisionHandler(allowed ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        log.error("Web content process stopped. Reloading.")
        webView.reload()
    }
}
