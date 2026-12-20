# 喜人奇妙夜·追更站

一个追踪《喜人奇妙夜3》最新动态的静态网站，内容与模板分离，更新时只需改 `data.json`。

- 线上地址：https://xiren.iemma.cn/ （GitHub Pages，仓库 `xinyche/xiren-tracker`，`master` 分支根目录直接发布）
- 更新到线上：改完文件后 `git add -A && git commit -m "..." && git push`，约 30 秒～1 分钟自动生效
- `CNAME` 文件内容为 `xiren.iemma.cn`；阿里云 DNS 需存在记录：`CNAME xiren → xinyche.github.io`

## 本地预览

```bash
cd xiren-tracker
python3 -m http.server 8765
# 浏览器打开 http://127.0.0.1:8765
```

> 必须通过本地服务器打开，直接双击 `index.html` 会因跨域限制无法读取 `data.json`。

## 文件说明

| 文件 | 作用 |
|---|---|
| `index.html` | 页面结构与样式（CSS 内联） |
| `core.js` | 数据加载、Hero、倒计时、周历、赛程渲染 |
| `app.js` | 图鉴、衍生、周边、动态、线下、荣誉堂渲染 + 交互 |
| `data.json` | **所有内容**，更新网站只改这个文件 |
| `assets/poster.jpg` | 首页 Hero 区的官方宣传海报（图源：腾讯视频） |

## 如何更新内容

每次打开或刷新页面都会重新拉取 `data.json?t=时间戳`（不缓存），无需任何手动刷新按钮。

数据时效处理：页面用访客打开当天的日期与 `meta.lastUpdated` 对比；若数据已过期，顶部会出现提示条，倒计时/日历/赛程/「即将到来」/开售倒计时也会标注数据截至日期，不会把旧数据当成当天状态展示。

### 新一期播出后（录赛果）

在 `episodes` 数组里找到对应的 upcoming 期，填入 `works`，并把 `status: "upcoming"` 删掉：

```json
{
  "id": 3, "title": "第三期", "stage": "第二赛段",
  "airDates": ["2026-12-25", "2026-12-26"],
  "summary": "……",
  "works": [
    { "title": "作品名", "team": "小队名", "members": "成员", "votes": 9500, "rank": 1, "result": "晋级", "note": "一句话点评" }
  ]
}
```

然后：
- `meta.lastUpdated` 改为今天
- `meta.episodesAired` +1（可选，前端会自动算）
- 在 `news` 数组顶部加一条动态
- `upcoming` 里删掉已过期的，加上新一期的日期

### 有新活动 / 周边 / 官宣

- `news` 加一条（`tag` 可用：赛果 / 活动 / 周边 / 衍生 / 官宣 / 热度 / 线下）
- `upcoming` 加一条带 ISO 时间的记录，首页倒计时会自动指向最近的那个
- 周边 → `merchandise.items`（**只收录官方旗舰店 / 官方 IP / 节目官方微博发布的周边**，非官方或个人周边不收录）；`merchandise.note` 为收录口径说明；线下 → `offline`；线上互动 → `onlineActivities`

### 赛段推进

- `show.rules` 里把当前赛段 `status` 改为 `"done"`，下一个改为 `"now"`
- `meta.currentStage` 同步改

### 自动更新

已配置定时任务：**每周六 13:00** 自动检查本周赛果与动态 → 有变化则更新 `data.json` → 校验 JSON → `git add data.json` + `commit` + `git push origin master` → 等待约 1 分钟并核对 `https://xiren.iemma.cn/data.json` 与本地一致；无变化则不提交、不推送。

- 如果某周六没跑成（电脑没开等），在对话里说一句「更新一下网站」即可手动按同一流程执行
- 运行记录写入 `meta.changelog`（保留最近 8 条，仅有实质变化时记录），页面「最新动态」区块右侧会显示最近 5 条

> 任务在本机 WorkBuddy 中执行，需要 MacBook 开机且 WorkBuddy 运行。错过的日子会在下次开机运行时自动补上。

赛果写入规则：正片已播 + 至少 2 个独立来源数字一致；自媒体/路透信息只进 `news` 且标「待确认」。
任务有效期至 2027-03-07（覆盖全季 + 收官后一周）。

## 栏目结构

1. **首页 Hero** — 实时倒计时 + 4 张数据卡
2. **一周追综日历** — 周一到周日全部内容 + 会员权益
3. **赛程赛果** — 赛段进度条 + 每期作品票数表
4. **喜人图鉴** — 20 组小队（可筛选）+ 8 个小团 + 后援团
5. **衍生内容** — 衍生综艺 / 衍生剧集 / 晚会
6. **周边发布** — 旗舰店开售倒计时 + 联名
7. **最新动态** — 时间轴 + 即将到来
8. **线下活动与互动** — 观众招募、巡演、微博话题
9. **往季荣誉堂** — 前两季冠军与荣誉

## 数据来源

节目官方微博、东七门公众号、百度百科、澎湃/新浪/腾讯新闻等公开报道。本站为粉丝整理的非官方站点。
