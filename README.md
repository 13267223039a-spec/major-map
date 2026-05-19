# 专业能力地图静态网站

这是一个可直接部署到公网的纯静态网站版本，不依赖本地服务地址、本地磁盘路径或后端服务。

## 项目结构

```text
major-map/
├─ index.html
├─ css/
│  └─ style.css
├─ js/
│  └─ main.js
├─ data/
│  └─ majors/
│     ├─ index.json
│     └─ *.json
├─ assets/
│  └─ docs/
│     └─ *.docx
└─ README.md
```

## 本地预览

建议使用静态服务器预览，因为浏览器直接从磁盘打开页面时可能会拦截 `fetch` 加载 JSON。

```bash
npx serve .
```

然后打开命令行提示的网址。

## 部署到 Vercel

1. 把 `major-map` 目录上传到 GitHub 仓库，或在 Vercel 中直接导入这个目录所在仓库。
2. 在 Vercel 新建项目，选择该仓库。
3. 如果仓库根目录就是 `major-map`，保持默认 Root Directory。
4. 如果 `major-map` 是仓库里的子目录，在 Vercel 项目设置里把 Root Directory 设为 `major-map`。
5. Framework Preset 选择 `Other`。
6. Build Command 留空。
7. Output Directory 留空或填写 `.`。
8. 点击 Deploy。

## 部署到 GitHub Pages

1. 仓库根目录部署：把 `major-map` 里的文件放在仓库根目录，然后在 Settings → Pages 中选择 `main` 分支和 `/root`。
2. 子目录部署：如果保留 `major-map` 子目录，GitHub Pages 默认不能直接把任意子目录作为发布根目录，建议使用 GitHub Actions，或把内容移到仓库根目录。
3. 本项目使用 `./data/majors/*.json` 这类相对路径，可以兼容 GitHub Pages 的子路径部署。
4. Word 文件已使用英文文件名，下载链接由各专业 JSON 的 `wordFile` 字段维护。

## 功能说明

- JSON 数据通过相对路径 `./data/majors/index.json` 和 `./data/majors/*.json` 加载。
- 编辑内容保存在访问者浏览器的 `localStorage`，部署后仍然可用，但只对当前浏览器生效。
- Word 导出是直接下载静态 `.docx` 文件，不依赖本地服务。
