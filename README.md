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
