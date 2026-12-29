#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
npm run check
npm run web

bundle=".build/Design Archive Viewer.app"
stage=$(mktemp -d .build/viewer.XXXXXXXX)
contents="$stage/Design Archive Viewer.app/Contents"
resources="$contents/Resources"
mkdir -p "$contents/MacOS" "$resources/web" "$stage/Archive.iconset"
cp web/index.html .build/web/main.js .build/web/main.css "$resources/web/"
cp LICENSE "$resources/"
for module in lucide-react react react-dom scheduler marked dompurify; do
  printf '\n--- %s ---\n\n' "$module"
  cat "node_modules/$module/LICENSE"
done > "$resources/Licenses.txt"

# Package only the public examples listed in the manifest, even in a modified checkout.
while IFS= read -r file; do
  [[ "$file" != /* && "$file" != *..* && -f "examples/$file" && ! -L "examples/$file" ]]
  mkdir -p "$resources/Examples/$(dirname "$file")"
  cp "examples/$file" "$resources/Examples/$file"
done < examples.txt

swift make-icon.swift "$stage/Archive.iconset"
iconutil -c icns "$stage/Archive.iconset" -o "$resources/Archive.icns"
version=$(node -p 'require("./package.json").version')
cat > "$contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Design Archive Viewer</string>
  <key>CFBundleIdentifier</key><string>io.github.go-minseong.designarchive.viewer</string>
  <key>CFBundleExecutable</key><string>DesignArchiveViewer</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleIconFile</key><string>Archive.icns</string>
  <key>CFBundleShortVersionString</key><string>$version</string>
  <key>CFBundleVersion</key><string>$version</string>
  <key>CFBundleDevelopmentRegion</key><string>en</string>
  <key>CFBundleLocalizations</key><array><string>en</string><string>ko</string></array>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSDocumentsFolderUsageDescription</key><string>Read files you select for local previews and search.</string>
</dict></plist>
PLIST
swiftc -O -target "$(uname -m)-apple-macos14.0" mac/*.swift -o "$contents/MacOS/DesignArchiveViewer"
plutil -lint "$contents/Info.plist"
codesign --force --timestamp=none --sign "${ARCHIVE_SIGN_ID:--}" "$stage/Design Archive Viewer.app"
codesign --verify --deep --strict "$stage/Design Archive Viewer.app"
if [[ -e "$bundle" ]]; then mv "$bundle" "$stage/previous.app"; fi
mv "$stage/Design Archive Viewer.app" "$bundle"
printf 'Built %s\n' "$bundle"
