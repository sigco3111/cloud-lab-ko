# 클라우드 랩 (Cloud Lab) 한국어판

시드로 만든 입체 구름을 브라우저에서 실시간으로 그리는 WebGL 2 렌더러입니다. 비행 예제 **태양의 문**에서는 카메라가 황금빛 적운의 가장자리를 지나 구름 사이로 들어갑니다.

[한국어 비행 예제](examples/index.html) · [한국어 스튜디오](studio/index.html) · [한국어 엔진 문서](engine/README.md) · [원문 README](README.en.md) · [원본 저장소](https://github.com/lovisdotio/cloud-lab)

![한국어 비행 예제의 데스크톱 화면](docs/desktop-flight.png)

| 모바일 자동 비행 | 모바일 일시정지 |
| :---: | :---: |
| ![자동 비행 중인 한국어 UI와 황금빛 구름](docs/mobile-flight.png) | ![일시정지 후 비행 재개 버튼이 표시된 한국어 UI](docs/mobile-paused.png) |

스크린샷은 한국어판을 Chrome에서 실행해 캡처했습니다. 데스크톱 800 × 450, 모바일 보기 390 × 844입니다.

## 비행 체험

- 화면을 열면 구름 사이를 따라 자동으로 비행합니다. **일시정지**와 **비행 재개**로 시점과 구름의 움직임을 멈추거나 이어서 볼 수 있습니다.
- 기기에서 동작 줄이기를 켠 경우 정지 화면에서 시작합니다.
- 브라우저에서 WebGL 2가 필요합니다. 지원 오류가 나면 브라우저의 그래픽 가속 설정을 확인하세요. 기기의 GPU 성능에 따라 프레임 속도가 달라질 수 있습니다.
- 이 한국어판은 원본 저장소에 포함된 엔진과 단일 비행 예제를 대상으로 합니다. [원작 온라인 스튜디오](https://cloud-lab-lovis.vercel.app/)의 전체 편집 화면과 영상 모드는 한국어판에 포함되어 있지 않습니다.

## 스튜디오

`studio/`는 엔진 위에서 구름을 직접 편집하는 한국어 스튜디오입니다. 원작 온라인 스튜디오의 기능을 관찰해 엔진 API만으로 다시 구현했으며, 원작 스튜디오의 코드는 사용하지 않았습니다.

- 구름 8종 × 조명 7종 선택, 시드 입력과 무작위 시드
- 밀도·침식·바람·산란·빛줄기·연무·노출·전단·상승 기류·소용돌이 슬라이더(원작과 같은 범위)
- 궤도·태양·비행 카메라, 일시정지·초기화, 6종의 가이드 비행과 타임라인 스크럽
- 4K PNG 저장, 12초 클립 녹화(MediaRecorder)
- 검사 창: 7개 디버그 패스와 `profile()` 실시간 단면 그래프
- 필름 모드: 미리 렌더링한 `assets/film.webm` 재생
- URL 해시에 상태를 저장해 링크로 장면·카메라·경로 공유
- **카메라 경로 편집기**: 현재 시점을 키로 모아 부드럽게 잇는 나만의 비행 경로 제작(원작에 없는 기능)
- 모바일 대응: 적응형 해상도(기기당 약 100만 픽셀)와 세로 레이아웃. `?res=0.5`로 해상도 배율을 강제할 수 있습니다.

| 데스크톱 스튜디오(카메라 경로 편집) | 모바일 스튜디오 |
| :---: | :---: |
| ![카메라 경로 편집 창이 열린 스튜디오](docs/studio-desktop.png) | ![세로 화면의 모바일 스튜디오](docs/studio-mobile.png) |

## 로컬에서 실행하기

저장소의 루트에서 다음 명령을 실행한 뒤 브라우저로 `http://127.0.0.1:8765/`를 여세요.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

별도의 빌드나 npm 설치가 필요하지 않습니다. 브라우저가 모듈, GLSL 셰이더와 노이즈 데이터를 읽을 수 있도록 `file://` 대신 HTTP로 접속하세요. GitHub Pages에서는 저장소 루트의 `index.html`이 스튜디오(`studio/`)로 연결되고, 비행 예제는 `examples/`에서 열립니다.

## 엔진에서 할 수 있는 일

- **구름 8종 × 조명 7종.** 적운·권운·운해 등의 형태와 여명·노을·달빛 등의 조명을 독립적으로 조합할 수 있습니다. 같은 시드로 같은 형태를 재현할 수 있습니다.
- **시간에 따라 움직이는 구름.** `renderer.draw`에 초 단위 시간을 넘기고, `wind`(바람), `shear`(높이에 따른 흐름 차이), `lift`(상승 기류), `swirl`(소용돌이)을 조절합니다.
- **단면과 빛을 따로 보기.** `pass: 2, slice: 0.45`로 밀도 단면을 보고, `pass: 4, reveal: 0.5`로 직접광과 최종 합성 화면을 비교합니다. `pass: 5`는 시드 타원체, `pass: 6`은 복셀 샘플을 보여 줍니다.

### 다른 웹 프로젝트에 연결하기

`engine/` 전체를 복사하세요. 셰이더와 노이즈 타일은 `index.mjs` 기준 상대 경로에서 읽습니다.

```html
<canvas id="sky" width="1280" height="720"></canvas>
<script type="module">
  import { createCloudRenderer, scene, frame } from './engine/index.mjs';
  const canvas = document.querySelector('#sky');
  const renderer = await createCloudRenderer(canvas);
  const sky = scene({ cloud: 'cumulus', lighting: 'gold', seed: 18 });
  const camera = frame(sky.cloud, canvas.width / canvas.height);
  function draw(ms) {
    renderer.draw(sky, camera, ms / 1000);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
</script>
```

렌더러가 캔버스의 WebGL 상태를 관리합니다. 다른 엔진의 배경으로 쓰려면 별도 캔버스에 그리고 그 결과를 텍스처로 넘기세요. 출력에 이미 톤 매핑이 적용되어 있습니다. 사용이 끝나면 `renderer.dispose()`로 자원을 해제하세요.

## 한 프레임이 만들어지는 과정

| 단계 | 역할 |
| --- | --- |
| 뼈대 | 시드로 배치한 타원체를 112 × 80 × 112 거리장으로 합칩니다. |
| 침식 | 구름 종류별 규칙과 반복 가능한 3D 노이즈로 160 × 112 × 160 밀도 볼륨을 만듭니다. |
| 조명 | 96 × 72 × 96 캐시에 광학 깊이, 위아래에서 들어오는 빛과 조명된 밀도를 저장합니다. |
| 레이 마칭 | 카메라 광선을 따라 소광, 전방 산란과 확산광을 누적합니다. |
| 마무리 | 빛줄기, 프레임 누적, 톤 매핑, 블룸과 그레인을 적용합니다. |

물리 유체 계산 대신 시간에 따라 샘플링 좌표를 움직여 구름의 흐름을 표현합니다. 관련 연구와 원문의 기술 설명은 [README.en.md](README.en.md#research-connections), 세부 API는 [엔진 문서](engine/README.md)를 참고하세요.

## 검증과 변경 범위

- 비행 예제와 안정성 검사 화면, 구름·조명·비행 프리셋 표시 이름, 렌더러의 주요 오류 안내를 한국어로 표시합니다. 기존 API 키, 시드, 카메라 동작과 셰이더는 유지했습니다.
- `node --test tests/*.test.mjs`로 원본의 8개 테스트를 실행할 수 있습니다. [WebGL 안정성 검사](tests/stability.html)는 별도로 HTTP에서 열며, 역광의 작은 구름 조각을 10프레임 동안 비교합니다.
- UI용 Noto Sans KR 글꼴을 이 저장소에 포함했습니다. 외부 CDN은 사용하지 않습니다.

## 원작과 라이선스

원작은 [Lovis Odin](https://github.com/lovisdotio)의 [Cloud Lab](https://github.com/lovisdotio/cloud-lab)이며 [MIT 라이선스](LICENSE)로 배포됩니다. 이 저장소는 비공식 한국어판입니다. 글꼴은 [Noto Sans KR](https://github.com/google/fonts/tree/main/ofl/notosanskr)의 UI용 서브셋이며, [SIL Open Font License 1.1](assets/OFL.txt)을 따릅니다.
