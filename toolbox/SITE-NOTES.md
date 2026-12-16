# 官网页面与性能笔记

记录于 2026-12-15，官网 build `38aef754`，也就是 OpenAI 把 Chat 和 Work 合并成一个界面的第二天。

官网改版后，先用这份笔记对照“当时是什么样”，再去改 `site/` 里对应的适配文件。下面写的都在真实页面上观察过。没写到的不要猜，去页面上看。

## 页面结构

选择器都先限定在 `[data-app-shell-active-page="true"]` 里。官网会同时挂着首页、对话页和预览页，不限定就会选到看不见的那一个。

| 部位        | 怎么找                                                                                                                         | 适配文件                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| 输入框      | `form[data-composer-placement="home"]` 是首页，`="thread"` 是对话。编辑器 `[data-composer-markdown]`，是 ProseMirror           | `site/page.ts`                       |
| 模型按钮    | `button[data-composer-navigation-target="reasoning"]`                                                                          | `site/models/controller.ts`          |
| 轮次        | `[data-turn-key]`，值就是用户消息的 id                                                                                         | `site/page.ts`                       |
| 轮次状态    | `[data-talvt-turn-state]`，刚挂载时是占位的 `complete`，随后 `in_progress`，最后 `complete`                                    | `site/page.ts`、`site/sending.ts`    |
| 用户气泡    | `[data-user-message-bubble="true"]`                                                                                            | `site/page.ts`                       |
| 回复正文    | `[data-markdown-text-style="assistant-message"]`                                                                               | `site/page.ts`                       |
| 回复操作栏  | `.turn-action-controls`。发送时间在 React props `timestampTurns` 里，回复刚完成时晚几秒才写入                                  | `site/tools/reply-bar.ts`            |
| 滚动区      | `[data-app-action-timeline-scroll]`                                                                                            | `site/reading-position.ts`           |
| 标题栏      | `[data-app-shell-main-titlebar]`                                                                                               | `site/header.ts`                     |
| 侧栏        | 外壳 `[data-app-shell-sidebar-open]`，开关 `button[data-app-shell-sidebar-toggle]`，收起后是 `nav[data-app-navigation-rail]`   | `site/tools/sidebar.ts`              |
| Dot         | 路由 `/dots/…`。滚动区 `[data-role="messages-scroll"]`，消息 `article[data-message-id]`，自己发的带 `.self`。输入框没有 `form` | `site/page.ts`、`site/tools/dots.ts` |
| 生成的图片  | `[data-web-image-tile]`，文件编号在 React props 里，形如 `sediment://file_…`                                                   | `site/images/`                       |
| Sketch 画板 | `[role=dialog]` 里三层 canvas，弹窗用 CSS `translate` 居中                                                                     | `site/images/sketch-surface.ts`      |
| 生成的文件  | 卡片，回复完成时才挂载，自带下载按钮。官网自己等待并重试 15 秒                                                                 | 不需要适配                           |

React 内部数据一律经 `site/react.ts` 读取。官网的查询缓存经 `site/query-cache.ts` 读取，对话在 `['chatgpt-conversation', <id>]`。

## 模型

- 每个模型的 slug 以 `-wm` 结尾，例如 `gpt-6.3-astra-wm`。它不再代表 Work，普通对话也这样发送。
- 强度依次是 `min`、`standard`、`extended`、`xhigh`、`max`、`ultra`。界面上的 Light 就是 `min`，Pro 就是 `ultra`。Pro 不再是单独的模型。
- Fast 是服务档 `service_tier: 'fast'`，和强度是两回事。
- `getModelDisabledReason(slug)` 说明为什么不能选。加锁项目和共享项目里，`-wm` 模型都不可用。
- 临时对话（网址带 `temporary-chat=true`）用的是另一份旧目录，只有 6.2、6、5.6 的 Instant、Medium、High、Extra High 和 Pro，没有 Luna、Astra 等 `-wm` 模型，默认停在 Instant。停掉工具箱也一样（2026-12-16 实测）。
- 发送是 `POST /backend-api/f/conversation`，返回 SSE。输入过程中就会发 `/f/conversation/prepare`，那不代表发送。

## 排队和插话

**官网有排队，但只对 OpenAI 内部账号开放**，所以工具箱的队列还得留着。2026-12-15 读代码并在纯官网标签里实测：

- 输入框外层的 `queueId` 只在账号的 `is_openai_internal` 为真时才有值。没有它，`isQueueingEnabled` 就是 `false`。
- 快捷键设置里能看到 Queue prompt 和 Steer prompt，默认没有按键。按代码看，普通账号设了 Queue prompt 也没有队列可用，这一点没有实际设键试过。
- 官网的队列只收纯文字，不收附件和提及。
- 普通账号在回复途中按发送是插话：当前回复立刻停下，已经输出的内容会从页面上消失，改答新问题。

以后想确认官网有没有放开，看回复途中 `isQueueingEnabled` 是不是变成 `true`。放开后可以考虑删掉自己的队列。

Tab 归官网：输入框为空时，官网会显示灰色的建议问题，按 Tab 接受（General 设置里的 Show predictions）。工具箱不要拦 Tab。

## 滚动

发送一条消息后，官网从底部开始的滚动过程（逐帧录得，单位毫秒）：

1. 约 370，新问题的轮次挂载。
2. 约 560，底部加出占位空间。
3. 约 650 到 2500，平滑滚动，把新问题顶到离屏幕上沿约 84 到 101 像素处。中途会停顿，最长约 500。
4. 之后回复再长，官网也不再滚动。

阅读锁据此判断“到位”：连续 900 毫秒不动才算。见 `features/reading/follow-send.ts`。

**输入框变高变矮时，官网也会挪正文。** 读者停在底部时，草稿换行、发送后清空、加附件都会让输入框高度变化，官网随之滚动，免得盖住最后几行。阅读锁必须让开：以前它把正文拉回来，两边逐帧互拉，画面抖动，发送后的新问题偶尔也停低一截。见 `features/reading/draft-size.ts`。

切换对话时，官网分好几次恢复历史位置，没有可靠的“恢复完成”标志。所以阅读锁等读者动手之后才开始锁，不用定时器猜。

## 颜色

官网用变量上色，改变量就够了，不用认按钮的类名。

- 用户气泡：`--color-background-user-message`、`--color-text-user-message`。另有 `--user-message-background-luminance`，官网靠它算气泡里链接和文件名的深浅，改底色要一起改。
- 输入框右端的语音、发送、停止是同一组：`--color-background-composer-primary`、`--color-text-composer-primary`。
- Dot 的气泡：`--messaging-outgoing-background`、`--messaging-outgoing-foreground`，取自 Dot 自己的强调色（例如 `--color-chat-accent-slate`），发送键也用它。工具箱不改 Dot 的颜色。
- 选区：官网是 `--color-background-text-selection`（浅蓝，35% 透明），字改成 `--text-selection-color` 或正文色。Dot 的气泡是白字配强调色，选中后字变黑、底色几乎不变，看不出选了什么。
- 明暗主题看根元素的 `data-theme`，`color-scheme` 会跟着变，样式里可以直接用 `light-dark()`。

## 正文字体和公式

- 回复里的段落、列表和表格由带哈希的类直接指定 `font-family: var(--font-content)`，不继承外层。只给正文容器设 `font-family` 的话，只有标题、加粗和列表外的零散文字会变。要改正文字体，就在容器上改 `--font-content`。
- 正文容器里还设了 `font-synthesis: style small-caps`，没有粗体的字体不会被自动描粗。
- 公式是 KaTeX 0.16.45（版本号在样式 `.katex .katex-version::after` 里）。它的样式在页面出现公式时才加载，排在工具箱的样式后面，所以 `site/formula-style.ts` 把 `.katex` 写两遍来提高优先级。
- KaTeX 按自己字体的尺寸算好每个符号的位置，直接换字体会错位。工具箱的字体逐个字形贴合了这些尺寸，换上后整段回复的高度不变。
- 每个公式里还藏着一份浏览器原生的 MathML，给读屏软件用。试过直接显示它：双线体、粗体向量、删除线、方框都会丢，行列式的竖线不拉长，所以没有采用。
- 独立公式的外框 `[data-math-display="true"] .katex-display` 是 `overflow: auto hidden`，没留边距，右上角的指数会被切掉一点。公式手写体打开时顺便补上。

## 历史分页

- 打开对话只取最近 10 轮：`GET /backend-api/conversations/<id>?num_turns=10`。往上翻时用 `…/messages?before=<id>&num_turns=10`。工具箱把往上翻的这一种改成 20 轮。
- 早期内容补在前面，所以“离开头多远”会变，“离末尾多远”不变。任何要记住的位置都按离末尾的距离记。
- 虚拟列表只挂载屏幕附近的消息，没测量过的高度是官网估的，可能差出几屏。跳转时先估一个位置，再按目录顺序夹逼，见 `features/navigator/seek.ts`。
- 合并后新建的对话，官网没有“编辑消息”按钮。更早的对话和临时对话仍然有。
- 临时对话不存历史，读不到完整记录，编辑时不能先去核对父消息。官网自己能直接改，包括第一条（2026-12-16 实测）。

## 官网还没解决、由我们补上的

| 问题                                    | 处理                                  |
| --------------------------------------- | ------------------------------------- |
| 解锁加锁聊天后约 160 毫秒，又弹一次 PIN | `features/site-tools/locked-entry.ts` |
| 在加锁项目里按 ⌘⇧O 会跳到普通首页       | `features/input/locked-new-chat.ts`   |
| 全局搜索默认选 All，文档混进结果        | `features/site-tools/search.ts`       |
| Dot 的头像压在正文中间                  | `features/site-tools/dots.ts`         |
| 来源链接带 `utm_source=chatgpt.com`     | `features/site-tools/clean-links.ts`  |

官网已经做好、我们删掉的：输入法回车误开搜索结果、已发文字回填到新对话、听写时显示实时转录、精确定位、附件下载重试、生图进度估算。

## 性能

这里不记具体耗时。快慢受系统状态、缓存和其他标签页影响很大，单次测出来的数字说明不了优化有没有用，过后也没法比。要判断一处改动值不值得，看它有没有去掉多余的工作。

### 规则

1. **不要逼浏览器提前排版。** 读取 `clientHeight`、`getBoundingClientRect()`、`getClientRects()`、`scrollHeight` 会让浏览器当场排版整页。只想知道“看不看得见”，用 `checkVisibility()`。以前找侧栏开关、没打开的目录面板量高度，都犯过这个错。
2. **要量尺寸就放进 `requestAnimationFrame`，先量完再写。** 阅读锁每帧只量当前行和滚动区各一次。
3. **面板没打开就什么都不算。** 目录、设置、图片查看器都在打开时才建内容。
4. **流式输出时每秒有几十次 DOM 变化。** `MutationObserver` 的回调先判断和自己有没有关系，再合并到下一帧或定时器里处理。只看新插入的子树，不要重新扫描整页，参考 `features/site-tools/observe.ts`。
5. **观察范围越小越好。** 不要在整页上观察 `style` 或 `class`。需要时只盯住具体那个元素。
6. **滚出屏幕的内容交给浏览器跳过。** 工具卡片用 `content-visibility: auto`，并写明高度，滚动条才不会跳。
7. **监听都挂在 `FeatureContext.signal` 上。** 关闭功能时一起释放，不留下会把页面拉回去的旧回调。
8. **不为了拿数据而触发官网加载。** 例如完整历史查询能拿到生图提示词，但会让页面跳动，所以改从缓存和回复流里读。

### 怎么测

1. 用 Chrome DevTools 的性能轨迹录一次“刷新，然后发一条长回答”。超过 20 秒的轨迹有几百 MB，DevTools MCP 解析会超时，但文件已经存好，可以自己读。
2. 从 `ProfileChunk` 里累加采样时间，按 `callFrame.url` 区分。油猴脚本的网址是 `userscript.html`，行号和 `dist/toolbox.dev.user.js` 一致。
3. 一个函数“占用”很高，先看它是不是在读尺寸。那多半是浏览器排版的时间，不是函数自己慢。
4. 同一页面上其他油猴脚本的网址也是 `userscript.html`，要靠函数名和行号分辨。
5. 用轨迹找“哪个函数不该出现在这里”，不要拿两次的总耗时相减当成效果。

## 怎么对照纯官网

不确定一个问题是官网的还是我们的，就在开发标签里停掉工具箱再走一遍。用 DevTools 在页面脚本之前执行：

```js
window.__chatgptToolbox = { version: '5.0.1', native: true };
```

版本号要和 `package.json` 一致。工具箱看到同版本已在运行，就不会启动。
