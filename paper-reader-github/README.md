# Paper Reader — 像素桌宠学术助手

[English](#english) | [中文](#chinese)

---

<a id="english"></a>
## English

Paper Reader is a desktop academic research assistant with an interactive **pixel-art desktop pet** that lives on your screen. Search papers across multiple academic APIs, translate text, build a knowledge base, and take notes — all in a stylish floating panel that expands from the pet.

### Features

- **Pixel Desktop Pet** — A cute animated character that sits on your desktop, draggable, always-on-top
- **Multi-Source Paper Search** — Search across Semantic Scholar, arXiv, Crossref, and OpenAlex simultaneously
- **AI Translation** — Translate text using the DeepSeek API
- **Knowledge Base** — Save and organize papers you care about
- **Notes** — Write and manage research notes
- **Pet Character Replacement** — Generate custom pixel-art characters from images using AI
- **Clipboard Capture** — Automatically detects copied text and offers quick actions
- **System Tray** — Minimizes to tray, global hotkey `Ctrl+Shift+P` to toggle visibility

### Architecture

| Component | Stack |
|-----------|-------|
| **Frontend** | React 19 + TypeScript + Vite + Tailwind CSS |
| **Desktop Shell** | Electron (frameless transparent window) |
| **Desktop Pet (legacy)** | .NET 8 WPF + WebView2 |
| **State** | Zustand |
| **Database** | Dexie (IndexedDB) |
| **APIs** | Semantic Scholar, arXiv, Crossref, OpenAlex, DeepSeek |

The project has two runtime modes:
1. **Electron App** (`electron/` + `src/`) — The main application, packed as an NSIS installer
2. **WPF Pet App** (`pet/`) — A standalone .NET WPF executable that renders the pixel pet with embedded WebView2 panels

### Project Structure

```
paper-reader/
├── src/                    # React frontend source
│   ├── components/         # UI panels (Search, Translate, Settings, etc.)
│   ├── services/           # API clients & search engine
│   ├── stores/             # Zustand state management
│   └── hooks/              # Custom React hooks
├── electron/               # Electron main process & preload
├── pet/                    # .NET WPF desktop pet app
├── public/                 # Static assets
├── build/                  # Build resources (icons)
├── package.json            # Node dependencies & electron-builder config
└── vite.config.ts          # Vite bundler config
```

### Prerequisites

- **Node.js** >= 18
- **.NET 8 SDK** (for the WPF pet app only)
- **npm** (or pnpm/yarn)

### Quick Start (Electron)

```bash
# Install dependencies
npm install

# Development (Vite dev server only)
npm run dev

# Development (Electron + Vite)
npm run electron:dev

# Build installer
npm run electron:build
```

### Build the WPF Pet

```bat
cd pet
build.bat
```

Output: `pet\PaperReader.exe` (standalone single-file executable)

### Configuration

API keys are configured in the **Settings** panel within the app. Supported APIs:
- **DeepSeek API Key** — Required for translation and AI pet character generation
- Semantic Scholar, arXiv, Crossref, OpenAlex are free and require no keys

Electron mirror (for users in China): configure `.npmrc` with Chinese npm mirrors (pre-configured).

---

<a id="chinese"></a>
## 中文

Paper Reader 是一款桌面学术研究助手，带有一个可以常驻桌面的**像素风桌宠**。支持多平台文献检索、AI 翻译、知识库管理、笔记等功能，所有功能通过桌宠展开的悬浮面板操作。

### 功能特性

- **像素桌宠** — 可爱的像素角色常驻桌面，可自由拖拽，始终置顶
- **多源文献检索** — 同时搜索 Semantic Scholar、arXiv、Crossref、OpenAlex 四大论文数据库
- **AI 翻译** — 基于 DeepSeek API 的文本翻译
- **知识库** — 收藏和管理感兴趣的论文
- **笔记** — 撰写和管理研究笔记
- **桌宠替换** — 支持上传图片，AI 生成自定义像素角色
- **剪贴板捕获** — 自动检测复制的文本，提供快捷操作
- **系统托盘** — 最小化到托盘，全局快捷键 `Ctrl+Shift+P` 切换显示

### 技术架构

| 模块 | 技术栈 |
|------|--------|
| **前端** | React 19 + TypeScript + Vite + Tailwind CSS |
| **桌面壳** | Electron（无边框透明窗口） |
| **桌宠应用** | .NET 8 WPF + WebView2 |
| **状态管理** | Zustand |
| **数据存储** | Dexie（IndexedDB） |
| **接口** | Semantic Scholar、arXiv、Crossref、OpenAlex、DeepSeek |

项目有两种运行模式：
1. **Electron 应用** (`electron/` + `src/`) — 主程序，打包为 NSIS 安装包
2. **WPF 桌宠应用** (`pet/`) — 独立的 .NET WPF 可执行文件，渲染像素桌宠并嵌入 WebView2 面板

### 项目结构

```
paper-reader/
├── src/                    # React 前端源码
│   ├── components/         # UI 面板（搜索、翻译、设置等）
│   ├── services/           # API 客户端与搜索引擎
│   ├── stores/             # Zustand 状态管理
│   └── hooks/              # 自定义 React Hooks
├── electron/               # Electron 主进程与预加载
├── pet/                    # .NET WPF 桌宠应用
├── public/                 # 静态资源
├── build/                  # 构建资源（图标）
├── package.json            # Node 依赖与 electron-builder 配置
└── vite.config.ts          # Vite 打包配置
```

### 环境要求

- **Node.js** >= 18
- **.NET 8 SDK**（仅 WPF 桌宠应用需要）
- **npm**（或 pnpm/yarn）

### 快速开始（Electron）

```bash
# 安装依赖
npm install

# 开发模式（仅 Vite 前端）
npm run dev

# 开发模式（Electron + Vite 联调）
npm run electron:dev

# 打包安装包
npm run electron:build
```

### 构建 WPF 桌宠

```bat
cd pet
build.bat
```

输出文件：`pet\PaperReader.exe`（独立单文件，无需安装 .NET 运行时）

### 配置说明

在应用内的**设置**面板中配置 API 密钥：
- **DeepSeek API Key** — 翻译和 AI 角色生成功能需要
- Semantic Scholar、arXiv、Crossref、OpenAlex 为免费接口，无需密钥

Electron 镜像（国内用户）：已在 `.npmrc` 中预配置了国内 npm 镜像源。

---
