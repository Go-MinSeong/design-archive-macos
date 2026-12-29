# Privacy and file access

[한국어](#한국어) · [Back to the README](README.md)

**On first launch**, Design Archive Viewer opens the examples inside the app. The viewer has no accounts, analytics, remote search or upload service.

**When you connect a folder**, the app reads file names, paths, sizes and modification dates in that folder and its subfolders. It reads supported text for search and extracts image dimensions when available. It skips hidden files, symbolic links, package contents and `node_modules`. A folder you select through an alias is resolved to its destination. Choose a dedicated design folder, especially if you share your screen.

**When you link individual files**, the app reads the selected images or skill documents. For a selected app it reads the property list and the declared ICNS icon. It does not launch the app. Disconnect a source in Settings to remove it from the next scan. The original stays in place.

**While browsing**, the catalog and thumbnail cache live in memory. The app refreshes when it becomes active. It renders Markdown with a restricted set of tags and follows links only to indexed files. HTML and code samples are text. A component preview comes from a separate image or video. Viewing a skill does not install or run it.

**On this Mac**, the app remembers connected paths, window placement and appearance in macOS preferences. macOS may retain open-panel history and diagnostic logs. Copy commands use the system clipboard. If you select a synced or network folder, your file provider may download or sync files. Its settings still apply.

Usage notes come from your library. A missing or invalid entry leaves the file unclassified. Check the original permissions before sharing any file or screenshot.

## 한국어

[한국어 README로 돌아가기](README.ko.md)

**처음 실행할 때** 앱 안의 예제만 엽니다. 계정, 사용 통계 수집, 원격 검색, 업로드 기능은 없습니다.

**폴더를 연결하면** 해당 폴더와 하위 폴더의 파일명, 경로, 크기, 수정 시각을 읽습니다. 검색을 위해 지원하는 텍스트의 본문을 읽고, 확인 가능한 이미지의 크기를 가져옵니다. 숨김 파일, 심볼릭 링크, 패키지 내부와 `node_modules`는 건너뜁니다. 별칭을 통해 선택한 폴더는 실제 위치로 연결합니다. 화면을 공유한다면 디자인 전용 폴더를 선택하세요.

**개별 파일을 연결하면** 선택한 이미지나 스킬 문서를 읽습니다. 앱을 선택하면 속성 목록과 지정된 ICNS 아이콘을 읽습니다. 해당 앱을 실행하지 않습니다. 설정에서 연결을 해제하면 다음 목록 갱신부터 제외됩니다. 원본은 그대로 남습니다.

**열람 중에는** 파일 목록과 미리보기 캐시를 메모리에 보관합니다. 앱이 다시 활성화될 때 목록을 갱신합니다. Markdown은 허용한 태그로 표시하고, 목록에 있는 파일로만 이동합니다. HTML과 코드는 텍스트로 표시합니다. 미리보기에는 별도의 이미지나 영상을 사용합니다. 스킬을 열어도 설치하거나 실행하지 않습니다.

**이 Mac에 저장되는 정보**는 연결한 경로와 창 위치, 화면 모드입니다. macOS가 파일 선택 기록과 진단 로그를 보관할 수 있습니다. 복사 기능은 시스템 클립보드를 사용합니다. 동기화 폴더나 네트워크 폴더를 연결하면 파일 제공자의 설정에 따라 다운로드나 동기화가 발생할 수 있습니다.

사용 범위는 라이브러리에 직접 남긴 기록입니다. 항목이 없거나 형식이 잘못되면 미기록으로 표시합니다. 파일이나 스크린샷을 공유하기 전에 원본의 이용 조건을 확인하세요.
