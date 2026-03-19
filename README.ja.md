# DARA

言語: [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA は、研究およびオープンソース利用を意識して設計されたデータセット文書化アプリケーションで、Next.js を用いて構築されています。対話型インタビューを通じてデータセット作成者を支援し、*Datasheets for Datasets* の 7 つの観点に沿って情報を整理し、レビュー可能な評価レポートを PDF または Word として書き出せます。

![DARA のランディングページ](./screenshots/landing-current.png)

## 概要

DARA は、データセット文書化を静的なフォームとして扱うのではなく、LLM 支援のインタビューフローとして設計されています。利用者が次の点を説明できるよう支援します。

- データセットを作成した理由
- データセットに何が含まれているか
- データがどのように収集・処理されたか
- どのような用途に適し、どのような用途に適さないか
- データセットがどのように配布・保守されるか

現在の実装には次が含まれます。

- 構造化質問と自由記述を組み合わせたインタビュー UI
- ローカル SQLite によるセッション永続化
- 文字起こしを文章化されたレポートへ変換する第二段階の評価
- PDF および `.docx` エクスポート
- 未完了セッション向けの保存・再開リンク

## 方法論上の位置づけ

DARA は Timnit Gebru らによる *Datasheets for Datasets* に明確に基づいています。目的は判断そのものを自動化することではなく、より軽量で会話的なインターフェースを通じて、内省的な文書化作業を支援することです。

したがって、DARA は文書化支援として理解されるべきであり、次の代替ではありません。

- 倫理審査
- 法務レビュー
- バイアスや頑健性の検証
- 学際的な助言
- 継続的なデータセットガバナンス

この点は重要です。DARA によって良い datasheet やレポートが作成されたとしても、それだけでデータセットの安全性、公平性、配備適合性が保証されるわけではありません。

## アプリが行うこと

### 1. ガイド付きインタビューを開始する

各セッションは初期質問から始まり、その後 AI インタビューが以下を組み合わせながら進行します。

- 選択式の構造化質問
- 自由入力による補足回答
- データセットのライフサイクルに沿った段階的な追質問

### 2. セッションをローカル保存する

デフォルトでは DARA は `better-sqlite3` を使用し、`./data/dara.db` に書き込みます。保存される主なテーブルは次のとおりです。

- `sessions`
- `messages`
- `reports`

### 3. 保存と再開をサポートする

インタビューセッションはトークン付きリンクで保存・再開できます。デフォルト設定では次を許可します。

- 1 セッションあたり `2` 回の保存
- 再開リンクの有効期間 `6` 時間

いずれも環境変数で変更できます。

### 4. 評価レポートを生成する

インタビュー完了後、DARA は可読なトランスクリプトを構築し、第二のモデルプロンプトに渡して品質と網羅性を評価します。レポートは UI にストリーミング表示され、その後保存されます。

### 5. レポートをエクスポートする

生成されたレポートは次の形式でダウンロードできます。

- `PDF` Playwright + Chromium レンダリング
- `DOCX` `@turbodocx/html-to-docx`

## 技術スタック

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- OpenAI 互換 Chat Completions 対応
- PDF 生成用 Playwright

## はじめ方

### 前提条件

- Node.js `20.x`
- Anthropic または OpenAI 互換エンドポイントの API キー

### ローカルセットアップ

```bash
npm install
cp .env.example .env.local
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開いてください。

## 環境変数設定

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

任意:

- `ANTHROPIC_BASE_URL` 互換ゲートウェイ用

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL` には次のいずれかを指定できます。

- `https://api.openai.com/v1` のような API ベース URL
- `/chat/completions` で終わる完全なエンドポイント

### アプリとセッション設定

主な非モデル変数:

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## スクリプト

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## レポート出力の依存関係

インストール時に Playwright のブラウザバイナリ取得を省略した場合は、Chromium を手動でインストールしてください。

```bash
npx playwright install chromium
```

## プロジェクト構成

```text
app/         Next.js のアプリルートと API
components/  インタビューとレポート UI コンポーネント
lib/         データベース、プロンプト、転記、出力、AI ユーティリティ
prompts/     インタビューおよび評価用システムプロンプト
data/        デフォルトの SQLite 保存先
screenshots/ ドキュメント用画像
```

## 出力品質に関する注意

DARA はより完全なデータセット文書化を支援できますが、生成物には人手によるレビューが必要です。実運用では次に注意してください。

- インタビュー品質は設定したモデルに依存する
- 評価レポートの信頼性はトランスクリプトとプロンプト設計に依存する
- 機微性が高い、規制対象、高リスクのデータセットでは引き続き専門家が必要である

特に人に関するデータセットでは、DARA はより広い責任あるデータワークフローの一層として扱うべきです。

## 参考文献

本プロジェクトの方法論的基盤は次の文献です。

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. [arXiv](https://arxiv.org/abs/1803.09010) および [DOI](https://doi.org/10.48550/arXiv.1803.09010) を参照してください。

推奨 BibTeX:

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

研究や教育で DARA を利用する場合は、このリポジトリと基礎論文 *Datasheets for Datasets* の両方を引用するのが適切です。

## ライセンス

このプロジェクトは [MIT License](./LICENSE) で公開されています。
