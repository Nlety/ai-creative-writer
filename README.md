# AI 创意写作 (AI Creative Writer)

本项目由阿里云ESA提供加速、计算和保护

<img src="https://img.alicdn.com/imgextra/i3/O1CN01H1UU3i1Cti9lYtFrs_!!6000000000139-2-tps-7534-844.png" width="50%" />

---

## 项目简介

AI 创意写作是一款文学创作助手，能够帮助用户创作故事、诗歌、文案等各类文字内容。

## 核心功能

- ✍️ **故事生成** - AI 创作故事/小说
- 🎭 **风格模仿** - 模仿特定写作风格
- 📜 **诗歌创作** - 生成诗词/歌词
- 💡 **灵感激发** - 创意主题推荐
- 📖 **作品集** - 保存个人作品

## 创作类型

📖 故事 | 🎭 诗歌 | 📝 文章 | 💡 文案 | 🎵 歌词

## 写作风格

幽默诙谐 | 浪漫唯美 | 悬疑刺激 | 科幻未来 | 古典雅致 | 简约现代

## 技术栈

- HTML5 + Tailwind CSS
- 原生 JavaScript
- OpenAI API
- 阿里云 ESA EdgeKV

## 本地运行

```
file:///d:/WorkSpace/Nodejs/esa-pages/ai-creative-writer/index.html
```

## 部署到 ESA

1. 创建 EdgeKV Namespace: `ai_writer`
2. 上传边缘函数和静态资源
3. 配置路由规则

## 项目结构

```
ai-creative-writer/
├── index.html
├── esa.jsonc
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── aiService.js
│   ├── storageService.js
│   └── app.js
└── edge-functions/
    └── writer-storage.js
```
