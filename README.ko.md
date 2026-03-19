# DARA

언어: [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA는 연구 및 오픈소스 활용을 염두에 두고 만든 데이터셋 문서화 애플리케이션이며, Next.js로 구현되었습니다. 대화형 인터뷰를 통해 데이터셋 작성자를 안내하고, *Datasheets for Datasets*의 7개 항목에 맞추어 정보를 정리한 뒤, 검토 가능한 평가 보고서를 PDF 또는 Word로 내보낼 수 있습니다.

![DARA 랜딩 페이지](./screenshots/landing-current.png)

## 개요

DARA는 데이터셋 문서를 정적인 양식으로 다루지 않고, LLM 기반 인터뷰 흐름으로 구성합니다. 이를 통해 사용자가 다음을 설명하도록 돕습니다.

- 데이터셋을 만든 이유
- 데이터셋에 무엇이 들어 있는지
- 데이터가 어떻게 수집되고 처리되었는지
- 어떤 용도에 적합하고 어떤 용도에는 부적합한지
- 데이터셋이 어떻게 배포되고 유지되는지

현재 구현에는 다음이 포함됩니다.

- 구조화된 질문과 자유 텍스트 응답을 결합한 인터뷰 UI
- 로컬 SQLite 기반 세션 영속화
- 인터뷰 전사를 서면 보고서로 바꾸는 2차 평가 단계
- PDF 및 `.docx` 내보내기
- 미완료 세션을 위한 저장 및 재개 링크

## 방법론적 위치

DARA는 Timnit Gebru 등의 *Datasheets for Datasets*에 명시적으로 기반합니다. 목표는 판단 자체를 자동화하는 것이 아니라, 더 가볍고 대화적인 인터페이스로 성찰적인 문서화 작업을 지원하는 것입니다.

따라서 DARA는 문서화 보조 도구로 이해해야 하며, 다음을 대체하지 않습니다.

- 윤리 검토
- 법률 검토
- 편향 및 강건성 테스트
- 학제 간 자문
- 지속적인 데이터셋 거버넌스

이 점은 중요합니다. DARA가 잘 작성된 datasheet나 보고서를 생성하더라도, 그것만으로 데이터셋의 안전성, 공정성, 배포 적합성이 보장되지는 않습니다.

## 애플리케이션이 하는 일

### 1. 가이드형 인터뷰 시작

각 세션은 초기 질문으로 시작한 뒤, 다음을 혼합한 AI 인터뷰로 이어집니다.

- 선택형 구조화 질문
- 자유 입력 기반 보충 응답
- 데이터셋 생애주기에 따른 단계별 후속 질문

### 2. 세션을 로컬에 저장

기본적으로 DARA는 `better-sqlite3`를 사용하며 `./data/dara.db`에 기록합니다. 저장되는 주요 테이블은 다음과 같습니다.

- `sessions`
- `messages`
- `reports`

### 3. 저장 및 재개 지원

인터뷰 세션은 토큰화된 링크로 저장하고 다시 열 수 있습니다. 기본 설정은 다음과 같습니다.

- 세션당 `2`회 저장
- 재개 링크 유효기간 `6`시간

두 값 모두 환경 변수로 조정할 수 있습니다.

### 4. 평가 보고서 생성

인터뷰가 끝나면 DARA는 읽기 쉬운 전사를 구성하고, 이를 두 번째 모델 프롬프트로 보내 문서의 품질과 완성도를 평가합니다. 보고서는 UI로 스트리밍되며 이후 저장됩니다.

### 5. 보고서 내보내기

생성된 보고서는 다음 형식으로 다운로드할 수 있습니다.

- `PDF` Playwright + Chromium 렌더링
- `DOCX` `@turbodocx/html-to-docx`

## 기술 스택

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- OpenAI 호환 Chat Completions 지원
- PDF 생성을 위한 Playwright

## 시작하기

### 사전 요구 사항

- Node.js `20.x`
- Anthropic 또는 OpenAI 호환 엔드포인트용 API 키

### 로컬 설정

```bash
npm install
cp .env.example .env.local
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 여세요.

## 환경 변수 설정

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

선택 사항:

- `ANTHROPIC_BASE_URL` 호환 게이트웨이용

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL`에는 다음 둘 중 하나를 넣을 수 있습니다.

- `https://api.openai.com/v1` 같은 API 기본 URL
- `/chat/completions`로 끝나는 전체 엔드포인트

### 앱 및 세션 설정

주요 비모델 변수:

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## 스크립트

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## 보고서 내보내기 의존성

설치 중 Playwright 브라우저 바이너리 다운로드를 건너뛰었다면 Chromium을 수동으로 설치하세요.

```bash
npx playwright install chromium
```

## 프로젝트 구조

```text
app/         Next.js 앱 라우트와 API 엔드포인트
components/  인터뷰와 보고서 UI 컴포넌트
lib/         데이터베이스, 프롬프트, 전사, 내보내기, AI 유틸리티
prompts/     인터뷰 및 평가 시스템 프롬프트
data/        기본 SQLite 데이터베이스 위치
screenshots/ 문서용 이미지 자산
```

## 출력 품질에 대한 메모

DARA는 더 완전한 데이터셋 문서 작성을 도울 수 있지만, 생성된 결과물은 여전히 사람이 검토해야 합니다. 실제로는 다음을 유의해야 합니다.

- 인터뷰 품질은 설정한 모델에 따라 달라진다
- 평가 보고서의 신뢰성은 전사 내용과 프롬프트 설계에 달려 있다
- 민감하거나 규제 대상이거나 고위험인 데이터셋은 여전히 도메인 전문가가 필요하다

특히 사람 중심 데이터셋의 경우, DARA는 더 넓은 책임 있는 데이터 워크플로의 한 층으로 보는 것이 적절합니다.

## 참고문헌

이 프로젝트의 주요 방법론적 기반은 다음 논문입니다.

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. [arXiv](https://arxiv.org/abs/1803.09010) 및 [DOI](https://doi.org/10.48550/arXiv.1803.09010) 참조.

권장 BibTeX:

```bibtex
@article{gebru2021datasheets,
  title = {Datasheets for Datasets},
  author = {
    Gebru, Timnit and Morgenstern, Jamie and Vecchione, Briana and
    Vaughan, Jennifer Wortman and Wallach, Hanna and Daume III, Hal and
    Crawford, Kate
  },
  year = {2021},
  journal = {arXiv preprint arXiv:1803.09010},
  doi = {10.48550/arXiv.1803.09010}
}
```

연구나 교육에서 DARA를 사용한다면, 이 저장소와 기본 논문 *Datasheets for Datasets*를 함께 인용하는 것이 좋습니다.

## 라이선스

이 프로젝트는 [MIT License](./LICENSE)로 배포됩니다.
