<p align="center">
  <img src="docs/icon.png" width="92" height="92" alt="">
</p>
<h1 align="center">Design Archive Viewer</h1>
<p align="center">
  디자인 시스템과 일러스트, 모션, 코드를 한곳에서 살펴보는 macOS용 읽기 전용 라이브러리
</p>
<p align="center">
  <a href="README.md">English</a> ·
  <a href="#빌드와-실행">빌드와 실행</a> ·
  <a href="examples">예제</a> ·
  <a href="PRIVACY.md#한국어">개인정보</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-ko-dark.png">
  <img src="docs/overview-ko.png" alt="팔레트 3종, 해안 풍경 일러스트 4점, 앱 아이콘 8종을 모은 예제 라이브러리">
</picture>

색상 코드로 테마를 찾고, Dock 크기에서 아이콘을 비교하고, 컴포넌트 미리보기에서 CSS 원문까지 열어볼 수 있습니다. 원본은 기존 위치에 그대로 둡니다. 계정이나 서버 없이 Mac에서 실행됩니다.

## 빌드와 실행

**macOS 14 이상**, Xcode 명령줄 도구, npm이 포함된 **Node.js 22.18 이상**이 필요합니다. 이 버전은 소스 코드로 배포합니다. 빌드하면 현재 Mac에서 실행할 수 있는 로컬 서명 앱이 만들어집니다.

```sh
git clone https://github.com/Go-MinSeong/design-archive-macos.git
cd design-archive-macos
npm ci
npm run build
open ".build/Design Archive Viewer.app"
```

처음 실행하면 **Coast** 예제가 열립니다. 앱은 Mac의 언어 설정에 따라 한국어나 영어로 표시됩니다.

- **테마 → Dusk**에서 색상을 누르면 HEX 값이 복사됩니다.
- **⌘K**를 누르고 `aria-current`를 검색하면 페이지 표시기에 쓰인 HTML과 CSS가 나옵니다.
- **앱 아이콘 → Cove**에서 밝고 어두운 배경에 놓인 32px, 64px 아이콘을 비교해 보세요.
- **모션 → Phase**에서 영상을 재생하고 같은 화면에서 포스터와 장면 설정을 열어보세요.

<details>
<summary>Dusk 팔레트와 색상 토큰 보기</summary>

![Dusk 색상 토큰과 원본 파일 정보](docs/tokens-ko.png)

</details>

## 내 자료 연결하기

**설정 → 폴더 선택**에서 디자인 전용 폴더를 고르면 예제 대신 내 자료가 표시됩니다. **파일 연결**에서는 개별 아이콘 이미지, ICNS 아이콘이 지정된 앱, `SKILL.md` 문서를 추가할 수 있습니다. 모든 연결을 해제하면 다시 예제가 열립니다.

기존 폴더를 그대로 연결해도 됩니다. 아래 이름을 사용하면 자료별로 더 자세한 미리보기가 제공됩니다.

| 폴더 안의 위치 | 표시되는 내용 |
| --- | --- |
| [design-system.md](examples/design-system.md) | 문서 간 링크와 간격 예시가 있는 디자인 가이드 |
| [themes/](examples/themes/Coast.md) | Markdown 표의 토큰 이름과 6자리 HEX 값으로 만든 팔레트 |
| [icons/](examples/icons) | 작은 크기 비교와 하위 폴더별 아이콘 버전 모음 |
| [art/](examples/art) | 원본 크기로 확대할 수 있는 이미지 갤러리 |
| [motion/](examples/motion/phase) | 영상과 함께 볼 수 있는 포스터(`poster.png`)와 장면 정보(`scene_config.json`) |
| [design-code/](examples/design-code/steps) | 컴포넌트별 폴더에 담긴 README, 소스 코드, `preview.png` 또는 `preview.mp4` |
| [skills/](examples/skills/palette-review/SKILL.md) | 본문 검색과 원문 보기를 지원하는 스킬 문서 |
| [usage.json](examples/usage.json) | 각 파일의 상대 경로에 직접 기록한 사용 범위 |

**⌘R**로 새로고침하고, 상세 화면에서 **←**와 **→**로 앞뒤 자료를 살펴봅니다. **Esc**로 상세 화면을 닫습니다. 창을 닫아도 메뉴 막대에 앱이 남습니다. 앱을 종료하려면 **⌘Q**를 누르세요.

## 개인정보와 열람 한도

검색과 미리보기는 Mac에서 처리합니다. 앱에 업로드나 사용 통계 수집 기능은 없습니다. 컴포넌트 소스와 HTML, 스킬은 텍스트로 열람합니다. 앱은 연결한 경로와 화면 모드를 이 Mac에 저장합니다. [파일 접근 방식 보기](PRIVACY.md#한국어)

한 번에 파일 최대 10,000개를 확인합니다. 텍스트는 파일당 4MB, 한 번에 총 32MB까지 읽습니다. 64MB가 넘는 영상은 **Finder에서 보기**를 이용하세요.

## 개발과 라이선스

[Swift 앱](mac)이 파일 접근을 담당하고 WKWebView에서 [React와 TypeScript로 만든 화면](web)을 띄웁니다. `npm test`로 타입 검사, 분류 테스트, macOS 파일 접근 검사를 실행합니다.

뷰어와 예제 코드는 [MIT 라이선스](LICENSE)를 따릅니다. [예제 일러스트, 모션과 스크린샷](examples/USAGE.md)에는 별도 이용 조건이 적용됩니다. 외부 라이브러리 고지는 앱의 `Contents/Resources/Licenses.txt`에 담겨 있습니다. 사용자가 연결한 파일의 권리는 그대로 유지됩니다.
