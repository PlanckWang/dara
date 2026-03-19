# DARA

语言版本：[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA 是一个面向研究与开源实践的数据集文档化应用，基于 Next.js 构建。它通过对话式访谈引导数据集创建者梳理数据集信息，并按照 *Datasheets for Datasets* 的七个部分组织内容，最终生成可审阅、可导出的评估报告。

![DARA 首页](./screenshots/landing-current.png)

## 项目简介

DARA 不把数据集文档写作当成静态表单，而是把它设计成一个逐步展开的访谈过程，帮助使用者说明：

- 为什么要创建这个数据集
- 数据集里具体包含什么
- 数据是如何采集与处理的
- 适合和不适合哪些使用场景
- 数据集如何分发、更新与维护

当前实现主要包括：

- 结构化问题与自由文本结合的访谈界面
- 基于本地 SQLite 的会话持久化
- 对访谈记录进行第二轮评估并生成书面报告
- `PDF` 与 `.docx` 导出
- 支持中途保存和恢复的会话链接

## 方法论定位

DARA 明确借鉴了 Timnit Gebru 等人的 *Datasheets for Datasets*。它的目标不是“自动替代”数据集文档工作，而是用更轻量、可交互的方式支持文档撰写中的反思过程。

因此，DARA 更适合作为一种文档辅助工具，而不是以下工作的替代品：

- 伦理审查
- 法律与合规审查
- 偏差、公平性与稳健性测试
- 跨学科咨询
- 持续的数据治理

这一点非常重要。即使 DARA 生成的文档或报告写得完整，也并不自动意味着该数据集就是安全、公平或适合部署的。

## 项目能做什么

### 1. 发起引导式访谈

每个会话都会从预设的起始问题开始，再由 AI 继续推进访谈流程，混合使用：

- 结构化选择题
- 自定义自由输入
- 围绕数据集生命周期逐步展开的追问

### 2. 在本地保存会话

默认情况下，DARA 使用 `better-sqlite3`，并将数据写入 `./data/dara.db`。目前保存的核心表包括：

- `sessions`
- `messages`
- `reports`

### 3. 支持保存与恢复

未完成的访谈可以生成恢复链接。默认配置下：

- 每个会话最多保存 `2` 次
- 恢复链接默认有效期为 `6` 小时

这两个值都可以通过环境变量调整。

### 4. 生成评估报告

当访谈结束后，DARA 会先整理出可读转录，再调用第二套评估提示词，对文档完整性、质量和潜在风险进行分析，并把结果流式呈现在报告页面中。

### 5. 导出报告

生成后的报告支持导出为：

- `PDF`，通过 Playwright + Chromium 渲染
- `DOCX`，通过 `@turbodocx/html-to-docx` 生成

## 技术栈

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- OpenAI-compatible Chat Completions 接口支持
- Playwright 用于 PDF 导出

## 快速开始

### 前置要求

- Node.js `20.x`
- Anthropic 或 OpenAI-compatible 接口的可用 API Key

### 本地运行

```bash
npm install
cp .env.example .env.local
npm run dev
```

然后在浏览器中打开 [http://localhost:3000](http://localhost:3000)。

## 环境变量配置

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

可选项：

- `ANTHROPIC_BASE_URL`，用于兼容网关或代理服务

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL` 支持两种形式：

- API 基础地址，例如 `https://api.openai.com/v1`
- 完整的 `/chat/completions` 终端地址

### 应用与会话配置

几个关键的非模型变量：

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## 可用脚本

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## 报告导出依赖

如果安装依赖时跳过了 Playwright 浏览器下载，需要额外安装 Chromium：

```bash
npx playwright install chromium
```

## 项目结构

```text
app/         Next.js 页面与 API 路由
components/  访谈与报告相关 UI 组件
lib/         数据库、提示词、转录、导出与模型接入逻辑
prompts/     访谈与评估系统提示词
data/        默认 SQLite 数据库目录
screenshots/ 文档截图资源
```

## 关于输出质量

DARA 能帮助团队更系统地生成数据集文档，但所有产出都仍然需要人工复核。实际使用中需要注意：

- 访谈质量受所配置模型能力影响
- 评估报告的可靠性依赖于转录内容和提示词设计
- 涉及敏感、受监管或高风险场景的数据集，仍然需要领域专家参与

尤其是涉及人的数据时，DARA 更适合作为负责任数据工作流中的一层，而不是完整解决方案。

## 参考文献

本项目在方法论上主要参考：

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. 可见 [arXiv](https://arxiv.org/abs/1803.09010) 与 [DOI](https://doi.org/10.48550/arXiv.1803.09010)。

建议使用如下 BibTeX：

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

如果你准备将 DARA 用于论文、课程或研究展示，建议同时引用本仓库和 *Datasheets for Datasets* 这篇基础文献。

## 许可证

本项目采用 [MIT License](./LICENSE) 开源发布。
