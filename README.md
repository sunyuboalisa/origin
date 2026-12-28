# 原点 · 个人工作台

用 Next.js 和 TypeScript 构建的中文个人工作台，结合 PARA 分类和每日任务管理。

- 在工作台查看今日任务，按标签、领域和进度筛选项目。
- 在项目内编辑 Markdown README，使用分屏预览、代码高亮、公式和表格。
- 按文件夹管理资料，记录进展、决策和下一步行动。
- 通过收件箱、项目、领域、资源和归档整理内容，支持全局搜索和主题切换。

## 本地开发

推荐使用 Node.js 22 和 npm。

```sh
npm ci
npm run typecheck
npm run dev
```

打开 [本地工作台](http://localhost:3000)。首次访问时工作台为空。

## 生产运行

```sh
npm run build
npm start
```

## 数据存储

项目、任务和笔记保存在 localStorage，上传的文件保存在 IndexedDB。数据仅属于当前浏览器及站点地址，不会随 Git 仓库同步。更换浏览器、域名或端口会使用独立的存储空间。清除站点数据前，请导出重要文档并备份原始文件。

## 桌面版

在 [GitHub Releases](https://github.com/sunyuboalisa/origin/releases/latest) 下载 Windows x64 安装程序、Linux x64 AppImage 或 deb、macOS 通用 DMG。桌面版独立保存本机数据，不自动导入浏览器记录。首版没有 Windows 商业签名和 Apple 公证，请核对发布页的 SHA256SUMS.txt。

启动后自动检查更新，也可使用「原点 → 检查更新」。Windows 和 AppImage 版经过确认后下载、重启安装。macOS 和 deb 版提示前往发布页下载。

### 开发与发布

使用 Node.js 24。在仓库根目录运行以下命令，生成当前系统的安装包。

```sh
npm ci
cd desktop
npm ci
cd ..
npm run desktop:pack
```

桌面版使用静态导出，产物位于 release/。发布时同步更新根目录和 desktop 下的 package.json 及锁文件，在对应提交上推送 vX.Y.Z 标签。GitHub Actions 收齐三个平台的构建后发布安装包、更新清单和校验文件。私有资料请保留在本机，勿写入源码。
