import AppKit

let application = NSApplication.shared
let delegate = ArchiveApp()
application.setActivationPolicy(.regular)
application.delegate = delegate
application.run()
