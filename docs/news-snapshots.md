# 新闻静态页维护

## 发布与更新

OpenClaw 仍然使用现有的文章 API。不要按中英文单篇调用部署钩子，也不需要单独的归档任务。

- Pages 项目 `jiazhuangai2vs`：根目录 `frontend`，构建命令 `npm run pages:build`，输出目录 `.vercel/output/static`。生产分支为 `main`。为兼容旧提交，线上命令在没有 `scripts/pages.mjs` 时执行旧构建。
- 独立的 `jiazhuangai-news-refresh` Worker 只有定时入口。每天北京时间 00:35、04:35、08:35、12:35、16:35、20:35，比较 D1 新闻及经验文档各自的数量、最新修改时间和已部署的 `/news-version.json`。匹配则跳过，不匹配才请求 Pages 的 `news-snapshot` 部署钩子。阅读计数不触发重建。按 31 天计算，最多 186 次定时构建，代码推送、预览和其他项目要另计。
- 新文章在静态构建前走原有实时路由，成功的匿名 HTML 可短时缓存 5 分钟。静态文章的编辑、下架及站点地图等下一次成功构建才同步，紧急更新应立即在 Pages 中重新部署最新的生产提交。不要把后台写入成功当成所有静态副本已撤下。
- `frontend/scripts/news.mjs` 按展示日期取所有公开新闻的索引，只有最近 4000 篇所在的分页取正文。列表不完整时构建失败，旧部署继续提供服务。经验文档单独分页导出，保留中英文、父子关系和排序；生成文档目录及正文静态 JSON，并对有效 slug 生成原文章详情静态 HTML。
- `frontend/scripts/pages.mjs` 将 Next 生成的正文放到原文章路径；最新且路径合规的文章优先使用 Pages 直接静态路由，保留其余规则给 Next 和公共资源。其他已生成的文章通过轻量入口读取静态文件。超过窗口的文章仍在 D1 和站点地图中，原链接不变。无数据库删除、无外部爬虫拦截。经验分享继续沿用 /experience?slug=... 与 /cn/experience?slug=...，优先读取 /experience-data/ 下的静态文件；新发布且未收录的显式 slug 回退原 API。编辑和删除仍在下一次成功构建后同步。
- 免费版超时或部署失败时检查 Pages 构建日志的 `Exported`、`Published` 和 `Output file count`。若生成耗时接近 20 分钟，降低 `frontend/scripts/routes.mjs` 的 `maxSnapshots`，不必删文章。达到 19500 个输出文件会停止发布。

## 验证与运维

- 本地：仓库根目录执行 `node --test frontend/scripts/news.test.mjs`。在 frontend 中执行 `npm run build` 检查常规 Next 构建；完整 Pages 构建使用 Linux 和已安装的锁定版本依赖，需要连接公开文章 API。生成的正文和索引不入库。
- 验证 `/cn`、`/cn/articles?category=test`、`/cn/experience`、`/admin` 及中英文详情。直出文章不执行 Pages Worker；归档静态文章有 `X-News-Source: archive`；未预生成的可缓存文章为 `live`。
- Git 自动部署只处理 Pages。修改定时任务后，需要从 `news-refresh` 目录单独部署该 Worker，保留 D1 绑定和 `DEPLOY_HOOK` 密钥（Pages 生产分支部署钩子 URL），不要在代码或日志中保存其内容。要暂停更新，禁用该 Worker 的 Cron Trigger 即可，不影响后台发文。
