// ==UserScript==
// @name         ChatGPT 工具箱
// @namespace    local.gptweb.toolbox.rewrite
// @version      5.1.1
// @description  ChatGPT 网页工具箱，支持从 X 拖入公开图片。
// @description:en  Message queue, model shortcuts, reading lock and more for ChatGPT.
// @match        https://chatgpt.com/*
// @match        https://x.com/*
// @match        https://www.youtube.com/embed/*
// @match        https://www.youtube-nocookie.com/embed/*
// @run-at       document-start
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_openInTab
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_xmlhttpRequest
// @connect      pbs.twimg.com
// ==/UserScript==
"use strict";
(() => {
  // core/en.ts
  var EN = {
    分支地址不属于当前站点: "The branch address is not on this site",
    浏览器未能打开新标签: "The browser could not open a new tab",
    "设置值不能保存为 JSON": "This setting cannot be saved as JSON",
    "请直接拖入 X 的公开图片": "Drag a public image straight from X",
    "油猴尚未提供 X 图片读取权限": "Tampermonkey has not granted access to X images",
    已取消读取图片: "Image loading was cancelled",
    图片地址发生重定向: "The image address redirected",
    图片服务器没有返回可用图片: "The image server did not return a usable image",
    "无法读取 X 的公开图片": "Could not load this public image from X",
    "读取 X 图片超时": "Loading the X image timed out",
    "重复的工具箱功能编号：{0}": "Duplicate toolbox feature ID: {0}",
    读取功能设置: "Read feature settings",
    保存功能开关: "Save feature switch",
    "保存功能开关失败，请查看诊断。": "Could not save the switch. See Diagnostics.",
    "请先开启「{0}」。": "Turn on “{0}” first.",
    "「{0}」未完成，详见诊断。": "“{0}” did not finish. See Diagnostics.",
    功能清理: "Feature cleanup",
    设置变更: "Setting change",
    启动: "Start",
    "{0}：已开启 → 关闭": "{0}: on → turn off",
    "{0}：已关闭 → 开启": "{0}: off → turn on",
    "工具箱设置与诊断…": "Toolbox settings and diagnostics…",
    更新面板: "Update panel",
    资源清理: "Resource cleanup",
    设置监听: "Settings listener",
    开发: "dev",
    设置编辑: "Settings editor",
    油猴菜单: "Tampermonkey menu",
    网页图片附件: "Web image attachment",
    "对话或输入框已切换，请在目标输入框重新拖入图片": "The chat or message box changed. Drag the image into the message box you want again",
    "原生照片入口已收到图片 · {0}": "The site’s photo input received the image · {0}",
    读取图片时发生错误: "Something went wrong while loading the image",
    "图片未加入附件。{0}": "The image was not attached. {0}",
    "等待把网页图片放入输入框 · {0}": "Waiting for a web image to be dropped into the message box · {0}",
    网页图片拖入附件: "Drag web images in as attachments",
    "把网页上的图片拖进 Chat 输入框预览，草稿准备好后手动发送。": "Drag an image from a web page into the chat message box to preview it, then send it yourself when your draft is ready.",
    "图片来源未允许公开读取，或网络连接失败。": "The image source does not allow public access, or the connection failed.",
    "无法读取这张 X 图片。请确认图片可公开访问及油猴的图片域名权限。": "Could not load this X image. Check that it is public and that Tampermonkey may access the image domain.",
    "图片读取失败（HTTP {0}）。": "Could not load the image (HTTP {0}).",
    "图片地址发生了跳转。": "The image address redirected.",
    "图片下载未完成。": "The image did not finish downloading.",
    网页图片: "web-image",
    "需要可以公开读取的 HTTPS 图片地址。": "A public HTTPS image address is required.",
    "读取到的内容不是支持的 JPG、PNG、GIF 或 WebP 图片。": "The content is not a supported JPG, PNG, GIF or WebP image.",
    "图片内容与服务器标注的文件类型不一致。": "The image does not match the file type reported by the server.",
    图片查看器: "Image viewer",
    "上一张（←）": "Previous (←)",
    "下一张（→）": "Next (→)",
    "关闭（Esc）": "Close (Esc)",
    "缩小（−）": "Zoom out (−)",
    "适应窗口（0）": "Fit to window (0)",
    "放大（+）": "Zoom in (+)",
    放大图片: "Zoom in",
    缩小图片: "Zoom out",
    图片复位: "Reset image",
    图片向左平移: "Pan left",
    图片向右平移: "Pan right",
    图片向上平移: "Pan up",
    图片向下平移: "Pan down",
    生图提示词: "Image prompt",
    复制: "Copy",
    已复制: "Copied",
    复制失败: "Copy failed",
    "生成的图片下面可以展开官网实际使用的提示词，并能复制。": "Shows the prompt ChatGPT actually used below each generated image, ready to copy.",
    "已从官网的对话数据里取到提示词。": "Found the prompt in the conversation data.",
    "打开含有生成图片的对话后可检验。": "Open a chat with a generated image to check this.",
    "Sketch 绘图全屏": "Full-window Sketch",
    "官网 Sketch 画板的关闭键旁边多一个按钮，让画板铺满窗口。按 Esc 先还原，再按才关闭。": "Adds a button next to the close button in Sketch that makes the canvas fill the window. Press Esc once to restore it and again to close.",
    "打开官网 Sketch 后可检验。": "Open Sketch to check this.",
    "还原画板（Esc）": "Restore canvas (Esc)",
    画板铺满窗口: "Fill the window",
    "已在官网 Sketch 画板上加入铺满按钮。": "Added the fill button to the Sketch canvas.",
    "图片地址已失效或暂时无法读取。": "This image address has expired or cannot be loaded right now.",
    "正文图片地址未能加载，请检查 site/images/photos.ts 的图片来源。": "The image in the chat did not load. Check the image source in site/images/photos.ts.",
    "正在载入图片…": "Loading image…",
    "原图已载入，可使用滚轮、拖动和键盘查看。": "The full image is loaded. Use the wheel, drag or keyboard to look around.",
    全屏查看图片: "View image full screen",
    "鼠标移到对话里的图片上，右上角出现全屏查看按钮，可以缩放、拖动和翻看本页其他图片。点图片本身仍打开官网的编辑界面。": "Hover over an image in the chat to show a full-screen button at its top right. Zoom, pan and browse the other images on the page. Clicking the image itself still opens ChatGPT’s editor.",
    查看本页图片: "View images on this page",
    "打开正文中的图片后可检验查看器。": "Open an image in the chat to check the viewer.",
    "当前可见对话中没有找到正文图片。": "No images found in the visible chat.",
    "当前可见页未匹配到对应正文图片，识别入口在 site/images/photos.ts。": "No matching image on the visible page. Images are detected in site/images/photos.ts.",
    "首页已经有草稿，复制的提示词仍可从剪贴板粘贴": "The home page already has a draft. You can still paste the copied prompt",
    "官网输入框未接收草稿，可以手动粘贴": "The message box did not accept the draft. You can paste it yourself",
    用这条发起新对话: "Start a new chat with this",
    "当前还有草稿或附件，先处理后再打开新对话": "You still have a draft or attachment. Deal with it before opening a new chat",
    复制提示词: "Copy prompt",
    无法暂存草稿: "Could not store the draft",
    "无法暂存这份草稿，复制的提示词仍在剪贴板": "Could not store this draft. The copied prompt is still on your clipboard",
    "输入、快捷键和 Prompt": "Typing, shortcuts and prompts",
    "发送和换行、自定义翻译、复制提示词开新对话。": "Sending and new lines, your own translation prompts, and starting a new chat from a copied prompt.",
    "快捷键设置…": "Keyboard shortcuts…",
    应用官网快捷键预设: "Apply the ChatGPT shortcut preset",
    撤销上次官网预设: "Undo the last ChatGPT preset",
    官网快捷键账户: "ChatGPT shortcut account",
    "保存的撤销清单无法核对，已保留供恢复": "The saved undo list could not be verified. It has been kept for recovery",
    "请清空官网快捷键搜索并结束录制，待完整设置列表出现后再试": "Clear the shortcut search and stop recording, then try again once the full list appears",
    官网尚未显示可核对的完整快捷键列表: "ChatGPT is not showing a complete shortcut list yet",
    "，另有 {0} 项无法安全核对": "; {0} more could not be checked safely",
    "当前没有可撤销的官网绑定{0}": "There are no ChatGPT shortcuts to undo{0}",
    "官网可编辑的绑定已经符合预设{0}": "The editable ChatGPT shortcuts already match the preset{0}",
    恢复此次预设前保存的组合: "Restore the shortcuts saved before this preset",
    "启用聚焦输入框、新建对话、普通发送，并停用其余可编辑组合": "Turn on focus message box, new chat and send, and turn off the other editable shortcuts",
    "{0}。本次修改 {1} 项{2}。继续吗？": "{0}. This changes {1} shortcuts{2}. Continue?",
    "当前账号、搜索条件或功能状态已变化": "The account, search or feature state has changed",
    "确认期间官网绑定发生变化，请重新核对": "A ChatGPT shortcut changed while you were confirming. Check again",
    "已更新 {0} 项官网快捷键{1}": "Updated {0} ChatGPT shortcuts{1}",
    "当前账号身份尚未核实，暂缓修改官网快捷键": "Your account has not been confirmed yet, so ChatGPT shortcuts were not changed",
    另一个标签页正在修改同账号快捷键: "Another tab is changing shortcuts for this account",
    官网快捷键: "ChatGPT shortcuts",
    官网录制失败: "Recording in ChatGPT failed",
    "官网快捷键更改已中止。回到原账号的完整快捷键页可以撤销已更改的组合": "Changing ChatGPT shortcuts was stopped. Open the full shortcut page on the original account to undo what was changed",
    翻译成中文: "Translate to Chinese",
    翻译成德语: "Translate to German",
    翻译成英文: "Translate to English",
    啥意思: "What does this mean?",
    "{0}并发送": "Send with “{0}”",
    "{0}的 Prompt": "Prompt for “{0}”",
    "原样加在草稿开头，可以包含换行和代码。": "Added as is to the start of your draft. Line breaks and code are fine.",
    "Dots 发送": "Send in Dots",
    "草稿或附件有变化，请检查后手动发送": "The draft or attachments changed. Check them and send it yourself",
    "请检查带有 Prompt 的草稿后手动发送": "Check the draft with the added prompt, then send it yourself",
    "附件还未就绪，翻译提示词和草稿已保留，请手动发送": "The attachment is not ready. The prompt and draft are kept, so send them yourself",
    "请先填写这个快捷键的 Prompt": "Fill in the prompt for this shortcut first",
    "草稿含有特殊内容，请检查后手动发送": "The draft has special content. Check it and send it yourself",
    "官网输入框未接受 Prompt，草稿仍可继续编辑": "The message box did not accept the prompt. You can keep editing your draft",
    "还没读到当前档位，请在有输入框的页面再试": "The current level could not be read. Try again on a page with a message box",
    "新对话默认使用 {0}": "New chats now start with {0}",
    新对话改用官网默认档位: "New chats now use ChatGPT’s own default",
    "官网已确认 {0} · site/models/levels.ts": "ChatGPT confirmed {0} · site/models/levels.ts",
    "官网没有确认 {0} · site/models/levels.ts": "ChatGPT did not confirm {0} · site/models/levels.ts",
    "保持纯 Instant": "Keep plain Instant",
    新对话默认档位: "Default for new chats",
    "官网没有切换到 {0}，请在模型菜单里选择": "ChatGPT did not switch to {0}. Choose it in the model menu",
    模型切换: "Model switching",
    "官网已确认 {0}": "ChatGPT confirmed {0}",
    "官网没有确认 {0}": "ChatGPT did not confirm {0}",
    "官网在这个项目里不提供 {0}": "{0} is not available in this project",
    "官网的临时对话不提供 {0}，可以用升降档快捷键换档": "{0} is not available in temporary chats. Use the level up and down shortcuts instead",
    "当前模型没有可调的档位，请从模型菜单选": "The current model has no levels to change. Choose one in the model menu",
    "已经是最高档，Pro 请从模型菜单选": "Already at the highest level. Choose Pro in the model menu",
    已经是最低档: "Already at the lowest level",
    模型快捷键与默认档位: "Model shortcuts and default level",
    "新对话默认使用 6.3 Astra Medium 加 Fast，加锁和临时聊天用不了新模型，默认 6.2 Instant。快捷键升降档或直接选档，不会误入 Pro。": "New chats start with 6.3 Astra Medium and Fast. Locked and temporary chats cannot use the newer models, so they start with 6.2 Instant. Shortcuts move up or down a level or pick one directly, and never switch to Pro by accident.",
    把当前档位设为新对话默认: "Use the current level for new chats",
    新对话使用官网默认档位: "Use ChatGPT’s default for new chats",
    模型降一档: "One level down",
    "模型升一档（不会升到 Pro）": "One level up (never Pro)",
    "选择 {0}": "Choose {0}",
    回到刚才读到的位置: "Back to where you were reading",
    轮次导航: "Chat outline",
    "点击展开；Esc 收起": "Click to open, Esc to close",
    返回: "Back",
    上下文导航: "Chat outline",
    载入完整目录: "Load full outline",
    收起上下文导航: "Close outline",
    筛选条目: "Filter",
    跳到第一项: "Jump to first",
    上一项: "Previous",
    下一项: "Next",
    跳到最后一项: "Jump to last",
    长对话目录与图钉: "Chat outline and pins",
    "按消息跳转、返回阅读位置。用 Option 或 Alt 点击正文保存图钉，图钉保留 30 天后自动清理。": "Jump between messages and back to where you were reading. Option-click or Alt-click text to pin it. Pins are removed after 30 days.",
    上一条消息: "Previous message",
    下一条消息: "Next message",
    打开对话目录: "Open chat outline",
    调整导航宽度: "Change outline width",
    调整导航大小: "Change outline size",
    "无法打开此账号的图钉。可在工具箱诊断中重新打开导航重试。": "Could not open the pins for this account. Open the outline again to retry.",
    "尚未确认官网账号，目前可使用本页目录。": "Your account has not been confirmed yet. The outline for this page still works.",
    "当前账号的图钉可读。": "Pins for this account can be read.",
    "当前账号的图钉读取失败。": "Pins for this account could not be read.",
    "请先等待官网确认当前账号，再保存图钉。": "Wait until your account is confirmed before saving pins.",
    "此项未能保存，原有图钉保持可用。": "This was not saved. Your existing pins are unaffected.",
    目录条目: "Outline items",
    此处暂无条目: "Nothing here yet",
    移除图钉: "Remove pin",
    "当前没有已加载的消息可钉住。": "There is no loaded message to pin.",
    "对话保存后即可固定正文位置。": "You can pin text once the chat has been saved.",
    "这个图钉的对话标识无效。": "The chat ID in this pin is not valid.",
    "已定位到消息，原来钉住的文字可能已修改。": "Found the message, but the pinned text may have been edited.",
    "这条在更早的内容里，正在往上找…": "This is further up. Looking for it…",
    "没有找到这条消息，它可能在另一个分支里，或者已被编辑。": "Could not find this message. It may be in another branch, or it was edited.",
    "已收录官网本次载入的 {0} 条消息。": "Added the {0} messages loaded so far.",
    对话导航: "Chat outline",
    查看类别: "View",
    目录: "Outline",
    图钉: "Pins",
    停止载入: "Stop loading",
    会话范围: "Which chats",
    本对话: "This chat",
    全部对话: "All chats",
    钉住阅读位置: "Pin this position",
    钉: "Pin",
    "定位图钉，Option 或 Alt 点击可移除": "Go to pin. Option-click or Alt-click to remove it",
    "定位图钉 · {0}": "Go to pin · {0}",
    已保存的位置: "Saved position",
    已保存对话: "Saved chat",
    "{0}\n{1} 天后自动清理": "{0}\nRemoved in {1} days",
    对话目录已关闭: "The chat outline is closed",
    无法打开图钉数据库: "Could not open the pin database",
    保存图钉失败: "Could not save the pin",
    读取图钉失败: "Could not read the pins",
    回复加粗上色: "Colored bold text in replies",
    "浅色主题使用紫色，深色主题使用绿色。": "Purple in the light theme, green in the dark theme.",
    我的消息和发送键上色: "Colored messages and send button",
    "浅色主题里自己的消息用淡粉色。输入框的语音、发送和停止按钮浅色用紫色，深色用绿色。Dot 保留它自己的颜色。": "Your messages are light pink in the light theme. The voice, send and stop buttons are purple in the light theme and green in the dark theme. Dot keeps its own colors.",
    自己消息的选区换色: "Selection color in your messages",
    "在自己发送的内容中选中文字时用不透明的浅蓝底，Dot 里也一样。": "Uses solid light blue when you select text in your own messages, including in Dot.",
    "隐藏“可能会出错”提示": "Hide the “can make mistakes” note",
    "收起输入框底部和回复下面的“ChatGPT can make mistakes”，不留空行。": "Removes “ChatGPT can make mistakes” below the message box and below replies, without leaving a gap.",
    对话正文字体: "Chat font",
    "和 ChatGPT 对话的消息正文、输入框使用 OpenAI Sans，网站其余界面不变。公式另有开关。": "Uses OpenAI Sans for messages and the message box. The rest of the site is unchanged. Formulas have their own switch.",
    公式手写体: "Handwritten formulas",
    "普通对话里的数学公式换成 CuteNote 手写字形，正文、代码和 Dot 不变。少数字体里没有的符号仍用官网字形。": "Shows math in regular chats in the CuteNote handwriting font. Text, code and Dot are unchanged. A few symbols missing from the font keep ChatGPT’s style.",
    阅读锁: "Reading lock",
    进入有消息的对话后检查阅读滚动区: "Open a chat with messages to check the scroll area",
    "刚在 Dot 发出新消息，等自己那条到位后再锁定": "You just sent a message in Dot. Locking once it is in place",
    "已交给官网恢复阅读位置，手动滚动、发送，或回复正在生成且位置已稳定时开始锁定": "ChatGPT is restoring the reading position. Locking starts when you scroll or send, or once a running reply has settled",
    阅读区尚未出现可锁定的内容: "There is nothing to lock in the reading area yet",
    "原文字未重新挂载，已在当前可见内容重新定位": "The original text did not come back. Locked to what is visible now",
    "当前滚动区可跟踪，手动滚动后会重新记录阅读位置": "The scroll area can be tracked. Scrolling updates the saved position",
    "阅读锁已开启：回复生成时停在你正在读的位置": "Reading lock is on: the page stays where you are reading while a reply is written",
    "阅读锁已关闭：点击后停在当前位置": "Reading lock is off: click to stay at the current position",
    "生成时停在正在读的文字。可以手动滚动、跳转或点击「到底部」，再锁住新的位置。Dot 和普通对话分别记住开关。": "Keeps the text you are reading in place while a reply is written. Scroll, jump or click “Scroll to bottom” to lock a new position. Dot and regular chats remember the switch separately.",
    "阅读锁已关闭，使用网站的滚动行为": "Reading lock is off. The site scrolls as usual",
    等待: "Waiting",
    "连接中断，等待本轮继续": "Connection lost. Waiting for this reply to continue",
    生成图片: "Creating image",
    思考中: "Thinking",
    继续思考: "Thinking again",
    输出中: "Writing",
    官网报告本轮中断: "ChatGPT reported that this reply was interrupted",
    生图中: "Creating image",
    "生图 {0}%": "Image {0}%",
    准备: "Sent",
    思考: "Think",
    输出: "Write",
    本轮响应计时: "Reply timer",
    总计: "Total",
    已完成: "Done",
    已停止: "Stopped",
    发送未成功: "Not sent",
    "{0}\n从按下发送算起：发出请求 {1}，开始思考 {2}，开始输出 {3}": "{0}\nCounted from when you pressed send: request sent {1}, thinking started {2}, writing started {3}",
    "网络离线，等待本轮继续": "Offline. Waiting for this reply to continue",
    "尚未观察到启用本功能后发起的回复。": "No reply has been started since this feature was turned on.",
    "本轮的完成标记与页面最终状态一致。": "The end of the reply matches what the page shows.",
    等待本轮的新进展: "Waiting for news on this reply",
    "暂时无法核实整轮结束。页面有新进展后会恢复原来的计时。": "Could not confirm that the reply has ended. The timer continues when the page changes.",
    响应计时与生图进度: "Reply timer and image progress",
    "记录本轮首次思考、首次输出和整轮耗时。生成图片时显示官网给出的进度。Dot 的每条回复旁边写上从点发送起用了多久。": "Shows when a reply first starts thinking and writing, and how long it takes in total. Shows ChatGPT’s progress while an image is created. In Dot, each reply shows how long it took after you pressed send.",
    停止: "stop",
    插话: "steer",
    发送: "send",
    "确定停止这次 Pro 回复吗？": "Stop this Pro reply?",
    "确定用 {0} {1}吗？": "Use {0} to {1}?",
    "确认这次模型选择后再{0}吗？": "Check the selected model, then {0}?",
    "停止后将中断当前回复。": "This interrupts the current reply.",
    "这一档会消耗 Pro 用量，每次都需要单独确认。": "This level uses your Pro allowance, so each time needs its own confirmation.",
    "当前模型档位无法核实，请检查后再确认。": "The current model level could not be read. Check it before you confirm.",
    "Esc 可取消。": "Press Esc to cancel.",
    "继续使用当前模型需要点击两次。Esc 可取消。": "Going ahead with this model takes two clicks. Press Esc to cancel.",
    取消: "Cancel",
    确认停止: "Stop reply",
    "继续{0}": "Continue to {0}",
    "确认{0}": "Confirm {0}",
    "确认后将使用当前档位{0}一次。": "This will {0} once with the current level.",
    "已请求停止，请核对后继续。": "Stop requested. Check the reply, then continue.",
    回复完成: "Reply finished",
    "发出一条消息并等它回复完后可检验 · site/sending/completion.ts": "Send a message and let the reply finish to check this · site/sending/completion.ts",
    官网发送状态: "ChatGPT send status",
    消息队列: "Message queue",
    本轮回复后发送: "Sends after this reply",
    请核对消息是否已发出: "Check whether the message was sent",
    "队列只接收纯文本，这份草稿和附件保留在输入框。": "The queue only takes plain text. Your draft and attachments are still in the message box.",
    "官网尚未确认这条队首，请先核对队列。": "ChatGPT has not confirmed the first queued message. Check the queue first.",
    "官网未清空草稿，本次尚未入队。": "The message box was not cleared, so nothing was queued.",
    "原始文字已留在队列，请核对输入框后继续。": "The original text is still in the queue. Check the message box, then continue.",
    "官网当前没有明确的插话入口，草稿已保留。": "ChatGPT has no clear way to steer right now. Your draft is kept.",
    "输入草稿或先加入一条待发消息。": "Type a draft or queue a message first.",
    "编辑中，已暂缓发送": "Editing. Sending is on hold",
    排队功能已关闭: "The queue is turned off",
    "回复已停止，请核对后发送": "Reply stopped. Check it, then send",
    回复后发送: "Sends after the reply",
    等待输入框清空: "Waiting for an empty message box",
    等待操作完成: "Waiting for this to finish",
    等待回到原来的对话分支: "Waiting for you to return to the original branch",
    "连接中断，等待续传": "Connection lost. Waiting to resume",
    请核对上条回复: "Check the last reply",
    "本轮原生状态与传输终点一致。": "The page and the connection agree that this reply has ended.",
    "官网已提交同一末轮的最终答复，输入框已空闲。": "ChatGPT has the final answer for this reply and the message box is free.",
    准备发送: "Ready to send",
    "这次 Pro 操作尚未确认，请使用输入框的原生按钮重新确认。": "This Pro action has not been confirmed. Use the button in the message box to confirm it.",
    "正在等待上一次操作的官网回执。": "Waiting for ChatGPT to answer the last action.",
    "Pro 确认": "Pro confirmation",
    "消息队列与 Pro 确认": "Message queue and Pro confirmation",
    "回复时按 ⌘Enter 排队，回复完成后依次发送。高档位发送、停止前核对，取消时保留草稿。": "Press ⌘Enter during a reply to queue a message. Queued messages are sent one by one when the reply ends. Asks before you send with Pro or stop a Pro reply, and keeps your draft if you cancel.",
    "Pro 操作确认": "Confirm Pro actions",
    启用消息队列: "Use the message queue",
    发送或忙时排队: "Send, or queue during a reply",
    立即插话: "Steer now",
    快捷键账户: "Shortcut account",
    编辑待发消息: "Edit queued message",
    保存: "Save",
    上移: "Move up",
    下移: "Move down",
    编辑: "Edit",
    移除: "Remove",
    "已恢复，已暂停": "Restored and paused",
    已经发出: "Already sent",
    仍待发送: "Not sent yet",
    发送队首: "Send next",
    继续: "Resume",
    暂停: "Pause",
    已暂停: "Paused",
    撤销移除: "Undo remove",
    加到队尾: "Add to queue",
    加入队列: "Add to queue",
    收起队列: "Close queue",
    展开队列: "Open queue",
    "待发 {0}": "Queued {0}",
    "下一条：{0}": "Next: {0}",
    "已移除 {0} 条": "Removed {0}",
    撤销: "Undo",
    等待发送回执: "Waiting for confirmation",
    "队首已填入，可用官网发送按钮或快捷键提交": "The next message is in the message box. Send it with ChatGPT’s button or shortcut",
    "官网未接受这条消息，请核对。": "ChatGPT did not accept this message. Please check.",
    "连接中断，请核对是否已发出。": "Connection lost. Check whether it was sent.",
    "已核对，请手动继续。": "Checked. Resume when you are ready.",
    "这条队首的请求已经发出，请等待官网回执。": "The request for this message was already sent. Wait for ChatGPT to confirm.",
    "草稿已变化，请核对先前的队首。": "The draft changed. Check the previous queued message.",
    "检测到手动提交，已撤回准备中的队首。": "You sent something yourself, so the message being prepared went back to the queue.",
    "队首请求已发出，正在等待官网回执。": "The queued message was sent. Waiting for ChatGPT to confirm.",
    "请核对当前轮次和官网发送按钮。": "Check the current reply and ChatGPT’s send button.",
    "检测到新的输入，队列已暂停。": "You started typing, so the queue is paused.",
    "本次发送已取消，队首已保留。": "Sending was cancelled. The message is still in the queue.",
    "输入框、档位或轮次已变化，请核对草稿和队首。": "The message box, level or reply changed. Check your draft and the queue.",
    官网发送控件: "ChatGPT send button",
    "已识别活动输入框的原生控件。": "Found the send button of the active message box.",
    "提交前官网按钮已失效，队首已保留。": "ChatGPT’s button stopped working before sending. The message is still in the queue.",
    队列发送: "Queue sending",
    "提交结果不明，请核对官网。": "It is not clear whether this was sent. Check ChatGPT.",
    "未能完成准备，请核对草稿。": "Could not get the message ready. Check your draft.",
    "当前模型没有明确的原生插话入口。": "The current model has no clear way to steer.",
    "未能确认发送按钮或草稿已变化，队首已保留。": "The send button could not be confirmed or the draft changed. The message is still in the queue.",
    "{0}维护位置为 {1}。": "{0} See {1}.",
    "已切换会话。回来后请核对并点继续。": "You switched chats. Check the queue and resume when you are back.",
    "功能已停用过，请核对队列后继续。": "This feature was turned off for a while. Check the queue, then resume.",
    "已请求停止，队列暂缓。": "Stop requested. The queue is on hold.",
    "正在从所选回复打开分支…": "Opening a branch from the selected reply…",
    "已取消分支，此标签显示原对话。": "Branch cancelled. This tab shows the original chat.",
    对话分支: "Chat branch",
    "已从原回复在新标签打开分支。": "Opened the branch from the original reply in a new tab.",
    "已点选官网分支，请查看此标签里的官网提示。": "ChatGPT’s branch command was clicked. Check this tab for its message.",
    "未能定位到这条回复的分支菜单，原对话仍在原标签。": "Could not find the branch menu for this reply. The original chat is still in its tab.",
    "无法操作这条回复的官网分支菜单。": "Could not use the branch menu for this reply.",
    "打开分支时官网控件发生变化，原对话仍在原标签。": "ChatGPT’s controls changed while the branch was opening. The original chat is still in its tab.",
    "无法在新标签打开分支。": "Could not open the branch in a new tab.",
    在新标签打开对话分支: "Open branches in a new tab",
    "点回复菜单里的 Branch in new chat，分支在新标签打开，原对话留在原处。": "“Branch in new chat” in the reply menu opens in a new tab, and the original chat stays where it is.",
    "无法读取新标签的分支信息。": "Could not read the branch details for the new tab.",
    "这段对话还没有可以在新标签打开的来源地址。": "This chat has no address yet that can be opened in a new tab.",
    干净链接: "Clean links",
    "去掉回复和来源链接里的跟踪参数（如 utm_source=chatgpt.com），点开和复制都是干净的网址。": "Removes tracking parameters such as utm_source=chatgpt.com from links in replies and sources, whether you open or copy them.",
    消息复制与打开: "Copying and opening messages",
    "浏览器限制了 {0} 的替换，普通链接仍按官网处理": "The browser does not allow {0} to be replaced. Regular links work as usual",
    "Dot 头像靠左": "Dot avatar on the left",
    "Dot 的头像默认压在正文中间。改为停在左侧空白处，思考和工作时高亮。": "Dot’s avatar normally covers the middle of the text. This moves it to the empty space on the left and highlights it while Dot is thinking or working.",
    屏幕外内容不占性能: "Skip content outside the screen",
    "滚出屏幕的工具卡片暂停绘制，长对话滚动更顺。滚回来时自动恢复。": "Tool cards that are scrolled out of view are not drawn, so long chats scroll more smoothly. They come back when you scroll to them.",
    "这条首发消息没有上一级消息。官网无法在原对话保存另一个版本。修改保留在这里，可以继续编辑或复制。": "This first message has nothing before it, so ChatGPT cannot save another version in this chat. Your changes stay here for you to edit or copy.",
    用官网完整历史打开这条消息: "Open this message in the full history",
    "暂时没有读到这条消息的原始位置，可以用消息下方的链接重新定位。": "The original position of this message could not be read. Use the link below it to find it again.",
    历史父消息: "Previous message in history",
    "官网历史数据暂时无法识别。": "ChatGPT’s history data could not be read right now.",
    "官网提交的位置和所编辑的消息不一致，这次编辑已暂停。": "ChatGPT’s position does not match the message you are editing, so this edit is on hold.",
    "官网未完成本次完整历史读取。": "ChatGPT did not finish loading the full history.",
    历史编辑与分批加载: "History editing and loading",
    "往上翻旧对话时一次多载入一些，少等几次。编辑较早的消息时先核对位置，避免接错地方。": "Loads more messages at a time when you scroll up in older chats. Checks the position before you edit an older message, so the change ends up in the right place.",
    精简回复操作栏: "Simpler reply toolbar",
    "回复下面只留复制和“…”，并直接显示回复时间。": "Keeps only Copy and “…” below replies and shows the reply time.",
    搜索默认选聊天: "Search chats first",
    "打开官网全局搜索后默认查找聊天，本次搜索可随时改选全部或其他分类。": "ChatGPT’s search starts with Chats selected. You can still switch to All or another category.",
    侧栏默认收起: "Start with the sidebar closed",
    "打开网页或回到首页时收起侧栏，误点左边图标列的空白处也不会展开。点最上面的图标展开后会一直保持。": "Closes the sidebar when you open the site or return to the home page. Clicking empty space in the icon column no longer opens it. Use the top icon to open it, and it stays open.",
    错误: "Error",
    待观察: "Not checked yet",
    正常: "OK",
    异常: "Problem",
    检查历史: "History",
    官网体检: "ChatGPT page checks",
    最近错误: "Recent errors",
    "尚未收到官网检查结果。": "No check results yet.",
    "本页尚无错误。": "No errors on this page.",
    "尚无检查历史。": "No history yet.",
    "查看检查历史（{0}）": "Show history ({0})",
    工具箱设置: "Toolbox settings",
    关闭: "Close",
    "启动失败，可在诊断页查看。": "Could not start. See Diagnostics.",
    "尚无已登记的功能。": "There are no features yet.",
    "组合键格式有误，请重新录制或用逗号分隔多个组合键。": "This shortcut is not valid. Record it again, or separate several with commas.",
    "请输入符合范围和步长的数值。": "Enter a number within the allowed range and step.",
    录制快捷键: "Record shortcut",
    "按下组合键…": "Press the keys…",
    "按 Esc 取消。录制结果会替换输入框中的快捷键。": "Press Esc to cancel. The new shortcut replaces what is in the box.",
    推理强度: "Effort level",
    "Prompt 快捷键": "Prompt shortcuts",
    发送与排队: "Sending and queue",
    工具箱快捷键: "Toolbox shortcuts",
    "开关立即保存，修改组合后点保存。": "Switches are saved right away. Press Save after you change a shortcut.",
    其他工具箱设置: "Other toolbox settings",
    恢复默认: "Reset",
    "已恢复默认值。": "Reset to default.",
    "保存失败：{0}": "Could not save: {0}",
    "已保存。": "Saved.",
    "其他标签页已更新。保存将采用这里的内容。": "Another tab changed this. Saving uses what is here.",
    "当前功能没有可编辑的偏好设置。": "There are no settings to edit.",
    "这个组合已经在列表中。": "This shortcut is already in the list.",
    添加: "Add",
    已启用: "On",
    已关闭: "Off",
    "移除 {0}": "Remove {0}",
    "编辑 Prompt": "Edit prompt",
    "保存 Prompt": "Save prompt",
    功能: "Features",
    快捷键与偏好: "Shortcuts and options",
    诊断: "Diagnostics",
    设置分类: "Settings sections",
    当前输入框没有可用的照片附件入口: "This message box has no photo input",
    "当前账号、快捷键设置或功能状态已变化": "The account, shortcut settings or feature state has changed",
    快捷键设置已关闭: "The shortcut settings were closed",
    "官网尚未确认新绑定，请检查当前行": "ChatGPT has not confirmed the new shortcut. Check this row",
    官网没有提供预期的录制控件: "ChatGPT did not show the expected record control",
    按键录制已失去焦点: "Shortcut recording lost focus",
    官网快捷键已在其他位置更改: "The ChatGPT shortcut was changed somewhere else",
    官网没有提供预期的清除控件: "ChatGPT did not show the expected clear control",
    清除后的快捷键与预期不同: "The shortcut after clearing is not what was expected",
    官网没有确认清空原组合: "ChatGPT did not confirm that the shortcut was cleared",
    官网显示的组合与预期不同: "The shortcut shown by ChatGPT is not what was expected",
    用户消息: "Your message",
    助手回复: "Reply",
    "[工具箱·发送观察]": "[Toolbox · send watcher]",
    "模型预设的发前核验未完成。": "The model preset could not be checked before sending.",
    "模型预设无法核实，请切回官网档位后重试。": "The model preset could not be confirmed. Switch back to a ChatGPT level and try again.",
    "流副本已失效，读取器将在结束时释放。": "The stream copy is no longer valid. Its reader is released at the end.",
    "网页请求信息不可读取，本次观察已跳过。": "The page request could not be read, so it was not tracked.",
    "官网响应信息不可读取，本次状态保持未知。": "The response could not be read. Its status stays unknown.",
    "流副本已失效。": "The stream copy is no longer valid.",
    "观察回调未完成，官网请求已照常处理。": "A watcher callback did not finish. The ChatGPT request went ahead as usual.",
    "未能通知本地发送已暂停。": "Could not report that sending was paused locally.",
    "[工具箱·发送观察] 诊断监听不可用": "[Toolbox · send watcher] Diagnostics are not available"
  };

  // core/i18n.ts
  var LANGUAGE_KEY = "toolbox.language";
  var PAGE_LANGUAGE_KEY = "toolbox.page-language";
  var LANGUAGE_CHOICES = [
    ["auto", "自动 / Auto"],
    ["zh", "中文"],
    ["en", "English"]
  ];
  var LANGUAGE_CHANGED = "刷新网页后生效 / Reload the page to apply";
  var current = "zh";
  function setLanguage(language) {
    current = language;
  }
  function pickLanguage(saved2, ...pages) {
    if (saved2 === "zh" || saved2 === "en") return saved2;
    const page = pages.find((lang) => typeof lang === "string" && lang !== "");
    return /^zh\b/i.test(String(page)) ? "zh" : "en";
  }
  var locale = () => current === "en" ? "en-US" : "zh-CN";
  function tr(text, ...values) {
    const phrase = current === "en" ? EN[text] : text;
    if (!values.length) return phrase;
    return phrase.replace(/\{(\d)\}/g, (_, index) => String(values[Number(index)]));
  }

  // core/gm.ts
  function openChildTab(win2, url) {
    if (url.origin !== win2.location.origin || url.protocol !== "https:")
      throw new Error(tr("分支地址不属于当前站点"));
    if (typeof GM_openInTab === "function") {
      GM_openInTab(url.href, { active: true, insert: true, setParent: true });
      return;
    }
    const child = win2.open("about:blank", "_blank");
    if (!child) throw new Error(tr("浏览器未能打开新标签"));
    child.opener = null;
    child.location.replace(url.href);
  }
  function openStorage(win2) {
    if (typeof GM_getValue === "function" && typeof GM_setValue === "function") {
      return {
        read: (key2) => GM_getValue(key2),
        write: (key2, value) => GM_setValue(key2, value),
        observe(key2, change) {
          const id = GM_addValueChangeListener(key2, (_key, _before, _after, remote) => {
            if (remote) change();
          });
          return () => GM_removeValueChangeListener(id);
        }
      };
    }
    const name = (key2) => "chatgpt-toolbox:settings:" + key2;
    const storage = win2.localStorage;
    return {
      read(key2) {
        const raw = storage.getItem(name(key2));
        return raw === null ? void 0 : JSON.parse(raw);
      },
      write(key2, value) {
        const raw = JSON.stringify(value);
        if (raw === void 0) throw new TypeError(tr("设置值不能保存为 JSON"));
        storage.setItem(name(key2), raw);
      },
      observe(key2, change) {
        const onChange = (event) => {
          if (event.storageArea === storage && (event.key === name(key2) || event.key === null))
            change();
        };
        win2.addEventListener("storage", onChange);
        return () => win2.removeEventListener("storage", onChange);
      }
    };
  }
  function addMenu(label4, onClick) {
    if (typeof GM_registerMenuCommand !== "function") return () => void 0;
    const id = GM_registerMenuCommand(label4, onClick);
    return () => GM_unregisterMenuCommand(id);
  }
  function publicImageUrl(raw) {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.host !== "pbs.twimg.com" || url.username || url.password || !/^\/media\/[^/]+$/.test(url.pathname)) {
      throw new Error(tr("请直接拖入 X 的公开图片"));
    }
    url.hash = "";
    return url;
  }
  function readPublicXImage(raw, signal) {
    return new Promise((resolve, reject) => {
      const url = publicImageUrl(raw);
      if (signal.aborted) {
        reject(signal.reason);
        return;
      }
      if (typeof GM_xmlhttpRequest !== "function") {
        reject(new Error(tr("油猴尚未提供 X 图片读取权限")));
        return;
      }
      let request;
      const abort = () => {
        request?.abort();
        reject(signal.reason ?? new DOMException(tr("已取消读取图片"), "AbortError"));
      };
      const finish = () => signal.removeEventListener("abort", abort);
      signal.addEventListener("abort", abort, { once: true });
      try {
        request = GM_xmlhttpRequest({
          method: "GET",
          url: url.href,
          responseType: "blob",
          anonymous: true,
          redirect: "error",
          timeout: 3e4,
          onload(result) {
            finish();
            try {
              if (result.finalUrl && publicImageUrl(result.finalUrl).href !== url.href) {
                throw new Error(tr("图片地址发生重定向"));
              }
              if (result.status < 200 || result.status >= 300 || !result.response?.type.startsWith("image/")) {
                throw new Error(tr("图片服务器没有返回可用图片"));
              }
              resolve(result.response);
            } catch (error) {
              reject(error);
            }
          },
          onerror() {
            finish();
            reject(new Error(tr("无法读取 X 的公开图片")));
          },
          ontimeout() {
            finish();
            reject(new Error(tr("读取 X 图片超时")));
          },
          onabort() {
            finish();
            reject(signal.reason ?? new DOMException(tr("已取消读取图片"), "AbortError"));
          }
        });
      } catch (error) {
        finish();
        reject(error);
      }
    });
  }

  // core/language.ts
  var win = typeof unsafeWindow === "undefined" ? window : unsafeWindow;
  if (win.location.hostname === "chatgpt.com") {
    const { document: doc } = win;
    const storage = openStorage(win);
    const pageLanguage = () => doc.documentElement?.lang ?? "";
    const last = storage.read(PAGE_LANGUAGE_KEY);
    setLanguage(
      pickLanguage(storage.read(LANGUAGE_KEY), pageLanguage(), last, win.navigator.language)
    );
    const remember = () => {
      const lang = pageLanguage();
      if (lang && lang !== last) storage.write(PAGE_LANGUAGE_KEY, lang);
    };
    if (doc.readyState === "loading")
      doc.addEventListener("DOMContentLoaded", remember, { once: true });
    else remember();
  }

  // core/journal.ts
  var LIMIT = { error: 40, diagnosis: 60 };
  function errorText(error) {
    return error && typeof error === "object" && "message" in error ? String(error.message) : String(error);
  }
  function createJournal(changed, now = Date.now) {
    const history2 = [];
    const latest = /* @__PURE__ */ new Map();
    const counts = { error: 0, diagnosis: 0 };
    function remember(entry) {
      history2.unshift(entry);
      counts[entry.kind]++;
      if (counts[entry.kind] > LIMIT[entry.kind]) {
        const oldest = history2.findLastIndex((record) => record.kind === entry.kind);
        history2.splice(oldest, 1);
        counts[entry.kind]--;
      }
      changed();
    }
    function diagnose(feature2, area, ok, message) {
      const key2 = JSON.stringify([feature2, area]);
      const previous = latest.get(key2);
      const entry = {
        time: now(),
        kind: "diagnosis",
        feature: feature2,
        area,
        message,
        ok
      };
      latest.delete(key2);
      latest.set(key2, entry);
      if (previous && previous.ok === ok && previous.message === message) return;
      remember(entry);
    }
    return {
      diagnose,
      report(feature2, area, message) {
        remember({
          time: now(),
          kind: "error",
          feature: feature2,
          area,
          message,
          ok: false
        });
      },
      log: () => [...history2],
      diagnostics: () => [...latest.values()].reverse()
    };
  }

  // core/scope.ts
  function createScope(makeController, onError) {
    const controller = makeController();
    const pending = /* @__PURE__ */ new Set();
    function run(fn) {
      try {
        const result = fn();
        if (result && typeof result === "object" && "then" in result) {
          void Promise.resolve(result).catch(onError);
        }
      } catch (error) {
        onError(error);
      }
    }
    function own(cleanup) {
      if (controller.signal.aborted) {
        run(cleanup);
        return () => void 0;
      }
      pending.add(cleanup);
      return () => {
        pending.delete(cleanup);
      };
    }
    function end() {
      if (controller.signal.aborted) return;
      controller.abort();
      const list = [...pending].reverse();
      pending.clear();
      for (const cleanup of list) run(cleanup);
    }
    return { signal: controller.signal, own, end };
  }

  // core/settings.ts
  function createSettings(storage, failed) {
    const channels = /* @__PURE__ */ new Map();
    function emit(key2, value) {
      for (const callback of [...channels.get(key2)?.callbacks ?? []]) {
        try {
          callback(value);
        } catch (error) {
          failed(error);
        }
      }
    }
    return {
      get(key2, fallback) {
        const value = storage.read(key2);
        return value === void 0 ? fallback : value;
      },
      set(key2, value) {
        storage.write(key2, value);
        emit(key2, value);
      },
      watch(key2, listener) {
        let channel = channels.get(key2);
        if (!channel) {
          channel = {
            callbacks: /* @__PURE__ */ new Set(),
            // 多标签页可能连续写同一键。以当前存储为准，旧通知不能让页面倒退。
            stop: storage.observe(key2, () => {
              try {
                emit(key2, storage.read(key2));
              } catch (error) {
                failed(error);
              }
            })
          };
          channels.set(key2, channel);
        }
        const callback = (value) => listener(value);
        channel.callbacks.add(callback);
        return () => {
          if (!channel.callbacks.delete(callback) || channel.callbacks.size) return;
          channels.delete(key2);
          channel.stop();
        };
      }
    };
  }
  function scopedSettings(settings, scope, failed) {
    return {
      get: settings.get,
      set: settings.set,
      watch(key2, listener) {
        if (scope.signal.aborted) return () => void 0;
        const stop = settings.watch(key2, (value) => {
          if (scope.signal.aborted) return;
          try {
            const result = listener(value);
            if (result && typeof result === "object" && "then" in result) {
              void Promise.resolve(result).catch(failed);
            }
          } catch (error) {
            failed(error);
          }
        });
        const forget = scope.own(stop);
        return () => {
          forget();
          stop();
        };
      }
    };
  }

  // core/host.ts
  var switchKey = (id) => "toolbox.enabled." + id;
  function createHost(features3, options) {
    const { settings, root, journal, announce } = options;
    const slots = /* @__PURE__ */ new Map();
    for (const feature2 of features3) {
      if (slots.has(feature2.id)) throw new Error(tr("重复的工具箱功能编号：{0}", feature2.id));
      slots.set(feature2.id, { feature: feature2, enabled: false, state: "off" });
    }
    function start3() {
      root.own(() => {
        for (const slot of slots.values()) stopSlot(slot);
      });
      for (const slot of slots.values()) {
        const update = () => syncSlot(slot, options);
        try {
          root.own(settings.watch(switchKey(slot.feature.id), update));
          update();
        } catch (error) {
          slot.state = "failed";
          journal.report(slot.feature.id, tr("读取功能设置"), errorText(error));
        }
      }
    }
    function setEnabled(id, enabled2) {
      if (root.signal.aborted || !slots.has(id)) return;
      try {
        settings.set(switchKey(id), enabled2);
      } catch (error) {
        journal.report(id, tr("保存功能开关"), errorText(error));
        announce(tr("保存功能开关失败，请查看诊断。"));
      }
    }
    return {
      start: start3,
      setEnabled,
      features: () => [...slots.values()].map(({ feature: feature2, enabled: enabled2, state }) => ({
        id: feature2.id,
        name: feature2.name,
        ...feature2.description === void 0 ? {} : { description: feature2.description },
        enabled: enabled2,
        state
      })),
      fields: () => features3.flatMap(
        (feature2) => (feature2.fields ?? []).map((field) => ({
          ...field,
          featureId: feature2.id,
          featureName: feature2.name
        }))
      ),
      actions: () => [...slots.values()].flatMap(
        ({ feature: feature2, state }) => (feature2.actions ?? []).map(({ id, label: label4 }) => ({
          featureId: feature2.id,
          id,
          label: label4,
          enabled: state === "on"
        }))
      ),
      runAction: (featureId, actionId) => invoke(slots.get(featureId), actionId, options)
    };
  }
  function syncSlot(slot, options) {
    const fallback = slot.feature.defaultEnabled ?? true;
    const value = options.settings.get(switchKey(slot.feature.id), fallback);
    const enabled2 = typeof value === "boolean" ? value : fallback;
    if (slot.enabled === enabled2) return;
    slot.enabled = enabled2;
    if (enabled2) startSlot(slot, options);
    else stopSlot(slot);
    options.changed();
  }
  function invoke(slot, actionId, options) {
    if (!slot || options.root.signal.aborted) return;
    const action2 = slot.feature.actions?.find(({ id }) => id === actionId);
    if (!action2) return;
    if (!slot.context || slot.state !== "on") {
      options.announce(tr("请先开启「{0}」。", slot.feature.name));
      return;
    }
    const failed = (error) => {
      options.journal.report(slot.feature.id, action2.label, errorText(error));
      options.announce(tr("「{0}」未完成，详见诊断。", action2.label));
    };
    try {
      void Promise.resolve(action2.run(slot.context)).catch(failed);
    } catch (error) {
      failed(error);
    }
  }
  function stopSlot(slot) {
    delete slot.context;
    slot.state = "off";
    const previous = slot.scope;
    delete slot.scope;
    previous?.end();
  }
  function startSlot(slot, options) {
    const { win: win2, journal, settings, announce } = options;
    const { id } = slot.feature;
    const scope = createScope(
      () => new win2.AbortController(),
      (error) => journal.report(id, tr("功能清理"), errorText(error))
    );
    const context = {
      win: win2,
      doc: win2.document,
      signal: scope.signal,
      onCleanup: scope.own,
      settings: scopedSettings(
        settings,
        scope,
        (error) => journal.report(id, tr("设置变更"), errorText(error))
      ),
      notify: (message) => {
        if (!scope.signal.aborted) announce(message);
      },
      report: (area, message) => {
        if (!scope.signal.aborted) journal.report(id, area, message);
      },
      diagnose: (area, ok, detail) => {
        if (!scope.signal.aborted) journal.diagnose(id, area, ok, detail);
      }
    };
    slot.scope = scope;
    slot.context = context;
    slot.state = "on";
    try {
      const cleanup = slot.feature.start(context);
      if (cleanup) scope.own(cleanup);
    } catch (error) {
      if (slot.scope === scope) {
        stopSlot(slot);
        slot.state = "failed";
      } else scope.end();
      journal.report(id, tr("启动"), errorText(error));
    }
  }

  // core/menus.ts
  function installMenus(features3, api, root, panel) {
    for (const feature2 of features3) {
      for (const action2 of feature2.actions ?? []) {
        if (action2.menu) root.own(addMenu(action2.label, () => api.runAction(feature2.id, action2.id)));
      }
    }
    function toggle(label4, key2, fallback, set) {
      let remove = () => {
      };
      const install = () => {
        const enabled2 = api.settings.get(key2, fallback);
        remove();
        const text = enabled2 ? tr("{0}：已开启 → 关闭", label4) : tr("{0}：已关闭 → 开启", label4);
        remove = addMenu(text, () => set(!api.settings.get(key2, fallback)));
      };
      install();
      root.own(api.settings.watch(key2, install));
      root.own(() => remove());
    }
    for (const feature2 of features3) {
      if (feature2.id === "sending") {
        for (const field of feature2.fields ?? [])
          if (field.kind === "boolean") {
            toggle(
              field.label,
              field.key,
              field.defaultValue,
              (next) => api.settings.set(field.key, next)
            );
          }
      } else {
        toggle(
          feature2.name,
          switchKey(feature2.id),
          feature2.defaultEnabled ?? true,
          (next) => api.setEnabled(feature2.id, next)
        );
      }
    }
    root.own(addMenu(tr("工具箱设置与诊断…"), panel));
  }

  // core/theme.ts
  var PALETTE = {
    /** 强调用的文字、图标、描边。浅色比按钮深一档，当文字也够清楚。 */
    accent: ["#7849d1", "#4ade80"],
    /** 按钮底色和上面的图标。 */
    action: ["#8952ee", "#4ade80"],
    "on-action": ["#ffffff", "#0d0d0d"],
    /** 自己的消息、选中标签这类大块底色和上面的文字。深色就是官网气泡的灰。 */
    tint: ["#fde7f0", "#303030"],
    "on-tint": ["#0d0d0d", "#ececec"],
    /** 当前条目，比 tint 重一档。 */
    "tint-strong": ["#f9d0e2", "#454545"],
    /** 回答里的加粗重点。 */
    key: ["#831bb1", "#4ade80"],
    /** 在自己的消息里选中文字。 */
    select: ["#adc6f0", "#34609c"],
    "on-select": ["#0d0d0d", "#ffffff"],
    /**
     * 换档大卡片的底色，也就是推理强度的等级色。照游戏装备的通用排法：白、绿、蓝、紫、金，
     * 再往上的 Pro 是红。两种主题同色。
     */
    "rank-1": ["#ffffff", "#ffffff"],
    "rank-2": ["#4ade80", "#4ade80"],
    "rank-3": ["#4da3ff", "#4da3ff"],
    "rank-4": ["#c084fc", "#c084fc"],
    "rank-5": ["#ffb82e", "#ffb82e"],
    "rank-6": ["#ff6161", "#ff6161"],
    "on-rank": ["#111111", "#111111"],
    surface: ["#ffffff", "#212121"],
    ink: ["#0d0d0d", "#ececec"],
    muted: ["#6b6b6b", "#a3a3a3"],
    line: ["#e5e5e5", "#3a3a3a"]
  };
  function luminance(hex) {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
      const value = parseInt(hex.slice(at, at + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function installTheme(doc, own) {
    const style2 = doc.createElement("style");
    style2.dataset.toolboxUi = "theme";
    const rules = Object.entries(PALETTE).map(
      ([name, [light, dark]]) => `--cgt-${name}:light-dark(${light},${dark});`
    );
    style2.textContent = `:root{${rules.join("")}}`;
    (doc.head ?? doc.documentElement).append(style2);
    own(() => style2.remove());
  }

  // panel/dom.ts
  function element(doc, tag, text = "", className = "") {
    const node = doc.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(doc, text, action2) {
    const node = element(doc, "button", text);
    node.type = "button";
    node.addEventListener("click", action2);
    return node;
  }

  // panel/diagnostics.ts
  var clock = new Intl.DateTimeFormat(locale(), {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  function recordRow(doc, entry, names) {
    const row = element(doc, "li", "", "record");
    const isError = entry.kind === "error";
    const status = isError ? tr("错误") : entry.ok === null ? tr("待观察") : entry.ok ? tr("正常") : tr("异常");
    const badge = element(doc, "span", status, "record-status");
    badge.dataset.tone = isError || entry.ok === false ? "bad" : entry.ok === true ? "good" : "idle";
    const area = names.get(entry.feature) ?? entry.feature;
    const name = element(doc, "strong", area ? area + " · " + entry.area : entry.area);
    const date = new Date(entry.time);
    const time = element(doc, "time", clock.format(date));
    time.dateTime = date.toISOString();
    row.append(badge, name, time, element(doc, "p", entry.message));
    return row;
  }
  function fill(doc, list, records2, names, emptyText) {
    const items = records2.map((entry) => recordRow(doc, entry, names));
    list.replaceChildren(...items.length ? items : [element(doc, "li", emptyText, "empty")]);
  }
  function diagnosticView(doc, api, parent) {
    const latest = element(doc, "ul", "", "records");
    const errors = element(doc, "ul", "", "records");
    const details = element(doc, "details");
    const summary = element(doc, "summary", tr("检查历史"));
    const history2 = element(doc, "ol", "", "records");
    details.append(summary, history2);
    parent.append(
      element(doc, "h2", tr("官网体检")),
      latest,
      details,
      element(doc, "h2", tr("最近错误")),
      errors
    );
    return () => {
      const names = new Map(api.features().map(({ id, name }) => [id, name]));
      const log = api.log();
      const checks = log.filter((entry) => entry.kind === "diagnosis");
      fill(doc, latest, api.diagnostics(), names, tr("尚未收到官网检查结果。"));
      fill(
        doc,
        errors,
        log.filter((entry) => entry.kind === "error"),
        names,
        tr("本页尚无错误。")
      );
      fill(doc, history2, checks, names, tr("尚无检查历史。"));
      summary.textContent = tr("查看检查历史（{0}）", checks.length);
      details.hidden = checks.length === 0;
    };
  }

  // panel/feature-list.ts
  function createRow(doc, api, id, close2) {
    const row = element(doc, "li", "", "feature");
    const label4 = element(doc, "label", "", "switch-row");
    const name = element(doc, "span", "", "feature-name");
    const input2 = element(doc, "input");
    input2.type = "checkbox";
    input2.setAttribute("role", "switch");
    input2.addEventListener("change", () => api.setEnabled(id, input2.checked));
    label4.append(name, input2);
    const description = element(doc, "p", "", "description");
    description.id = "toolbox-detail-" + id;
    const failure = element(doc, "p", tr("启动失败，可在诊断页查看。"), "failure");
    failure.id = "toolbox-failure-" + id;
    const actions2 = element(doc, "div", "", "actions");
    row.append(label4, description, failure, actions2);
    const buttons = /* @__PURE__ */ new Map();
    return {
      element: row,
      update(feature2, available) {
        name.textContent = feature2.name;
        input2.checked = feature2.enabled;
        description.textContent = feature2.description ?? "";
        description.hidden = !feature2.description;
        failure.hidden = feature2.state !== "failed";
        input2.setAttribute(
          "aria-describedby",
          [description, failure].filter((node) => !node.hidden).map((node) => node.id).join(" ")
        );
        for (const [actionId, node] of buttons) {
          if (!available.some((action2) => action2.id === actionId)) {
            node.remove();
            buttons.delete(actionId);
          }
        }
        for (const action2 of available) {
          let node = buttons.get(action2.id);
          if (!node) {
            node = button(doc, action2.label, () => {
              close2();
              api.runAction(id, action2.id);
            });
            buttons.set(action2.id, node);
            actions2.append(node);
          }
          node.textContent = action2.label;
          node.disabled = !action2.enabled;
        }
        actions2.hidden = !available.length;
      }
    };
  }
  function featureList(doc, api, parent, close2) {
    const list = element(doc, "ul", "", "feature-list");
    const empty = element(doc, "p", tr("尚无已登记的功能。"), "empty");
    parent.append(list, empty);
    const rows = /* @__PURE__ */ new Map();
    return () => {
      const features3 = api.features();
      const actions2 = api.actions();
      const ids = new Set(features3.map((feature2) => feature2.id));
      for (const [id, row] of rows) {
        if (ids.has(id)) continue;
        row.element.remove();
        rows.delete(id);
      }
      for (const feature2 of features3) {
        let row = rows.get(feature2.id);
        if (!row) {
          row = createRow(doc, api, feature2.id, close2);
          rows.set(feature2.id, row);
          list.append(row.element);
        }
        row.update(
          feature2,
          actions2.filter((action2) => action2.featureId === feature2.id)
        );
      }
      empty.hidden = features3.length > 0;
    };
  }

  // panel/language.ts
  function languagePicker(doc, settings, tell) {
    const select = element(doc, "select", "", "language");
    select.setAttribute("aria-label", "语言 / Language");
    for (const [value, name] of LANGUAGE_CHOICES) {
      const option = element(doc, "option", name);
      option.value = value;
      select.append(option);
    }
    select.value = settings.get(LANGUAGE_KEY, "auto");
    select.addEventListener("change", () => {
      settings.set(LANGUAGE_KEY, select.value);
      tell(LANGUAGE_CHANGED);
    });
    return select;
  }

  // core/shortcuts.ts
  var modifiers = ["Ctrl", "Alt", "Shift", "Meta"];
  var modifierCodes = /^(?:Shift|Control|Alt|Meta|OS)(?:Left|Right)$/;
  var commonCodes = [
    "Escape",
    "Tab",
    "CapsLock",
    "Enter",
    "Space",
    "Backspace",
    "Delete",
    "Insert",
    "Home",
    "End",
    "PageUp",
    "PageDown",
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Backquote",
    "Minus",
    "Equal",
    "BracketLeft",
    "BracketRight",
    "Backslash",
    "Semicolon",
    "Quote",
    "Comma",
    "Period",
    "Slash",
    "NumLock",
    "ScrollLock",
    "PrintScreen",
    "Pause",
    "ContextMenu",
    "Help",
    "Fn",
    "FnLock"
  ];
  function validCode(code) {
    return /^[A-Za-z][A-Za-z0-9]*$/.test(code) && code !== "Unidentified" && !modifierCodes.test(code);
  }
  function chord(keys, code) {
    if (!validCode(code)) return null;
    const canonical = /* @__PURE__ */ new Set();
    for (const key2 of keys) {
      const mod = modifiers.find((candidate) => candidate.toLowerCase() === key2.toLowerCase());
      if (!mod || canonical.has(mod)) return null;
      canonical.add(mod);
    }
    return [...modifiers.filter((key2) => canonical.has(key2)), code].join("+");
  }
  function shortcutChord(event) {
    if (!validCode(event.code)) return null;
    const keys = [];
    if (event.ctrlKey) keys.push("Ctrl");
    if (event.altKey) keys.push("Alt");
    if (event.shiftKey) keys.push("Shift");
    if (event.metaKey) keys.push("Meta");
    return [...keys, event.code].join("+");
  }
  var mac = typeof navigator !== "undefined" && /^Mac/.test(navigator.platform);
  var modifierLabels = mac ? { Ctrl: "⌃", Alt: "⌥", Shift: "⇧", Meta: "⌘" } : { Ctrl: "Ctrl+", Alt: "Alt+", Shift: "Shift+", Meta: "Win+" };
  var codeLabels = {
    ArrowUp: "↑",
    ArrowDown: "↓",
    ArrowLeft: "←",
    ArrowRight: "→",
    Escape: "Esc",
    Equal: "=",
    Minus: "-",
    BracketLeft: "[",
    BracketRight: "]",
    Backslash: "\\",
    Semicolon: ";",
    Quote: "'",
    Period: ".",
    Slash: "/",
    Backquote: "`"
  };
  function chordLabel(chord2) {
    const keys = chord2.split("+");
    const code = keys.pop() ?? "";
    const name = codeLabels[code] ?? code.replace(/^(?:Key|Digit)(?=.$)/, "");
    return keys.map((key2) => modifierLabels[key2] ?? key2 + "+").join("") + name;
  }
  function parseChordLabel(text) {
    const translated = text.replace(/⌃/g, "Ctrl+").replace(/⌥/g, "Alt+").replace(/⇧/g, "Shift+").replace(/⌘/g, "Meta+").replace(/[⏎↵↩]/g, "Enter").replace(/\b(?:Return)\b/gi, "Enter").replace(/\b(?:Cmd|Command|Win)\b/gi, "Meta").replace(/\bControl\b/gi, "Ctrl").replace(/\bOption\b/gi, "Alt").replace(/\s*\+\s*/g, "+").trim();
    return translated ? normalizeShortcuts(translated) : null;
  }
  function parseCode(text) {
    const symbol = Object.keys(codeLabels).find((code) => codeLabels[code] === text);
    if (symbol) return symbol;
    if (/^Esc$/i.test(text)) return "Escape";
    if (/^(?:Key)?[A-Z]$/i.test(text)) return "Key" + text.slice(-1).toUpperCase();
    if (/^(?:Digit)?[0-9]$/i.test(text)) return "Digit" + text.slice(-1);
    if (/^F(?:[1-9]|1\d|2[0-4])$/i.test(text)) return text.toUpperCase();
    const standard = commonCodes.find((code) => code.toLowerCase() === text.toLowerCase());
    if (standard) return standard;
    return /^(?:Numpad|Intl|Lang|Audio|Media|Browser|Launch|Convert|NonConvert|KanaMode)[A-Za-z0-9]*$/.test(
      text
    ) ? text : null;
  }
  function normalizeShortcuts(text) {
    if (!text.trim()) return "";
    const normalized = /* @__PURE__ */ new Set();
    for (const alternative of text.split(",")) {
      const pieces = alternative.split("+").map((part) => part.trim());
      const code = parseCode(pieces.pop() ?? "");
      if (!code) return null;
      const value = chord(pieces, code);
      if (!value) return null;
      normalized.add(value);
    }
    return [...normalized].join(",");
  }
  var bindings = /* @__PURE__ */ new Map();
  function alternatives(spec) {
    const previous = bindings.get(spec);
    if (previous) return previous;
    const keys = normalizeShortcuts(spec)?.split(",") ?? [];
    if (bindings.size >= 128) bindings.clear();
    bindings.set(spec, keys);
    return keys;
  }
  function matchesChord(chord2, spec) {
    return typeof spec === "string" && !!spec && alternatives(spec).includes(chord2);
  }
  var recorders = /* @__PURE__ */ new WeakMap();
  function setShortcutRecorder(target2, record) {
    if (record) recorders.set(target2, record);
    else recorders.delete(target2);
  }
  function recordCapturedChord(path, chord2) {
    for (const target2 of path) {
      const record = recorders.get(target2);
      if (record) {
        record(chord2);
        return true;
      }
    }
    return false;
  }
  function matchesShortcut(event, spec) {
    if (event.isComposing || event.keyCode === 229 || event.defaultPrevented || typeof spec !== "string" || !spec)
      return false;
    const pressed = shortcutChord(event);
    if (pressed === null || !matchesChord(pressed, spec)) return false;
    return !event.composedPath().some(
      (item) => "hasAttribute" in item && typeof item.hasAttribute === "function" && item.hasAttribute("data-toolbox-ui")
    );
  }

  // panel/field-input.ts
  function createInput(doc, field) {
    if (field.kind === "choice") {
      const select = element(doc, "select");
      for (const option of field.options) {
        const item = element(doc, "option", option.label);
        item.value = option.value;
        select.append(item);
      }
      return select;
    }
    if (field.kind === "multiline") {
      const text = element(doc, "textarea");
      text.rows = 4;
      text.placeholder = field.placeholder ?? "";
      return text;
    }
    const input2 = element(doc, "input");
    if (field.kind === "boolean") {
      input2.type = "checkbox";
    } else if (field.kind === "number") {
      input2.type = "number";
      input2.step = field.step === void 0 ? "any" : String(field.step);
      if (field.min !== void 0) input2.min = String(field.min);
      if (field.max !== void 0) input2.max = String(field.max);
    } else {
      input2.type = "text";
      input2.autocomplete = "off";
      input2.placeholder = field.placeholder ?? "";
      if (field.kind === "shortcut") {
        input2.spellcheck = false;
        input2.dataset.shortcut = "";
      }
    }
    return input2;
  }
  function readDraft(input2) {
    if (input2.type === "checkbox") return String(input2.checked);
    if (input2.dataset.shortcut === void 0 || !input2.value.trim()) return input2.value;
    return parseChordLabel(input2.value) ?? input2.value;
  }
  function writeDraft(input2, text) {
    if (input2.type === "checkbox") input2.checked = text === "true";
    else if (input2.dataset.shortcut === void 0) input2.value = text;
    else input2.value = text.split(",").map(chordLabel).join(", ");
  }
  function parseInput(input2, field) {
    const draft = readDraft(input2);
    if (field.kind === "shortcut") {
      const value = draft.trim() ? parseChordLabel(draft) : "";
      return value === null ? { error: tr("组合键格式有误，请重新录制或用逗号分隔多个组合键。") } : { value };
    }
    if (field.kind === "number") {
      const value = Number(draft);
      if (!draft.trim() || !Number.isFinite(value) || !input2.validity.valid) {
        return { error: tr("请输入符合范围和步长的数值。") };
      }
      return { value };
    }
    if (field.kind === "boolean") return { value: draft === "true" };
    return { value: draft };
  }
  function shortcutRecorder(doc, input2, changed, message) {
    let recording = false;
    const control2 = button(doc, tr("录制快捷键"), () => {
      recording = !recording;
      display();
      if (recording) control2.focus();
    });
    function display() {
      setShortcutRecorder(control2, recording ? accept : null);
      control2.textContent = recording ? tr("按下组合键…") : tr("录制快捷键");
      control2.setAttribute("aria-pressed", String(recording));
      message(recording ? tr("按 Esc 取消。录制结果会替换输入框中的快捷键。") : "");
    }
    function accept(chord2) {
      writeDraft(input2, chord2);
      recording = false;
      display();
      changed();
      input2.focus();
    }
    control2.addEventListener("blur", () => {
      if (!recording) return;
      recording = false;
      display();
    });
    control2.addEventListener("keydown", (event) => {
      if (!recording) return;
      if (event.isComposing) return;
      if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape" && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        recording = false;
        display();
        return;
      }
      const chord2 = shortcutChord(event);
      if (chord2) accept(chord2);
    });
    return control2;
  }

  // panel/settings.ts
  function makeForm(doc, field, index) {
    const node = element(doc, "form", "", "field");
    node.dataset.setting = field.key;
    node.noValidate = true;
    const input2 = createInput(doc, field);
    input2.id = "toolbox-setting-" + index;
    const label4 = element(doc, "label", field.label);
    label4.htmlFor = input2.id;
    const description = element(doc, "p", field.description ?? "", "description");
    description.id = input2.id + "-help";
    description.hidden = !field.description;
    const status = element(doc, "span", "", "field-status");
    status.id = input2.id + "-status";
    status.setAttribute("role", "status");
    input2.setAttribute("aria-describedby", description.id + " " + status.id);
    const save = element(doc, "button", tr("保存"));
    save.type = "submit";
    const operations = element(doc, "div", "", "actions");
    node.append(label4, description, input2, operations);
    return { node, input: input2, status, save, operations };
  }
  function fieldEditor(doc, field, settings, drafts, index) {
    const { node, input: input2, status, save, operations } = makeForm(doc, field, index);
    const reset = button(doc, tr("恢复默认"), () => commit(field.defaultValue, tr("已恢复默认值。")));
    let stored = String(settings.get(field.key, field.defaultValue));
    if (drafts.get(field.key) === stored) drafts.delete(field.key);
    writeDraft(input2, drafts.get(field.key) ?? stored);
    function updateButtons() {
      save.disabled = readDraft(input2) === stored;
      reset.disabled = stored === String(field.defaultValue) && readDraft(input2) === stored;
    }
    function changed() {
      const draft = readDraft(input2);
      if (draft === stored) drafts.delete(field.key);
      else drafts.set(field.key, draft);
      input2.removeAttribute("aria-invalid");
      status.textContent = "";
      updateButtons();
    }
    function commit(value, success) {
      try {
        settings.set(field.key, value);
        stored = String(value);
        drafts.delete(field.key);
        writeDraft(input2, stored);
        input2.removeAttribute("aria-invalid");
        status.textContent = success;
        updateButtons();
      } catch (error) {
        status.textContent = tr(
          "保存失败：{0}",
          error instanceof Error ? error.message : String(error)
        );
      }
    }
    node.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = parseInput(input2, field);
      if ("error" in result) {
        status.textContent = result.error;
        input2.setAttribute("aria-invalid", "true");
        input2.focus();
      } else commit(result.value, tr("已保存。"));
    });
    input2.addEventListener("input", changed);
    input2.addEventListener("change", changed);
    if (field.kind === "shortcut") {
      operations.append(
        shortcutRecorder(doc, input2, changed, (text) => {
          status.textContent = text;
        })
      );
    }
    operations.append(save, reset, status);
    updateButtons();
    const stop = settings.watch(field.key, () => {
      const next = String(settings.get(field.key, field.defaultValue));
      if (next === stored) return;
      stored = next;
      if (!drafts.has(field.key)) writeDraft(input2, stored);
      else if (readDraft(input2) === stored) drafts.delete(field.key);
      else status.textContent = tr("其他标签页已更新。保存将采用这里的内容。");
      updateButtons();
    });
    return { node, stop };
  }
  function settingsView(doc, api, parent, drafts) {
    const rows = /* @__PURE__ */ new Map();
    const groups2 = /* @__PURE__ */ new Map();
    const empty = element(doc, "p", tr("当前功能没有可编辑的偏好设置。"), "empty");
    parent.append(empty);
    let index = 0;
    function refresh() {
      const fields = api.fields();
      const keys = new Set(fields.map((field) => field.key));
      for (const [key2, row] of rows) {
        if (keys.has(key2)) continue;
        row.stop();
        row.node.remove();
        rows.delete(key2);
      }
      for (const field of fields) {
        if (rows.has(field.key)) continue;
        let group = groups2.get(field.featureId);
        if (!group) {
          group = element(doc, "fieldset");
          group.append(element(doc, "legend", field.featureName));
          parent.append(group);
          groups2.set(field.featureId, group);
        }
        const row = fieldEditor(doc, field, api.settings, drafts, ++index);
        group.append(row.node);
        rows.set(field.key, row);
      }
      for (const [id, group] of groups2) {
        if (group.querySelector("form")) continue;
        group.remove();
        groups2.delete(id);
      }
      empty.hidden = fields.length > 0;
    }
    return {
      refresh,
      stop: () => {
        for (const row of rows.values()) row.stop();
      }
    };
  }

  // panel/tabs.ts
  var titles = [tr("功能"), tr("快捷键与偏好"), tr("诊断")];
  function panelTabs(doc) {
    const bar = element(doc, "div", "", "tabs");
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", tr("设置分类"));
    const views = [];
    const buttons = [];
    let current2 = 0;
    let refresh = () => {
    };
    function select(index, focus) {
      current2 = index;
      for (const [i, tab] of buttons.entries()) {
        const selected = i === current2;
        tab.tabIndex = selected ? 0 : -1;
        tab.setAttribute("aria-selected", String(selected));
        views[i].hidden = !selected;
      }
      refresh();
      if (focus) buttons[index]?.focus();
    }
    for (const [index, title] of titles.entries()) {
      const tab = element(doc, "button", title);
      tab.type = "button";
      tab.id = "toolbox-tab-" + index;
      tab.setAttribute("role", "tab");
      const view = element(doc, "section", "", "tab-content");
      view.id = "toolbox-page-" + index;
      view.tabIndex = 0;
      view.setAttribute("role", "tabpanel");
      view.setAttribute("aria-labelledby", tab.id);
      tab.setAttribute("aria-controls", view.id);
      tab.addEventListener("click", () => select(index, true));
      tab.addEventListener("keydown", (event) => {
        const next = {
          ArrowLeft: (index + titles.length - 1) % titles.length,
          ArrowRight: (index + 1) % titles.length,
          Home: 0,
          End: titles.length - 1
        }[event.key];
        if (next === void 0) return;
        event.preventDefault();
        select(next, true);
      });
      bar.append(tab);
      views.push(view);
      buttons.push(tab);
    }
    return {
      bar,
      views,
      get current() {
        return current2;
      },
      start(callback) {
        refresh = callback;
        select(0, true);
      },
      openPreferences() {
        if (current2 !== 1) select(1, true);
      }
    };
  }

  // panel/dialog.ts
  function openDialog(win2, root, api, drafts, onClose) {
    const doc = win2.document;
    const dialog = element(doc, "dialog");
    dialog.id = "toolbox-settings";
    dialog.setAttribute("aria-labelledby", "toolbox-settings-title");
    const header = element(doc, "header");
    const title = element(doc, "h1", tr("工具箱设置"));
    title.id = "toolbox-settings-title";
    const language = languagePicker(doc, api.settings, (message) => {
      status.textContent = message;
      status.hidden = false;
    });
    header.append(
      title,
      element(doc, "span", api.version, "version"),
      language,
      button(doc, tr("关闭"), close2)
    );
    const tabs = panelTabs(doc);
    const status = element(doc, "p", "", "panel-status");
    status.setAttribute("role", "status");
    status.hidden = true;
    dialog.append(header, tabs.bar, status, ...tabs.views);
    const preferences = settingsView(doc, api, tabs.views[1], drafts);
    const refresh = [
      featureList(doc, api, tabs.views[0], close2),
      preferences.refresh,
      diagnosticView(doc, api, tabs.views[2])
    ];
    let disposed = false;
    function update() {
      if (!disposed) refresh[tabs.current]?.();
    }
    let frame = null;
    const stop = api.subscribe(() => {
      if (disposed || frame !== null) return;
      frame = win2.requestAnimationFrame(() => {
        frame = null;
        update();
      });
    });
    function close2() {
      if (disposed) return;
      disposed = true;
      stop();
      preferences.stop();
      if (frame !== null) win2.cancelAnimationFrame(frame);
      if (dialog.open) dialog.close();
      dialog.remove();
      onClose();
    }
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      close2();
    });
    dialog.addEventListener("close", close2);
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)
        close2();
    });
    dialog.addEventListener("keydown", (event) => event.stopPropagation());
    root.append(dialog);
    dialog.showModal();
    tabs.start(update);
    return { close: close2, status, openPreferences: tabs.openPreferences };
  }

  // panel/panel.css
  var panel_default = ":host {\n  all: initial;\n  display: block;\n  height: 0;\n  color-scheme: inherit;\n  --paper: Canvas;\n  --ink: CanvasText;\n  --soft-ink: color-mix(in srgb, CanvasText 70%, Canvas);\n  --line: color-mix(in srgb, CanvasText 17%, Canvas);\n  --wash: color-mix(in srgb, CanvasText 5%, Canvas);\n  --accent: var(--cgt-accent);\n  --bad: light-dark(#a33935, #ff9b94);\n  font:\n    14px/1.5 Inter,\n    system-ui,\n    -apple-system,\n    'PingFang SC',\n    sans-serif;\n  color: var(--ink);\n}\n\n* {\n  box-sizing: border-box;\n}\n[hidden] {\n  display: none !important;\n}\n:is(h1, h2, p, ul, ol) {\n  margin: 0;\n}\n:is(button, input, select, textarea) {\n  font: inherit;\n  color: inherit;\n}\nbutton,\nselect,\nsummary,\ninput[type='checkbox'] {\n  cursor: pointer;\n}\nbutton {\n  border: 1px solid var(--line);\n  border-radius: 7px;\n  padding: 0.3rem 0.65rem;\n  background: var(--paper);\n}\nbutton:hover:enabled {\n  background: var(--wash);\n}\nbutton:disabled {\n  opacity: 0.52;\n  cursor: default;\n}\n:focus-visible {\n  outline: 2px solid var(--accent);\n  outline-offset: 2px;\n}\n/* 顶部居中，和官网自己的提示同一个位置，不挡输入框和正文。 */\n.toast {\n  position: fixed;\n  top: 60px;\n  left: 50%;\n  transform: translateX(-50%);\n  z-index: 2147483646;\n  width: max-content;\n  max-width: min(26rem, calc(100vw - 24px));\n  padding: 0.55rem 0.95rem;\n  border: 1px solid var(--line);\n  border-radius: 18px;\n  background: var(--paper);\n  color: var(--ink);\n  box-shadow: 0 4px 16px rgb(0 0 0 / 12%);\n  overflow-wrap: anywhere;\n  pointer-events: none;\n}\n\ndialog {\n  width: min(38rem, calc(100vw - 24px));\n  max-height: min(46rem, calc(100dvh - 32px));\n  padding: 0;\n  border: 1px solid var(--line);\n  border-radius: 16px;\n  background: var(--paper);\n  color: var(--ink);\n  box-shadow: 0 18px 70px #0004;\n  overflow: hidden;\n}\ndialog[open] {\n  display: flex;\n  flex-direction: column;\n}\ndialog::backdrop {\n  background: rgb(0 0 0 / 40%);\n}\nheader {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 17px 20px 10px;\n}\nh1 {\n  font-size: 19px;\n  letter-spacing: -0.025em;\n}\nh2,\nlegend {\n  font-size: 15px;\n  font-weight: 650;\n}\nheader > select {\n  margin-left: auto;\n  padding: 0.3rem 0.4rem;\n  border: 1px solid var(--line);\n  border-radius: 7px;\n  background: var(--paper);\n}\n.version,\n.description,\n.empty,\n.field-status,\ntime {\n  font-size: 12px;\n  color: var(--soft-ink);\n}\n.tabs {\n  display: flex;\n  gap: 3px;\n  padding: 0 14px;\n  border-bottom: 1px solid var(--line);\n}\n.tabs button {\n  border: 0;\n  border-radius: 0;\n  border-bottom: 2px solid transparent;\n  padding: 8px 10px;\n}\n.tabs button:focus-visible {\n  outline-offset: -3px;\n  border-radius: 7px;\n}\n.tabs button[aria-selected='true'] {\n  color: var(--accent);\n  border-bottom-color: currentColor;\n  font-weight: 650;\n}\n.tab-content {\n  overflow: auto;\n  overscroll-behavior: contain;\n  min-height: 9rem;\n  padding: 6px 20px 18px;\n}\n.tab-content:focus-visible {\n  outline-offset: -3px;\n}\n.panel-status {\n  margin: 10px 20px 0;\n  color: var(--accent);\n}\n.feature-list,\n.records {\n  list-style: none;\n  padding: 0;\n}\n.feature,\n.field,\n.record {\n  padding: 0.8rem 0;\n  border-bottom: 1px solid var(--line);\n}\n.feature:last-child,\n.field:last-child,\n.record:last-child {\n  border-bottom: 0;\n}\n.switch-row {\n  display: flex;\n  gap: 16px;\n  align-items: center;\n  justify-content: space-between;\n  cursor: pointer;\n}\n.feature-name,\n.field > label {\n  font-weight: 600;\n}\ninput[type='checkbox'] {\n  width: 17px;\n  height: 17px;\n  margin: 0;\n  accent-color: var(--accent);\n}\n.description,\n.failure {\n  margin-top: 3px;\n}\n.failure,\n[data-tone='bad'] {\n  color: var(--bad);\n}\n.actions {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 7px;\n  margin-top: 8px;\n}\n.actions button {\n  font-size: 12px;\n}\nfieldset {\n  min-width: 0;\n  margin: 14px 0 20px;\n  padding: 0;\n  border: 0;\n}\nlegend,\nh2 {\n  color: var(--accent);\n  padding: 0;\n}\n.field {\n  display: grid;\n  gap: 3px;\n}\n.field > :is(input, textarea, select) {\n  width: 100%;\n  min-width: 0;\n  margin-top: 3px;\n  padding: 6px 9px;\n  background: var(--paper);\n  border: 1px solid var(--line);\n  border-radius: 7px;\n}\n.field > input[type='checkbox'] {\n  width: 17px;\n  padding: 0;\n}\n.field textarea {\n  resize: vertical;\n  min-height: 4.6rem;\n}\n.field [aria-invalid='true'] {\n  border-color: var(--bad);\n}\n.field-status,\n.record p,\n.record strong {\n  overflow-wrap: anywhere;\n}\ndetails,\n.tab-content > h2 {\n  margin-top: 14px;\n}\nsummary {\n  font-weight: 550;\n}\n.record {\n  display: grid;\n  grid-template-columns: auto 1fr auto;\n  align-items: baseline;\n  gap: 3px 7px;\n}\n.record strong {\n  font-size: 13px;\n}\n.record-status {\n  font-size: 12px;\n}\n.record p {\n  grid-column: 2 / -1;\n  white-space: pre-wrap;\n  font-size: 12px;\n}\n.record [data-tone='good'] {\n  color: var(--accent);\n}\n.record [data-tone='idle'] {\n  color: var(--soft-ink);\n}\ntime {\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n.empty {\n  padding: 9px 0;\n}\n@media (max-width: 440px) {\n  header {\n    padding-inline: 14px;\n  }\n  .tab-content {\n    padding-inline: 14px;\n  }\n  .record {\n    grid-template-columns: auto 1fr;\n  }\n  .record time {\n    grid-column: 2;\n  }\n}\n";

  // panel/panel.ts
  function entrance(win2) {
    const doc = win2.document;
    const holder = element(doc, "div");
    holder.dataset.toolboxPanelRoot = "";
    holder.dataset.toolboxUi = "";
    holder.lang = locale();
    const root = holder.attachShadow({ mode: "open" });
    const sheet = new win2.CSSStyleSheet();
    sheet.replaceSync(panel_default);
    root.adoptedStyleSheets = [sheet];
    const toast = element(doc, "div", "", "toast");
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.hidden = true;
    root.append(toast);
    return { holder, root, toast };
  }
  function createPanel(win2, api, signal) {
    const doc = win2.document;
    const { holder, root, toast } = entrance(win2);
    let dialog = null;
    let requested = null;
    let notice = "";
    let timeout;
    const drafts = /* @__PURE__ */ new Map();
    function sync() {
      if (signal.aborted || !doc.body) return;
      if (!holder.isConnected) doc.body.append(holder);
      if (requested && !dialog) showDialog();
      if (!requested && dialog) dialog.close();
      if (requested === "preferences" && dialog) {
        dialog.openPreferences();
        requested = "open";
      }
      if (!notice) return;
      const target2 = dialog?.status ?? toast;
      target2.textContent = notice;
      target2.hidden = false;
      notice = "";
      win2.clearTimeout(timeout);
      timeout = win2.setTimeout(() => {
        toast.hidden = true;
        if (dialog) dialog.status.hidden = true;
      }, 5e3);
    }
    function showDialog() {
      let active = doc.activeElement;
      while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
      const opener2 = active instanceof win2.HTMLElement ? active : null;
      dialog = openDialog(win2, root, api, drafts, () => {
        requested = null;
        dialog = null;
        if (opener2?.isConnected) opener2.focus({ preventScroll: true });
      });
      toast.hidden = true;
    }
    function toggle() {
      if (signal.aborted) return;
      requested = requested ? null : "open";
      sync();
    }
    function openPreferences() {
      if (signal.aborted) return;
      requested = "preferences";
      sync();
    }
    function notify(message) {
      if (signal.aborted || !message) return;
      notice = message;
      sync();
    }
    if (!signal.aborted) {
      if (doc.body) sync();
      else doc.addEventListener("DOMContentLoaded", sync, { once: true, signal });
      signal.addEventListener(
        "abort",
        () => {
          dialog?.close();
          holder.remove();
          win2.clearTimeout(timeout);
          drafts.clear();
        },
        { once: true }
      );
    }
    return { toggle, openPreferences, notify };
  }

  // panel/shortcut-row.ts
  function rowView(doc, field) {
    const row = element(doc, "div", "", "key-row");
    row.dataset.setting = field.key;
    const title = element(doc, "strong", field.label);
    const enabled2 = element(doc, "button");
    enabled2.type = "button";
    enabled2.setAttribute("role", "switch");
    const head = element(doc, "div", "", "key-title");
    head.append(title, enabled2);
    const controls2 = element(doc, "div", "", "key-controls");
    const edit = element(doc, "div", "", "prompt-edit");
    const state = element(doc, "span", "", "key-status");
    state.setAttribute("role", "status");
    row.append(head, controls2, edit, state);
    return { row, controls: controls2, edit, state, enabled: enabled2 };
  }
  var ShortcutEditor = class {
    view;
    draft = [];
    editing = false;
    recording = null;
    doc;
    settings;
    field;
    prompt;
    constructor(doc, settings, field, prompt, signal) {
      this.doc = doc;
      this.settings = settings;
      this.field = field;
      this.prompt = prompt;
      this.view = rowView(doc, field);
      this.view.enabled.onclick = () => this.toggle();
      const unwatch = settings.watch(field.key, () => {
        if (!this.editing) this.reset();
      });
      signal.addEventListener("abort", unwatch, { once: true });
      this.reset();
    }
    get current() {
      return this.settings.get(this.field.key, this.field.defaultValue);
    }
    get lastKey() {
      return "keyboard.last." + this.field.key;
    }
    reset() {
      this.draft = this.current.split(",").filter(Boolean);
      this.editing = false;
      this.recording = null;
      this.draw();
    }
    toggle() {
      const value = this.current;
      if (value) {
        this.settings.set(this.lastKey, value);
        this.settings.set(this.field.key, "");
        this.reset();
        return;
      }
      const previous = this.settings.get(this.lastKey, this.field.defaultValue);
      if (previous) {
        this.settings.set(this.field.key, previous);
        this.reset();
      } else this.capture(0);
    }
    capture(index) {
      this.recording = index;
      this.editing = true;
      this.draw();
      this.view.controls.querySelector("[data-recording]")?.focus();
    }
    keyButton(label4, index) {
      const active = this.recording === index;
      const key2 = button(this.doc, active ? tr("按下组合键…") : label4, () => this.capture(index));
      key2.className = "keycap";
      const accept = (chord2) => {
        if (this.recording !== index) return;
        if (this.draft.some((v, i) => i !== index && v === chord2)) {
          this.view.state.textContent = tr("这个组合已经在列表中。");
          return;
        }
        this.draft[index] = chord2;
        this.recording = null;
        this.draw();
      };
      if (active) {
        key2.dataset.recording = "";
        setShortcutRecorder(key2, accept);
      }
      key2.onkeydown = (e) => {
        if (this.recording !== index || e.isComposing) return;
        if (e.key === "Tab") {
          this.recording = null;
          setShortcutRecorder(key2, null);
          delete key2.dataset.recording;
          key2.textContent = label4 || tr("添加");
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (e.key !== "Escape") {
          const next = shortcutChord(e);
          if (next) accept(next);
          return;
        }
        this.recording = null;
        this.draw();
      };
      return key2;
    }
    save() {
      const next = normalizeShortcuts(this.draft.join(","));
      if (next === null) return;
      if (!next && this.current) this.settings.set(this.lastKey, this.current);
      this.settings.set(this.field.key, next);
      this.reset();
    }
    draw() {
      const { enabled: enabled2, controls: controls2, state, edit } = this.view;
      state.textContent = "";
      enabled2.textContent = this.current ? tr("已启用") : tr("已关闭");
      enabled2.setAttribute("aria-checked", String(!!this.current));
      enabled2.setAttribute("aria-label", this.field.label + "，" + enabled2.textContent);
      const nodes = [];
      this.draft.forEach((v, i) => {
        const remove = button(this.doc, "×", () => {
          this.draft.splice(i, 1);
          this.recording = null;
          this.editing = true;
          this.draw();
        });
        remove.setAttribute("aria-label", tr("移除 {0}", chordLabel(v)));
        nodes.push(this.keyButton(chordLabel(v), i), remove);
      });
      if (this.recording === this.draft.length) nodes.push(this.keyButton("", this.recording));
      nodes.push(button(this.doc, tr("添加"), () => this.capture(this.draft.length)));
      const prompt = this.prompt;
      if (prompt)
        nodes.push(
          button(
            this.doc,
            tr("编辑 Prompt"),
            () => editPrompt(this.doc, edit, this.settings, prompt)
          )
        );
      nodes.push(
        button(this.doc, tr("恢复默认"), () => {
          this.draft = this.field.defaultValue.split(",").filter(Boolean);
          this.editing = true;
          this.recording = null;
          this.draw();
        })
      );
      if (this.editing)
        nodes.push(
          button(this.doc, tr("取消"), () => this.reset()),
          button(this.doc, tr("保存"), () => this.save())
        );
      controls2.replaceChildren(...nodes);
    }
  };
  function shortcutRow(doc, settings, field, prompt, signal) {
    return new ShortcutEditor(doc, settings, field, prompt, signal).view.row;
  }
  function editPrompt(doc, slot, settings, field) {
    const existing = slot.querySelector("textarea");
    if (existing) {
      existing.focus();
      return;
    }
    const area = element(doc, "textarea");
    area.value = settings.get(field.key, field.defaultValue);
    area.rows = 4;
    area.setAttribute("aria-label", field.label);
    slot.replaceChildren(
      area,
      button(doc, tr("取消"), () => slot.replaceChildren()),
      button(doc, tr("保存 Prompt"), () => {
        settings.set(field.key, area.value);
        slot.replaceChildren();
      })
    );
    area.focus();
  }

  // panel/keyboard-page.css
  var keyboard_page_default = ":host {\n  display: block;\n  color: var(--text-primary, CanvasText);\n  font:\n    14px/1.45 system-ui,\n    sans-serif;\n  margin: 20px 0;\n}\nh2 {\n  font-size: 17px;\n  margin: 0 0 5px;\n}\nh3,\nsummary {\n  font-size: 13px;\n  font-weight: 650;\n  margin: 15px 0 6px;\n}\np,\n.key-status {\n  color: var(--text-secondary, GrayText);\n  font-size: 12px;\n}\n.key-row {\n  border-bottom: 1px solid color-mix(in srgb, currentColor 13%, transparent);\n  padding: 9px 0;\n}\n.key-title,\n.key-controls,\n.prompt-edit {\n  display: flex;\n  gap: 5px;\n  align-items: center;\n  flex-wrap: wrap;\n}\n.key-title {\n  justify-content: space-between;\n  margin-bottom: 5px;\n}\n.key-title strong {\n  font-size: 13px;\n  font-weight: 550;\n}\nbutton,\nsummary {\n  cursor: pointer;\n}\nbutton {\n  color: inherit;\n  background: transparent;\n  font: 11px/1.35 system-ui;\n  border: 1px solid color-mix(in srgb, currentColor 18%, transparent);\n  border-radius: 6px;\n  padding: 4px 7px;\n}\nbutton:hover,\nbutton:focus-visible {\n  background: color-mix(in srgb, currentColor 8%, transparent);\n}\n.keycap {\n  font-size: 13px;\n  font-weight: 550;\n}\nbutton[role='switch'] {\n  border-radius: 20px;\n  font-size: 11px;\n}\nbutton[aria-checked='true'] {\n  background: color-mix(in srgb, currentColor 8%, transparent);\n}\n.prompt-edit textarea {\n  width: 100%;\n  font: inherit;\n  color: inherit;\n  background: transparent;\n  border: 1px solid GrayText;\n  border-radius: 6px;\n  padding: 6px;\n}\n";

  // panel/keyboard-page.ts
  var groupsInOrder = [
    tr("推理强度"),
    tr("模型切换"),
    tr("对话导航"),
    tr("Prompt 快捷键"),
    tr("图片查看器"),
    tr("发送与排队")
  ];
  function groupIndex(key2) {
    if (key2 === "model.lower" || key2 === "model.raise") return 0;
    if (key2.startsWith("model.")) return 1;
    if (key2.startsWith("navigator.")) return 2;
    if (key2.startsWith("input.shortcut.") && !key2.endsWith(".dots")) return 3;
    if (key2.startsWith("image.")) return 4;
    return 5;
  }
  function mountKeyboardPage(win2, api, signal) {
    win2.addEventListener(
      "chatgpt-toolbox:mount-shortcuts",
      (e) => {
        const target2 = e.target;
        if (!(target2 instanceof win2.HTMLElement) || target2.dataset.toolboxKeyboard !== "inline" || target2.shadowRoot)
          return;
        const local = new win2.AbortController();
        const close2 = () => local.abort();
        signal.addEventListener("abort", close2, { once: true });
        target2.addEventListener(
          "chatgpt-toolbox:unmount-shortcuts",
          () => {
            close2();
            signal.removeEventListener("abort", close2);
          },
          { once: true }
        );
        const doc = win2.document, root = target2.attachShadow({ mode: "open" });
        root.append(
          element(doc, "style", keyboard_page_default),
          element(doc, "h2", tr("工具箱快捷键")),
          element(doc, "p", tr("开关立即保存，修改组合后点保存。"))
        );
        const fields = api.fields().filter((f) => typeof f.defaultValue === "string");
        const groups2 = /* @__PURE__ */ new Map();
        const shortcuts = fields.filter((f) => f.kind === "shortcut");
        shortcuts.sort((a, b) => groupIndex(a.key) - groupIndex(b.key));
        for (const f of shortcuts) {
          const name = groupsInOrder[groupIndex(f.key)];
          let group = groups2.get(name);
          if (!group) {
            group = element(doc, "section");
            groups2.set(name, group);
            if (groupIndex(f.key) === 1) {
              const details = element(doc, "details");
              details.append(element(doc, "summary", name), group);
              root.append(details);
            } else {
              group.append(element(doc, "h3", name));
              root.append(group);
            }
          }
          const prompt = fields.find(
            (p) => p.kind === "multiline" && p.key === f.key.replace("input.shortcut.", "input.prompt.")
          );
          group.append(shortcutRow(doc, api.settings, f, prompt, local.signal));
        }
        root.append(
          button(
            doc,
            tr("其他工具箱设置"),
            () => win2.dispatchEvent(new win2.Event("chatgpt-toolbox:open-settings"))
          )
        );
      },
      { signal }
    );
  }

  // features/models/reserved-keys.ts
  var reservedModelBindings = {
    lower: "Meta+KeyI,Meta+KeyU",
    raise: "Meta+KeyO,Meta+KeyP"
  };
  var reservedCodes = new Set(
    Object.values(reservedModelBindings).flatMap(
      (row) => row.split(",").map((chord2) => chord2.slice("Meta+".length))
    )
  );
  var receivers = /* @__PURE__ */ new WeakMap();
  function onReservedModelKey(doc, receive2) {
    const group = receivers.get(doc) ?? /* @__PURE__ */ new Set();
    group.add(receive2);
    receivers.set(doc, group);
    return () => {
      group.delete(receive2);
      if (!group.size && receivers.get(doc) === group) receivers.delete(doc);
    };
  }
  function modelKeyCode(e) {
    let code = e.code;
    if (!code || code === "Unidentified") code = "Key" + e.key.toUpperCase();
    return reservedCodes.has(code) ? code : null;
  }
  var dialogs = 'dialog[open],[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
  var modalOrPrivate = dialogs + ',input[type="password"],input[autocomplete~="one-time-code"],[data-toolbox-panel-root],[data-toolbox-ui="keyboard-bridge"]';
  function inProtectedControl(win2, path) {
    if (path.some((node) => node instanceof win2.Element && node.matches(modalOrPrivate))) return true;
    const doc = win2.document;
    if (path[0] !== doc.body && path[0] !== doc.documentElement && path[0] !== doc) return false;
    return [...doc.querySelectorAll(dialogs)].some((node) => node.checkVisibility());
  }
  function captureKeys(win2, signal, dispatch, frameInDialog) {
    const held = /* @__PURE__ */ new Set();
    const capture = (e) => {
      const code = modelKeyCode(e);
      if (!code) return;
      const exact = e.metaKey && !e.altKey && !e.ctrlKey && !e.shiftKey;
      const continuation = e.type !== "keydown" && held.has(code);
      if (e.type === "keyup") held.delete(code);
      if (!exact && !continuation) {
        if (e.type === "keydown") held.delete(code);
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type !== "keydown") return;
      held.add(code);
      if (e.repeat || e.isComposing || e.keyCode === 229) return;
      const chord2 = "Meta+" + code;
      const path = e.composedPath();
      if (recordCapturedChord(path, chord2) || inProtectedControl(win2, path) || frameInDialog())
        return;
      dispatch(chord2);
    };
    const options = { capture: true, signal };
    win2.addEventListener("keydown", capture, options);
    win2.addEventListener("keypress", capture, options);
    win2.addEventListener("keyup", capture, options);
    win2.addEventListener("blur", () => held.clear(), { signal });
  }
  function reserveModelKeys(win2, signal) {
    const attached = /* @__PURE__ */ new WeakSet();
    const dispatch = (chord2) => {
      for (const receive2 of receivers.get(win2.document) ?? []) if (receive2(chord2)) break;
    };
    const attach = (doc, frameInDialog) => {
      const view = doc.defaultView;
      if (!view || attached.has(doc) || signal.aborted) return;
      attached.add(doc);
      captureKeys(view, signal, dispatch, frameInDialog);
      const attachFrame = (frame) => {
        const child = frame.contentDocument;
        if (child) attach(child, () => !!frame.closest(modalOrPrivate) || frameInDialog());
      };
      doc.addEventListener(
        "load",
        (event) => {
          if (event.target instanceof view.HTMLIFrameElement) attachFrame(event.target);
        },
        { capture: true, signal }
      );
      for (const frame of doc.querySelectorAll("iframe")) attachFrame(frame);
    };
    attach(win2.document, () => false);
  }

  // core/start.ts
  function startToolbox(win2, features3) {
    const listeners = /* @__PURE__ */ new Set();
    const changed = () => {
      for (const update of [...listeners]) {
        try {
          update();
        } catch (error) {
          listeners.delete(update);
          journal.report("toolbox", tr("更新面板"), errorText(error));
        }
      }
    };
    const journal = createJournal(changed);
    const report = (area, error) => journal.report("toolbox", area, errorText(error));
    const root = createScope(
      () => new win2.AbortController(),
      (error) => report(tr("资源清理"), error)
    );
    reserveModelKeys(win2, root.signal);
    const settings = createSettings(openStorage(win2), (error) => report(tr("设置监听"), error));
    let announce = () => void 0;
    const host = createHost(features3, {
      win: win2,
      root,
      journal,
      settings,
      changed,
      announce: (text) => announce(text)
    });
    const version = true ? "5.1.1" : tr("开发");
    const subscribe = (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    };
    const api = {
      version,
      ...host,
      ...journal,
      subscribe,
      settings: scopedSettings(settings, root, (error) => report(tr("设置编辑"), error))
    };
    const panel = createPanel(win2, api, root.signal);
    mountKeyboardPage(win2, api, root.signal);
    announce = panel.notify;
    win2.addEventListener("chatgpt-toolbox:open-settings", panel.openPreferences, {
      signal: root.signal
    });
    onRootReady(win2, root, () => {
      installTheme(win2.document, root.own);
      host.start();
    });
    try {
      installMenus(features3, api, root, panel.toggle);
    } catch (error) {
      report(tr("油猴菜单"), error);
    }
    win2.addEventListener(
      "pagehide",
      (event) => {
        if (!event.persisted) root.end();
      },
      { signal: root.signal }
    );
    root.own(() => listeners.clear());
    return { version, togglePanel: panel.toggle, dispose: root.end };
  }
  function onRootReady(win2, scope, start3) {
    if (win2.document.documentElement) {
      start3();
      return;
    }
    const observer = new win2.MutationObserver(() => {
      if (!win2.document.documentElement || scope.signal.aborted) return;
      observer.disconnect();
      start3();
    });
    observer.observe(win2.document, { childList: true });
    scope.own(() => observer.disconnect());
  }

  // site/page.ts
  var ACTIVE_PAGE_ATTRIBUTE = "data-app-shell-active-page";
  var ACTIVE_PAGE_SELECTOR = `[${ACTIVE_PAGE_ATTRIBUTE}="true"]`;
  var TURN_SELECTOR = "[data-turn-key]";
  var TURN_STATE_ATTRIBUTE = "data-talvt-turn-state";
  var ASSISTANT_BODY_SELECTOR = '[data-markdown-text-style="assistant-message"]';
  var USER_BUBBLE_SELECTOR = '[data-user-message-bubble="true"]';
  var DOT_MESSAGE_SELECTOR = "article[data-message-id]";
  var DOT_BODY_SELECTOR = DOT_MESSAGE_SELECTOR + " .message-text";
  var USER_UNIT_SELECTOR = '[data-chatgpt-search-unit-key$=":user"]';
  var COMPOSER_PLACEMENT_ATTRIBUTE = "data-composer-placement";
  var COMPOSER_SELECTOR = `form[${COMPOSER_PLACEMENT_ATTRIBUTE}]`;
  var EDITOR_SELECTOR = '[data-composer-markdown][contenteditable="true"]';
  function isDots(doc) {
    return /^\/dots(?:\/|$)/u.test(doc.location.pathname);
  }
  function activePage(doc) {
    return doc.querySelector(ACTIVE_PAGE_SELECTOR) ?? doc.body ?? doc.documentElement;
  }
  function composer(doc) {
    return activePage(doc).querySelector(COMPOSER_SELECTOR);
  }
  function isNewChat(doc) {
    return !activeConversation(doc) && composer(doc)?.dataset.composerPlacement === "home";
  }
  function editor(doc) {
    return composer(doc)?.querySelector(EDITOR_SELECTOR) ?? null;
  }
  function userMessageEditForm(doc, target2) {
    if (!(target2 instanceof doc.defaultView.Element)) return null;
    const form = target2.closest("form");
    return form?.closest(USER_UNIT_SELECTOR) && activePage(doc).contains(form) ? form : null;
  }
  function turns(doc) {
    return Array.from(activePage(doc).querySelectorAll(TURN_SELECTOR));
  }
  function turnKey(turn) {
    return turn.getAttribute("data-turn-key") || null;
  }
  function activeConversation(doc) {
    return conversationFromPath(doc.location.pathname);
  }
  function conversationFromPath(path) {
    return /(?:^|\/)c\/([\w-]+)(?:\/|$)/.exec(path)?.[1] ?? null;
  }

  // site/attachments.ts
  function droppedOnComposer(doc, event) {
    const form = composer(doc);
    if (!form || event.composedPath().includes(form)) return form;
    const rect = form.getBoundingClientRect();
    const inside = rect.width > 0 && rect.height > 0 && event.clientX >= rect.left && event.clientX < rect.right && event.clientY >= rect.top && event.clientY < rect.bottom;
    return inside ? form : null;
  }
  function accepts(input2, file) {
    if (!input2.accept) return true;
    return input2.accept.toLowerCase().split(",").some((token) => {
      const kind = token.trim();
      return kind === file.type || kind === "image/*" || kind.startsWith(".") && file.name.toLowerCase().endsWith(kind);
    });
  }
  function imageInput(form, file) {
    const inputs = [
      ...form.querySelectorAll('input[type="file"][multiple]')
    ].filter(
      (input2) => !input2.matches(":disabled") && !input2.hasAttribute("capture") && !input2.hasAttribute("webkitdirectory") && accepts(input2, file)
    );
    for (const name of ["Attach photos", "Attach photos or videos", "Attach files"]) {
      const input2 = inputs.find((item) => item.getAttribute("aria-label") === name);
      if (input2) return input2;
    }
    const photos = inputs.filter((item) => item.accept.trim().toLowerCase() === "image/*");
    if (photos.length === 1) return photos[0] ?? null;
    return inputs.length === 1 ? inputs[0] ?? null : null;
  }
  function attachImage(form, file) {
    const view = form.ownerDocument.defaultView;
    const input2 = imageInput(form, file);
    if (!view || !input2) throw new Error(tr("当前输入框没有可用的照片附件入口"));
    const transfer = new view.DataTransfer();
    transfer.items.add(file);
    input2.files = transfer.files;
    input2.dispatchEvent(new view.Event("change", { bubbles: true }));
  }

  // site/x-images.ts
  var X_IMAGE_TYPE = "text/x-chatgpt-toolbox-x-image";
  function xMediaUrl(raw) {
    let url;
    try {
      url = new URL(raw);
    } catch {
      return null;
    }
    if (url.protocol !== "https:" || url.hostname !== "pbs.twimg.com" || url.username || url.password || url.port || !/^\/media\/[\w-]+(?:\.[\w-]+)?$/.test(url.pathname)) {
      return null;
    }
    return url;
  }
  function mediaForImage(element2) {
    if (element2?.localName !== "img") return null;
    const image = element2;
    return xMediaUrl(image.currentSrc || image.src);
  }
  function photoLink(element2) {
    const link = element2.closest("a[href]");
    if (!link || !/^\/(?:[^/]+\/status|i\/web\/status)\/\d+\/photo\/\d+\/?$/.test(link.pathname)) {
      return null;
    }
    return link.origin === element2.ownerDocument.location?.origin ? link : null;
  }
  function xImageAt(target2) {
    const direct = mediaForImage(target2);
    if (direct) return direct;
    const link = photoLink(target2);
    if (!link) return null;
    let result = null;
    for (const image of link.querySelectorAll("img")) {
      const url = mediaForImage(image);
      if (!url) continue;
      if (result && result.href !== url.href) return null;
      result = url;
    }
    return result;
  }
  function startImageSource(win2) {
    const doc = win2.document;
    if (doc.location.origin !== "https://x.com") return () => void 0;
    let press = null;
    const remember = (event) => {
      press = null;
      if (!event.isTrusted || event.button !== 0) return;
      const element2 = event.composedPath().find(isElement);
      if (!element2) return;
      const url = xImageAt(element2);
      if (url) press = { element: element2, url };
    };
    const forget = () => {
      press = null;
    };
    const mark = (event) => {
      const from = press;
      forget();
      if (!event.isTrusted || !event.dataTransfer) return;
      const element2 = event.composedPath().find(isElement);
      if (!element2) return;
      const url = from && element2.contains(from.element) ? from.url : xImageAt(element2);
      if (url) event.dataTransfer.setData(X_IMAGE_TYPE, url.href);
    };
    doc.addEventListener("pointerdown", remember, true);
    doc.addEventListener("pointerup", forget, true);
    doc.addEventListener("dragstart", mark, true);
    return () => {
      forget();
      doc.removeEventListener("pointerdown", remember, true);
      doc.removeEventListener("pointerup", forget, true);
      doc.removeEventListener("dragstart", mark, true);
    };
  }
  function isElement(target2) {
    return target2.nodeType === 1;
  }

  // features/image-drop/public-image.ts
  var DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
  var LOCAL_DOMAIN = /(?:^|\.)(?:localhost|local|lan|internal|intranet|corp|home|localdomain|test|invalid|example|onion|arpa)$/i;
  var EXTENSION = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp"
  };
  function publicMediaUrl(raw) {
    const address = raw.trim();
    if (!/^https:\/\/[^@/?#]+(?:[/?#]|$)/i.test(address) || /[\s\\]/u.test(address)) return null;
    const url = URL.parse(address);
    if (!url || url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (!DOMAIN.test(url.hostname) || LOCAL_DOMAIN.test(url.hostname)) return null;
    url.hash = "";
    return url;
  }
  function directImageUrl(raw) {
    const url = publicMediaUrl(raw);
    if (!url) return null;
    return xMediaUrl(url.href) ?? (/\.(?:jpe?g|png|webp|gif)$/i.test(url.pathname) ? url : null);
  }
  async function readImage(url, win2, signal) {
    const options = {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      targetAddressSpace: "public",
      signal
    };
    let response;
    try {
      response = await win2.fetch(url.href, options);
    } catch {
      signal.throwIfAborted();
      if (!xMediaUrl(url.href)) throw new Error(tr("图片来源未允许公开读取，或网络连接失败。"));
      try {
        return await readPublicXImage(url.href, signal);
      } catch {
        signal.throwIfAborted();
        throw new Error(tr("无法读取这张 X 图片。请确认图片可公开访问及油猴的图片域名权限。"));
      }
    }
    if (!response.ok) throw new Error(tr("图片读取失败（HTTP {0}）。", response.status));
    if (response.redirected || response.url && response.url !== url.href) {
      throw new Error(tr("图片地址发生了跳转。"));
    }
    try {
      return await response.blob();
    } catch {
      signal.throwIfAborted();
      throw new Error(tr("图片下载未完成。"));
    }
  }
  function imageMime(bytes2) {
    if (bytes2[0] === 255 && bytes2[1] === 216 && bytes2[2] === 255) return "image/jpeg";
    const header = String.fromCharCode(...bytes2);
    if (header.startsWith("PNG\r\n\n")) return "image/png";
    if (header.startsWith("GIF87a") || header.startsWith("GIF89a")) return "image/gif";
    if (header.startsWith("RIFF") && header.slice(8, 12) === "WEBP") return "image/webp";
    return null;
  }
  function filename(url, type) {
    let segment = url.pathname.split("/").at(-1) ?? "";
    try {
      segment = decodeURIComponent(segment);
    } catch {
      segment = "";
    }
    const stem = segment.replace(/\.[^.]+$/u, "").replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "");
    return `${stem || tr("网页图片")}.${EXTENSION[type]}`;
  }
  async function fetchImageFile(input2, win2, signal) {
    signal.throwIfAborted();
    const url = publicMediaUrl(input2.href);
    if (!url) throw new Error(tr("需要可以公开读取的 HTTPS 图片地址。"));
    const blob = await readImage(url, win2, signal);
    const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    signal.throwIfAborted();
    const type = imageMime(header);
    if (!type) throw new Error(tr("读取到的内容不是支持的 JPG、PNG、GIF 或 WebP 图片。"));
    const declared = (blob.type.split(";")[0] || "").trim().toLowerCase().replace(/^image\/(?:jpg|pjpeg)$/, "image/jpeg").replace(/^image\/x-png$/, "image/png");
    if (declared && declared !== "application/octet-stream" && declared !== type) {
      throw new Error(tr("图片内容与服务器标注的文件类型不一致。"));
    }
    const page = win2.document.defaultView ?? globalThis;
    const body = Object.getPrototypeOf(blob) === page.Blob.prototype ? blob : await blob.arrayBuffer();
    signal.throwIfAborted();
    return new page.File([body], filename(url, type), { type });
  }

  // features/image-drop/transfer.ts
  function hasWebDrag(types, nativeFiles = types.includes("Files")) {
    return !nativeFiles && types.some(
      (type) => type === X_IMAGE_TYPE || type === "text/html" || type === "text/uri-list" || type === "text/plain"
    );
  }
  function onlyImage(values, parse) {
    let result = null;
    for (const value of values) {
      const url = parse(value);
      if (!url || result && result.href !== url.href) return null;
      result = url;
    }
    return result;
  }
  function imageFromTransfer(transfer, doc) {
    if (!hasWebDrag(transfer.types, transfer.files.length > 0)) return null;
    const marked = transfer.getData(X_IMAGE_TYPE);
    if (marked) {
      const publicUrl = publicMediaUrl(marked);
      return publicUrl ? xMediaUrl(publicUrl.href) : null;
    }
    const uriList = transfer.getData("text/uri-list");
    const entries2 = uriList.split(/\r?\n/u).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
    const direct = entries2.length ? onlyImage(entries2, directImageUrl) : directImageUrl(transfer.getData("text/plain"));
    const html = transfer.getData("text/html");
    if (html) {
      const sources = imageSources(html, doc);
      if (sources.length) {
        return onlyImage(sources, (source) => {
          const absolute2 = publicMediaUrl(source);
          if (absolute2 || !source || !direct || /[:\\]/.test(source)) return absolute2;
          return URL.parse(source, direct.href)?.href === direct.href ? direct : null;
        });
      }
    }
    return direct;
  }
  function imageSources(html, doc) {
    const template = doc.createElement("template");
    try {
      template.innerHTML = html;
    } catch {
      return [];
    }
    return [...template.content.querySelectorAll("img")].map((img) => img.getAttribute("src") ?? "");
  }

  // features/image-drop/index.ts
  var AREA = tr("网页图片附件");
  var ADAPTER = "site/attachments.ts";
  function start(ctx) {
    let pending = Promise.resolve();
    function onOver(event) {
      const transfer = event.dataTransfer;
      if (event.isTrusted && transfer && hasWebDrag(transfer.types) && droppedOnComposer(ctx.doc, event)) {
        event.preventDefault();
      }
    }
    function onDrop(event) {
      if (!event.isTrusted || !event.dataTransfer) return;
      const form = droppedOnComposer(ctx.doc, event);
      if (!form) return;
      const url = imageFromTransfer(event.dataTransfer, ctx.doc);
      if (!url) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const route = ctx.doc.location.href;
      function checkDestination() {
        if (composer(ctx.doc) !== form || ctx.doc.location.href !== route) {
          throw new Error(tr("对话或输入框已切换，请在目标输入框重新拖入图片"));
        }
      }
      pending = pending.then(async () => {
        if (ctx.signal.aborted) return;
        checkDestination();
        const file = await fetchImageFile(url, ctx.win, ctx.signal);
        if (ctx.signal.aborted) return;
        checkDestination();
        attachImage(form, file);
        ctx.diagnose(AREA, true, tr("原生照片入口已收到图片 · {0}", ADAPTER));
      }).catch((error) => {
        if (ctx.signal.aborted) return;
        const message = error instanceof Error ? error.message : tr("读取图片时发生错误");
        ctx.diagnose(AREA, false, `${message} · ${ADAPTER}`);
        ctx.report(AREA, message);
        ctx.notify(tr("图片未加入附件。{0}", message));
      });
    }
    ctx.diagnose(AREA, null, tr("等待把网页图片放入输入框 · {0}", ADAPTER));
    ctx.win.addEventListener("dragover", onOver, true);
    ctx.win.addEventListener("drop", onDrop, true);
    return () => {
      ctx.win.removeEventListener("dragover", onOver, true);
      ctx.win.removeEventListener("drop", onDrop, true);
    };
  }
  var feature = {
    id: "image-drop",
    name: tr("网页图片拖入附件"),
    description: tr("把网页上的图片拖进 Chat 输入框预览，草稿准备好后手动发送。"),
    start
  };
  var image_drop_default = feature;

  // core/icon.ts
  function icon(doc, path) {
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    const line2 = doc.createElementNS(svg.namespaceURI, "path");
    line2.setAttribute("d", path);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.append(line2);
    return svg;
  }

  // site/images/photos.ts
  var INTERACTIVE = 'a[href],button,[role="button"],[role="link"],[aria-haspopup="dialog"]';
  var NON_CONTENT = 'nav,[role="menu"],[role="toolbar"],[aria-hidden="true"],[hidden]';
  var USER_CONTENT = `${USER_UNIT_SELECTOR},${USER_BUBBLE_SELECTOR}`;
  var GENERATED = /generated image|image generated|image (?:was )?created|已生成(?:的)?(?:图像|图片)|生成的(?:图像|图片)/iu;
  function contentPhoto(img) {
    if (!(img.currentSrc || img.getAttribute("src")) || img.closest(NON_CONTENT)) return false;
    const rect = img.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return Math.max(rect.width, rect.height) >= 48;
    return img.getClientRects().length > 0 && Math.max(img.naturalWidth, img.naturalHeight) >= 48;
  }
  function describePhoto(img) {
    return {
      element: img,
      src: img.currentSrc || img.src,
      srcset: img.srcset,
      alt: img.alt,
      width: img.naturalWidth,
      height: img.naturalHeight
    };
  }
  function conversationPhotos(doc) {
    return Array.from(activePage(doc).querySelectorAll(`${TURN_SELECTOR} img`)).filter(contentPhoto).map(describePhoto);
  }
  function imageAtTarget(doc, target2) {
    let img = target2.closest("img");
    if (!img && target2.matches(INTERACTIVE)) {
      const children = target2.querySelectorAll("img");
      if (children.length === 1) img = children[0] ?? null;
    }
    if (!img || !activePage(doc).contains(img) || !img.closest(TURN_SELECTOR)) return null;
    return contentPhoto(img) ? img : null;
  }
  function nativeImageAction(img) {
    const action2 = img.closest(INTERACTIVE);
    if (action2) return action2;
    const cursor = img.ownerDocument.defaultView?.getComputedStyle(img).cursor;
    return cursor === "pointer" || cursor === "zoom-in" ? img : null;
  }
  function imageFromUser(img) {
    return img.closest(USER_CONTENT) !== null;
  }
  function isGeneratedPhoto(img) {
    const action2 = img.closest(INTERACTIVE);
    return action2?.getAttribute("data-testid") === "generated-image-preview" || [img.alt, action2?.getAttribute("aria-label")].some((text) => !!text && GENERATED.test(text));
  }
  function loadedGeneratedImage(turn) {
    for (const img of turn.querySelectorAll("img")) {
      if (!imageFromUser(img) && !img.closest(NON_CONTENT) && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0 && isGeneratedPhoto(img))
        return img;
    }
    return null;
  }

  // features/images/viewer.css
  var viewer_default = ":host {\n  color-scheme: inherit;\n  font:\n    14px/1.45 system-ui,\n    sans-serif;\n  --surface: light-dark(#ffffff, #2a2a2a);\n  --text: light-dark(#0d0d0d, #f3f3f3);\n}\n[hidden] {\n  display: none !important;\n}\ndialog {\n  box-sizing: border-box;\n  width: 100vw;\n  height: 100dvh;\n  max-width: none;\n  max-height: none;\n  inset: 0;\n  padding: 0;\n  margin: 0;\n  border: 0;\n  overflow: hidden;\n  color: var(--text);\n  background: light-dark(rgb(250 250 250 / 94%), rgb(18 18 18 / 94%));\n  backdrop-filter: blur(24px);\n}\ndialog::backdrop {\n  background: transparent;\n}\n.stage {\n  position: absolute;\n  inset: 0;\n  overscroll-behavior: contain;\n  touch-action: none;\n  user-select: none;\n}\n.stage.zoomed {\n  cursor: grab;\n}\n.stage.zoomed:active {\n  cursor: grabbing;\n}\n.stage img {\n  display: block;\n  position: absolute;\n  inset: 50% auto auto 50%;\n  max-width: none;\n  max-height: none;\n  transform-origin: center;\n  pointer-events: none;\n  user-select: none;\n}\n.pill,\ndialog > button,\n.tools > button {\n  box-sizing: border-box;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  height: 36px;\n  border: 0;\n  border-radius: 18px;\n  background: var(--surface);\n  color: inherit;\n  box-shadow:\n    0 0 0 1px light-dark(rgb(0 0 0 / 6%), rgb(255 255 255 / 10%)),\n    0 4px 16px rgb(0 0 0 / 8%);\n}\nbutton {\n  font: inherit;\n  cursor: pointer;\n}\ndialog > button,\n.tools > button {\n  width: 36px;\n  padding: 0;\n}\n.pill > button {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 36px;\n  height: 36px;\n  padding: 0;\n  border: 0;\n  border-radius: 18px;\n  background: transparent;\n  color: inherit;\n}\nbutton:hover {\n  background: light-dark(#ececec, #3d3d3d);\n}\nbutton:focus-visible {\n  outline: 2px solid var(--text);\n  outline-offset: -2px;\n}\nsvg {\n  width: 18px;\n  height: 18px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.8;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\noutput {\n  font-variant-numeric: tabular-nums;\n}\n.zoom {\n  min-width: 3.4em;\n  text-align: center;\n}\n.tools {\n  position: absolute;\n  inset: 8px 8px auto auto;\n  display: flex;\n  gap: 8px;\n}\n.position {\n  position: absolute;\n  inset: 8px auto auto 8px;\n  padding: 0 14px;\n}\n[data-command='previous'],\n[data-command='next'] {\n  position: absolute;\n  top: calc(50% - 18px);\n}\n[data-command='previous'] {\n  left: 12px;\n}\n[data-command='next'] {\n  right: 12px;\n}\n.notice {\n  position: absolute;\n  inset: auto auto 24px 50%;\n  transform: translateX(-50%);\n  padding: 0 14px;\n}\n.notice:empty {\n  display: none;\n}\n";

  // features/images/dialog.ts
  var ICONS = {
    previous: "m15 5-7 7 7 7",
    next: "m9 5 7 7-7 7",
    smaller: "M5 12h14",
    larger: "M12 5v14M5 12h14",
    close: "m6 6 12 12M6 18 18 6"
  };
  function createGalleryDialog(doc) {
    const host = doc.createElement("div");
    host.setAttribute("data-toolbox-image-viewer", "");
    host.setAttribute("data-toolbox-ui", "");
    const root = host.attachShadow({ mode: "open" });
    const style2 = doc.createElement("style");
    style2.textContent = viewer_default;
    const dialog = doc.createElement("dialog");
    dialog.setAttribute("aria-label", tr("图片查看器"));
    const button2 = (command, label4, content) => {
      const el = doc.createElement("button");
      el.type = "button";
      el.dataset.command = command;
      el.append(content);
      el.setAttribute("aria-label", label4);
      el.title = label4;
      return el;
    };
    const stage = doc.createElement("div");
    stage.className = "stage";
    const image = doc.createElement("img");
    image.draggable = false;
    stage.append(image);
    const position = doc.createElement("output");
    position.className = "pill position";
    position.setAttribute("aria-live", "polite");
    const previous = button2("previous", tr("上一张（←）"), icon(doc, ICONS.previous));
    const next = button2("next", tr("下一张（→）"), icon(doc, ICONS.next));
    const close2 = button2("close", tr("关闭（Esc）"), icon(doc, ICONS.close));
    const factor = doc.createElement("output");
    factor.className = "zoom";
    const zoom = doc.createElement("div");
    zoom.className = "pill";
    zoom.append(
      button2("smaller", tr("缩小（−）"), icon(doc, ICONS.smaller)),
      button2("reset", tr("适应窗口（0）"), factor),
      button2("larger", tr("放大（+）"), icon(doc, ICONS.larger))
    );
    const tools = doc.createElement("div");
    tools.className = "tools";
    tools.append(zoom, close2);
    const notice = doc.createElement("div");
    notice.className = "pill notice";
    notice.setAttribute("role", "status");
    dialog.append(stage, position, previous, next, tools, notice);
    root.append(style2, dialog);
    return { host, dialog, stage, image, notice, previous, next, position, factor, close: close2 };
  }

  // features/images/gestures.ts
  function connectGestures(stage, controls2, signal, clicked) {
    const tracked = /* @__PURE__ */ new Map();
    let pressed = null;
    const centered = (clientX, clientY) => {
      const box = stage.getBoundingClientRect();
      return { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 };
    };
    stage.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
        const speed = event.ctrlKey ? 80 : 450;
        const factor = Math.exp(-Math.max(-400, Math.min(400, event.deltaY * unit)) / speed);
        controls2.scale(factor, centered(event.clientX, event.clientY));
      },
      { signal, passive: false }
    );
    stage.addEventListener(
      "pointerdown",
      (event) => {
        if (event.button !== 0 || tracked.size >= 2) return;
        stage.setPointerCapture(event.pointerId);
        const at = centered(event.clientX, event.clientY);
        pressed = tracked.size ? null : at;
        tracked.set(event.pointerId, at);
      },
      { signal }
    );
    stage.addEventListener(
      "pointermove",
      (event) => {
        const old = tracked.get(event.pointerId);
        if (!old) return;
        const current2 = centered(event.clientX, event.clientY);
        if (pressed && Math.hypot(current2.x - pressed.x, current2.y - pressed.y) > 4) pressed = null;
        const partner = [...tracked.entries()].find(([id]) => id !== event.pointerId)?.[1];
        tracked.set(event.pointerId, current2);
        if (!partner) {
          controls2.pan(current2.x - old.x, current2.y - old.y);
          return;
        }
        const from = Math.hypot(partner.x - old.x, partner.y - old.y);
        const to = Math.hypot(partner.x - current2.x, partner.y - current2.y);
        if (from < 1 || to < 1) return;
        const oldMiddle = { x: (old.x + partner.x) / 2, y: (old.y + partner.y) / 2 };
        controls2.scale(to / from, oldMiddle);
        controls2.pan((current2.x - old.x) / 2, (current2.y - old.y) / 2);
      },
      { signal }
    );
    stage.addEventListener("lostpointercapture", (event) => tracked.delete(event.pointerId), {
      signal
    });
    stage.addEventListener("pointercancel", (event) => tracked.delete(event.pointerId), { signal });
    stage.addEventListener(
      "pointerup",
      (event) => {
        tracked.delete(event.pointerId);
        if (pressed) clicked(pressed);
        pressed = null;
      },
      { signal }
    );
    stage.addEventListener(
      "dblclick",
      (event) => controls2.toggle(centered(event.clientX, event.clientY)),
      { signal }
    );
  }

  // features/images/viewport.ts
  var resetView = () => ({ zoom: 1, x: 0, y: 0 });
  function fitImage(image, viewport) {
    if (image.width <= 0 || image.height <= 0) return { width: 0, height: 0 };
    const ratio = Math.min(1, viewport.width / image.width, viewport.height / image.height);
    return { width: image.width * ratio, height: image.height * ratio };
  }
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }
  function boundView(view, base, viewport) {
    const limitX = Math.max(0, (base.width * view.zoom - viewport.width) / 2);
    const limitY = Math.max(0, (base.height * view.zoom - viewport.height) / 2);
    return {
      zoom: view.zoom,
      x: limitX > 0 ? clamp(view.x, -limitX, limitX) : 0,
      y: limitY > 0 ? clamp(view.y, -limitY, limitY) : 0
    };
  }
  function zoomAt(view, zoom, anchor, base, viewport) {
    const next = clamp(zoom, 0.25, 16);
    const ratio = next / view.zoom;
    return boundView(
      {
        zoom: next,
        x: anchor.x - (anchor.x - view.x) * ratio,
        y: anchor.y - (anchor.y - view.y) * ratio
      },
      base,
      viewport
    );
  }
  function covers(view, base, point) {
    return Math.abs(point.x - view.x) <= base.width * view.zoom / 2 && Math.abs(point.y - view.y) <= base.height * view.zoom / 2;
  }

  // features/images/surface.ts
  function originalSize(photo) {
    if (!(photo.width > 0 && photo.height > 0)) return { width: 0, height: 0 };
    const widths = Array.from(
      photo.srcset.matchAll(/\s(\d+)w(?:\s*,|\s*$)/gu),
      (match) => Number(match[1])
    );
    const width = Math.max(photo.width, ...widths);
    return { width, height: width * photo.height / photo.width };
  }
  function watchLoading(ctx, ui, signal, loaded) {
    ui.image.addEventListener("load", loaded, { signal });
    ui.image.addEventListener(
      "error",
      () => {
        ui.notice.textContent = tr("图片地址已失效或暂时无法读取。");
        ctx.diagnose(
          "images.viewer",
          false,
          tr("正文图片地址未能加载，请检查 site/images/photos.ts 的图片来源。")
        );
      },
      { signal }
    );
  }
  function connectSurface(ctx, ui, signal, close2) {
    let view = resetView();
    let natural = { width: 0, height: 0 };
    let viewport = { width: 0, height: 0 };
    let base = { width: 0, height: 0 };
    function draw() {
      view = boundView(view, base, viewport);
      if (ui.image.srcset && base.width > 0) {
        const sizes = `${Math.ceil(base.width * view.zoom)}px`;
        if (sizes !== ui.image.sizes) ui.image.sizes = sizes;
      }
      ui.image.style.width = `${base.width}px`;
      ui.image.style.height = `${base.height}px`;
      ui.image.style.transform = `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;
      ui.factor.value = `${Math.round(view.zoom * 100)}%`;
      ui.stage.classList.toggle("zoomed", view.zoom > 1);
    }
    function measure() {
      viewport = { width: ui.stage.clientWidth, height: ui.stage.clientHeight };
      base = fitImage(natural, viewport);
      draw();
    }
    const controls2 = {
      /** 适应窗口时没有可平移的余地，方向键改用来翻页。 */
      get fitted() {
        return view.zoom <= 1;
      },
      pan(dx, dy) {
        view = { ...view, x: view.x + dx, y: view.y + dy };
        draw();
      },
      scale(factor, around = { x: 0, y: 0 }) {
        view = zoomAt(view, view.zoom * factor, around, base, viewport);
        draw();
      },
      reset() {
        view = resetView();
        draw();
      },
      /** 双击在“适应窗口”和“看细节”之间来回切换。 */
      toggle(around) {
        view = view.zoom === 1 ? zoomAt(view, 2.5, around, base, viewport) : resetView();
        draw();
      },
      select(photo) {
        view = resetView();
        natural = originalSize(photo);
        ui.notice.textContent = tr("正在载入图片…");
        ui.image.alt = photo.alt;
        ui.image.removeAttribute("srcset");
        ui.image.removeAttribute("sizes");
        ui.image.src = photo.src;
        if (photo.srcset) ui.image.srcset = photo.srcset;
        measure();
        if (ui.image.complete && ui.image.naturalWidth > 0) loaded();
      }
    };
    function loaded() {
      if (!ui.image.srcset || !(natural.width > 0 && natural.height > 0)) {
        natural = { width: ui.image.naturalWidth, height: ui.image.naturalHeight };
      }
      ui.notice.textContent = "";
      ctx.diagnose("images.viewer", true, tr("原图已载入，可使用滚轮、拖动和键盘查看。"));
      measure();
    }
    watchLoading(ctx, ui, signal, loaded);
    const observer = new ctx.win.ResizeObserver(measure);
    observer.observe(ui.stage);
    signal.addEventListener("abort", () => observer.disconnect(), { once: true });
    connectGestures(ui.stage, controls2, signal, ({ x, y }) => {
      if (!covers(view, base, { x, y })) close2();
    });
    return controls2;
  }

  // features/images/keys.ts
  var actions = {
    larger: [tr("放大图片"), "Equal,Shift+Equal,NumpadAdd"],
    smaller: [tr("缩小图片"), "Minus,Shift+Minus,NumpadSubtract"],
    reset: [tr("图片复位"), "Digit0,Numpad0,KeyR,Shift+KeyR"],
    left: [tr("图片向左平移"), "ArrowLeft,Shift+ArrowLeft"],
    right: [tr("图片向右平移"), "ArrowRight,Shift+ArrowRight"],
    up: [tr("图片向上平移"), "ArrowUp,Shift+ArrowUp"],
    down: [tr("图片向下平移"), "ArrowDown,Shift+ArrowDown"]
  };
  var entries = Object.entries(actions);
  var imageKeyFields = entries.map(
    ([id, [label4, defaultValue]]) => ({
      key: "image." + id,
      kind: "shortcut",
      label: label4,
      defaultValue
    })
  );
  function physicalCode(event) {
    if (event.code) return event.code;
    const named = {
      "+": "Equal",
      "=": "Equal",
      "-": "Minus",
      _: "Minus",
      "0": "Digit0",
      r: "KeyR",
      R: "KeyR"
    };
    return named[event.key] ?? event.key;
  }
  function imageKey(ctx, event) {
    if (event.isComposing || event.defaultPrevented) return null;
    const pressed = shortcutChord({
      code: physicalCode(event),
      ctrlKey: event.ctrlKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      metaKey: event.metaKey
    });
    if (!pressed) return null;
    for (const [id, [, fallback]] of entries) {
      const spec = ctx.settings.get("image." + id, fallback);
      if (typeof spec === "string" && normalizeShortcuts(spec)?.split(",").includes(pressed))
        return id;
    }
    return null;
  }

  // features/images/viewer.ts
  function returnFocus(target2) {
    if (!target2?.isConnected) return;
    const temporary = target2.tabIndex < 0 && !target2.hasAttribute("tabindex");
    if (temporary) target2.setAttribute("tabindex", "-1");
    target2.focus({ preventScroll: true });
    if (temporary) {
      const restore = () => {
        if (target2.getAttribute("tabindex") === "-1") target2.removeAttribute("tabindex");
      };
      if (target2.ownerDocument.activeElement === target2)
        target2.addEventListener("blur", restore, { once: true });
      else restore();
    }
  }
  function bindGalleryKeys(ctx, dialog, commands, surface, signal) {
    const keys = {
      larger: commands.larger,
      smaller: commands.smaller,
      reset: commands.reset,
      right: () => surface.fitted ? commands.next() : surface.pan(-72, 0),
      left: () => surface.fitted ? commands.previous() : surface.pan(72, 0),
      down: () => surface.pan(0, -72),
      up: () => surface.pan(0, 72)
    };
    function handleKey(e) {
      const binding2 = imageKey(ctx, e);
      const fixed = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
      const action2 = binding2 ? keys[binding2] : fixed && e.key === "Escape" ? commands.close : fixed && e.key === "PageUp" ? commands.previous : fixed && e.key === "PageDown" ? commands.next : null;
      if (!action2) {
        if (!e.composedPath().includes(dialog) && !e.ctrlKey && !e.altKey && !e.metaKey && (e.key.length === 1 || e.key === "Enter" || e.key === "Backspace" || e.key === "Delete")) {
          e.preventDefault();
          e.stopImmediatePropagation();
          dialog.querySelector("button:not([hidden])")?.focus({ preventScroll: true });
        }
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      action2();
    }
    ctx.win.addEventListener("keydown", handleKey, { signal, capture: true });
    dialog.addEventListener("keydown", handleKey, { signal, capture: true });
  }
  function openGallery(ctx, photos, index, origin, closed) {
    const local = new ctx.win.AbortController();
    const ui = createGalleryDialog(ctx.doc);
    const { signal } = local;
    let current2 = index;
    function dispose() {
      if (signal.aborted) return;
      local.abort();
      if (ui.dialog.open) ui.dialog.close();
      ui.host.remove();
      returnFocus(origin);
      closed();
    }
    ctx.doc.body.append(ui.host);
    try {
      ui.dialog.showModal();
      const surface = connectSurface(ctx, ui, signal, dispose);
      const show = (at) => {
        const photo = photos[at];
        if (!photo) return;
        current2 = at;
        ui.previous.hidden = at === 0;
        ui.next.hidden = at === photos.length - 1;
        ui.position.hidden = photos.length === 1;
        ui.position.value = `${at + 1} / ${photos.length}`;
        surface.select(photo);
      };
      const commands = {
        previous: () => show(current2 - 1),
        next: () => show(current2 + 1),
        smaller: () => surface.scale(1 / 1.25),
        larger: () => surface.scale(1.25),
        reset: surface.reset,
        close: dispose
      };
      ui.dialog.addEventListener(
        "click",
        (e) => {
          const command = e.target.closest("button")?.dataset.command;
          if (command && Object.hasOwn(commands, command)) commands[command]();
        },
        { signal }
      );
      bindGalleryKeys(ctx, ui.dialog, commands, surface, signal);
      ui.dialog.addEventListener("keydown", (e) => e.stopPropagation(), { signal });
      ui.dialog.addEventListener(
        "cancel",
        (e) => {
          e.preventDefault();
          dispose();
        },
        { signal }
      );
      ui.dialog.addEventListener("close", dispose, { signal });
      ctx.win.addEventListener("pagehide", dispose, { signal });
      ctx.win.addEventListener("popstate", dispose, { signal });
      ui.close.focus({ preventScroll: true });
      show(index);
      return dispose;
    } catch (error) {
      dispose();
      throw error;
    }
  }

  // features/images/viewer-entry.css
  var viewer_entry_default = "/* 浮在图片右上角。官网的生成图在下方两角已有 Edit 和分享，右上角是空的。 */\n:host {\n  position: fixed;\n  z-index: 40;\n}\nbutton {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 32px;\n  height: 32px;\n  padding: 0;\n  border: 0;\n  border-radius: 16px;\n  background: rgb(0 0 0 / 50%);\n  color: #fff;\n  backdrop-filter: blur(8px);\n  cursor: pointer;\n}\nbutton:hover {\n  background: rgb(0 0 0 / 68%);\n}\nsvg {\n  width: 17px;\n  height: 17px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n";

  // features/images/viewer-entry.ts
  var galleries = /* @__PURE__ */ new WeakMap();
  var ROOM = 120;
  function focusedControl(ctx) {
    let active = ctx.doc.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return active instanceof ctx.win.HTMLElement ? active : null;
  }
  function hoverButton(ctx, open) {
    const { doc, win: win2, signal } = ctx;
    const host = doc.createElement("div");
    host.setAttribute("data-toolbox-ui", "image-viewer-entry");
    const root = host.attachShadow({ mode: "open" });
    const style2 = doc.createElement("style");
    style2.textContent = viewer_entry_default;
    const button2 = doc.createElement("button");
    button2.type = "button";
    button2.title = tr("全屏查看图片");
    button2.setAttribute("aria-label", button2.title);
    button2.append(icon(doc, "M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6"));
    root.append(style2, button2);
    let image = null;
    const hide = () => {
      host.remove();
      image = null;
    };
    doc.addEventListener(
      "pointerover",
      ({ target: target2 }) => {
        if (!(target2 instanceof win2.Element) || target2 === host) return;
        const tile = target2.closest("[data-web-image-tile]");
        const img = imageAtTarget(doc, tile?.querySelector("img") ?? target2);
        const box = img?.getBoundingClientRect();
        if (!img || !box || box.width < ROOM || box.height < ROOM) {
          hide();
          return;
        }
        image = img;
        host.style.top = `${Math.max(64, box.top + 10)}px`;
        host.style.left = `${Math.min(box.right, win2.innerWidth) - 42}px`;
        if (!host.isConnected) doc.body.append(host);
      },
      { signal }
    );
    button2.addEventListener(
      "click",
      () => {
        const selected = image;
        hide();
        if (selected) open(selected);
      },
      { signal }
    );
    doc.addEventListener("scroll", hide, { capture: true, passive: true, signal });
    win2.addEventListener("resize", hide, { signal });
    return hide;
  }
  var viewerFeature = {
    id: "image-viewer",
    name: tr("图片查看器"),
    fields: imageKeyFields,
    description: tr(
      "鼠标移到对话里的图片上，右上角出现全屏查看按钮，可以缩放、拖动和翻看本页其他图片。点图片本身仍打开官网的编辑界面。"
    ),
    actions: [
      {
        id: "images",
        label: tr("查看本页图片"),
        menu: true,
        run: (ctx) => galleries.get(ctx.doc)?.()
      }
    ],
    start(ctx) {
      ctx.diagnose("images.viewer", null, tr("打开正文中的图片后可检验查看器。"));
      let close2 = null;
      const open = (target2) => {
        if (close2) return;
        const photos = conversationPhotos(ctx.doc);
        const at = target2 ? photos.findIndex((photo) => photo.element === target2) : 0;
        if (!photos[at]) {
          ctx.notify(tr("当前可见对话中没有找到正文图片。"));
          ctx.diagnose(
            "images.viewer",
            target2 ? false : null,
            tr("当前可见页未匹配到对应正文图片，识别入口在 site/images/photos.ts。")
          );
          return;
        }
        const origin = target2 ? nativeImageAction(target2) ?? target2 : focusedControl(ctx);
        close2 = openGallery(ctx, photos, at, origin, () => {
          close2 = null;
        });
      };
      galleries.set(ctx.doc, open);
      const hide = hoverButton(ctx, open);
      ctx.doc.addEventListener(
        "click",
        (e) => {
          if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey)
            return;
          if (!(e.target instanceof ctx.win.Element)) return;
          const img = imageAtTarget(ctx.doc, e.target);
          if (!img || nativeImageAction(img)) return;
          e.preventDefault();
          open(img);
        },
        { signal: ctx.signal }
      );
      return () => {
        hide();
        close2?.();
        galleries.delete(ctx.doc);
      };
    }
  };

  // site/react.ts
  function rootOf(fiber) {
    let node = fiber;
    while (node.return) node = node.return;
    return node;
  }
  function committedFiber(element2) {
    const key2 = Object.keys(element2).find((name) => name.startsWith("__reactFiber$"));
    const fiber = key2 ? element2[key2] : null;
    if (!fiber) return null;
    const root = rootOf(fiber);
    const current2 = root.stateNode?.current;
    if (!current2 || current2 === root) return fiber;
    return fiber.alternate && rootOf(fiber.alternate) === current2 ? fiber.alternate : null;
  }
  function* committedProps(element2) {
    let fiber = committedFiber(element2);
    for (let depth = 0; fiber && depth < 150; depth += 1, fiber = fiber.return ?? null) {
      if (fiber.memoizedProps && typeof fiber.memoizedProps === "object") yield fiber.memoizedProps;
    }
  }
  function firstCommittedProps(element2, predicate) {
    for (const props of committedProps(element2)) if (predicate(props)) return props;
    return null;
  }

  // site/turn-metadata.ts
  function object(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value) ? value : null;
  }
  function machineId(value) {
    return typeof value === "string" && /^[a-zA-Z0-9_.:-]{1,160}$/.test(value) ? value : null;
  }
  function routeKind(path, method) {
    const base = /^\/backend-api\/(?:f\/)?(conversation(?:\/(?:prepare|resume|stop|steer_turn))?|steer_turn)\/?$/.exec(
      path
    );
    if (!base) return null;
    const action2 = base[1];
    if (action2?.endsWith("/resume")) return method === "GET" || method === "POST" ? "resume" : null;
    if (method !== "POST") return null;
    if (action2?.endsWith("/prepare")) return "prepare";
    if (action2?.endsWith("steer_turn")) return "steer";
    if (action2?.endsWith("/stop")) return "stop";
    return "send";
  }
  function chatMode(body, pagePath) {
    const declared = machineId(object(body?.conversation_mode)?.kind ?? body?.mode)?.toLowerCase();
    if (declared?.includes("voice") || declared === "live" || /^\/(?:voice|live)(?:\/|$)/.test(pagePath))
      return "live";
    if (declared === "chat" || declared === "primary_assistant") return "chat";
    if (body && (pagePath === "/" || /^\/(?:c|g)\/[^/]+/.test(pagePath))) return "chat";
    return "unknown";
  }
  function bodyObject(body) {
    if (typeof body !== "string" || body.length > 4e6) return null;
    try {
      return object(JSON.parse(body));
    } catch {
      return null;
    }
  }
  function requestMetadata(rawBody, pagePath) {
    const body = bodyObject(rawBody);
    const model = machineId(body?.model);
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const last = messages.findLast((entry) => object(object(entry)?.author)?.role === "user");
    const operation = machineId(body?.action);
    const trigger = machineId(object(body?.turn_attribution)?.turn_trigger);
    const clientRequestId = machineId(body?.client_request_id);
    const parent = machineId(body?.parent_message_id);
    return {
      model,
      ...parent ? { parentMessageId: parent } : {},
      ...typeof body?.conversation_id === "string" && body.parent_message_id === "paginated-root:" + body.conversation_id ? { paginationParent: true } : {},
      effort: machineId(body?.thinking_effort ?? body?.reasoning_effort),
      mode: chatMode(body, pagePath),
      conversationId: machineId(body?.conversation_id),
      messageId: machineId(object(last)?.id ?? body?.user_message_id ?? body?.message_id),
      ...operation ? { operation } : {},
      ...trigger ? { origin: trigger === "composer" ? "composer" : "other" } : {},
      ...clientRequestId ? { clientRequestId } : {},
      ...messages.length && messages.every((m) => {
        const role = object(object(m)?.author)?.role;
        return role === "tool" || role === "assistant";
      }) ? { internalContinuation: true } : {}
    };
  }

  // site/query-cache.ts
  function queryCache(doc) {
    const page = activePage(doc);
    for (const props of committedProps(page.querySelector("header") ?? page)) {
      const provider = object(props.value);
      for (const client of [provider, object(provider?.queryClient)]) {
        if (typeof client?.getQueryCache !== "function") continue;
        const cache = object(client.getQueryCache());
        if (typeof cache?.findAll === "function" && typeof cache.find === "function")
          return cache;
      }
    }
    return null;
  }

  // site/images/prompt-source.ts
  var FILE = /^(?:sediment|file-service):\/\/(file[-_][\w-]+)/u;
  var fileId = (value) => typeof value === "string" ? FILE.exec(value)?.[1] ?? null : null;
  function photoFile(img) {
    const source = (props2) => fileId(object(props2.image)?.src) ?? fileId(object(props2.item)?.src);
    const props = firstCommittedProps(img, (candidate) => source(candidate) !== null);
    return props && source(props);
  }
  function promptsInMessage(message) {
    const parts = object(object(message)?.content)?.parts;
    if (!Array.isArray(parts)) return [];
    return parts.flatMap((part) => {
      const file = fileId(object(part)?.asset_pointer);
      const prompt = object(object(object(part)?.metadata)?.dalle)?.prompt;
      return file && typeof prompt === "string" && prompt.trim() ? [[file, prompt.trim()]] : [];
    });
  }
  function cachedPrompts(doc) {
    const chat = activeConversation(doc);
    const query2 = chat && queryCache(doc)?.find({ queryKey: ["chatgpt-conversation", chat], exact: true });
    const mapping = object(object(query2 && query2.state.data)?.mapping) ?? {};
    return new Map(Object.values(mapping).flatMap((node) => promptsInMessage(object(node)?.message)));
  }

  // site/turn-stream.ts
  var TurnStreamBoundary = class {
    terminal = false;
    failed = false;
    finalAssistant = false;
    transportDone = false;
    messageStreamComplete = false;
    conversationId = null;
    /** 本轮生成的图片文件编号和对应的提示词。 */
    imagePrompts = [];
    frames = 0;
    line = "";
    data = "";
    skip = false;
    nonemptyLine = false;
    previousCR = false;
    get cleanStream() {
      return this.frames > 0 && !this.failed && !this.nonemptyLine && !this.data && !this.skip;
    }
    /** 官网在完整的 message_stream_complete、[DONE] 后主动取消 fetch。此时浏览器抛出的
     * AbortError 是正常收尾。一段文字完成、单独的 [DONE] 或截断的帧均不满足此条件。 */
    get protocolComplete() {
      return this.cleanStream && this.transportDone && (this.messageStreamComplete || this.terminal);
    }
    push(text) {
      let start3 = 0;
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (this.previousCR && ch === "\n") {
          this.previousCR = false;
          start3 = i + 1;
          continue;
        }
        this.previousCR = ch === "\r";
        if (ch !== "\r" && ch !== "\n") continue;
        this.append(text.slice(start3, i));
        this.endLine();
        start3 = i + 1;
      }
      this.append(text.slice(start3));
    }
    append(fragment) {
      if (!fragment) return;
      this.nonemptyLine = true;
      if (this.skip) return;
      if (this.line.length + this.data.length + fragment.length > 48e3) {
        this.skip = true;
        this.line = "";
        this.data = "";
        return;
      }
      this.line += fragment;
    }
    endLine() {
      if (this.skip) {
        this.skip = this.nonemptyLine;
        this.nonemptyLine = false;
        this.line = "";
        this.data = "";
        return;
      }
      if (this.line === "") {
        this.commit();
        this.data = "";
      } else if (this.line.startsWith("data:")) {
        this.data += (this.data ? "\n" : "") + this.line.slice(5).trimStart();
      }
      this.line = "";
      this.nonemptyLine = false;
    }
    commit() {
      const raw = this.data;
      if (raw) this.frames += 1;
      if (raw === "[DONE]") {
        this.transportDone = true;
        return;
      }
      if (!raw || !this.messageStreamComplete && !/conversation_id|"status"|turn_complete|turn_state|message_stream_complete|response\.completed|"error"/.test(
        raw
      ))
        return;
      let value;
      try {
        value = object(JSON.parse(raw));
      } catch {
        return;
      }
      if (!value) return;
      this.conversationId = machineId(value.conversation_id) ?? this.conversationId;
      if (value.error) this.failed = true;
      if (value.type === "message_stream_complete") {
        this.messageStreamComplete = true;
        this.transportDone = false;
      } else if (this.messageStreamComplete && value.type !== "conversation_detail_metadata" && value.type !== "server_ste_metadata") {
        this.messageStreamComplete = false;
      }
      const message = object(value.message);
      this.imagePrompts.push(...promptsInMessage(object(value.v)?.message ?? message));
      const role = object(message?.author)?.role;
      if (message?.status === "in_progress" || value.turn_state === "in_progress") {
        this.terminal = false;
        this.messageStreamComplete = false;
        this.transportDone = false;
        this.finalAssistant = false;
      }
      if (role === "assistant" || role === "tool") {
        this.finalAssistant = role === "assistant" && message?.channel === "final" && message.status === "finished_successfully";
      }
      if (value.type === "turn_complete" || value.type === "response.completed" || value.turn_state === "complete") {
        this.terminal = true;
      }
    }
  };

  // site/sending/inline-edit.ts
  function observeInlineEdit(doc) {
    const scope = new doc.defaultView.AbortController();
    const options = { capture: true, passive: true, signal: scope.signal };
    let pending = null;
    function cancel() {
      pending = null;
    }
    doc.defaultView.addEventListener("pagehide", cancel, options);
    for (const name of ["pointerdown", "focusin", "beforeinput"])
      doc.addEventListener(
        name,
        (e) => {
          if (pending && e.target instanceof doc.defaultView.Node && composer(doc)?.contains(e.target))
            cancel();
        },
        options
      );
    doc.addEventListener(
      "submit",
      (event) => {
        const form = userMessageEditForm(doc, event.target);
        const conversation = form && activeConversation(doc);
        pending = conversation ? { conversation, at: Date.now() } : null;
      },
      options
    );
    function identify(event) {
      if (event.kind !== "prepare" && event.kind !== "send" || event.origin || event.internalContinuation)
        return;
      const chat = activeConversation(doc);
      if (!chat || event.conversationId && event.conversationId !== chat) return;
      if (pending && (event.at - pending.at > 15e3 || chat !== pending.conversation)) cancel();
      if (event.kind === "prepare") {
        if (pending || activePage(doc).querySelector(USER_UNIT_SELECTOR + " form"))
          event.origin = "message-edit";
        return;
      }
      if (!pending || event.operation !== "next" || event.conversationId !== pending.conversation || !event.messageId)
        return;
      event.origin = "message-edit";
      cancel();
    }
    return { identify, stop: () => scope.abort() };
  }

  // site/turn-requests.ts
  var hubs = /* @__PURE__ */ new WeakMap();
  function forWindow(win2) {
    let hub = hubs.get(win2);
    if (!hub) {
      hub = new RequestHub(win2);
      hubs.set(win2, hub);
    }
    return hub;
  }
  function guardTurnRequests(win2, signal, check) {
    if (signal.aborted) return () => {
    };
    const hub = forWindow(win2);
    const unsubscribe = () => {
      signal.removeEventListener("abort", unsubscribe);
      hub.removeGuard(check);
    };
    hub.addGuard(check);
    signal.addEventListener("abort", unsubscribe, { once: true });
    return unsubscribe;
  }
  function observeTurnRequests(win2, signal, listener, onError = (message) => win2.console.warn(tr("[工具箱·发送观察]"), message), options = {}) {
    if (signal.aborted) return () => {
    };
    const hub = forWindow(win2);
    const lifetime2 = new AbortController();
    const subscription = {
      listener,
      error: onError,
      streams: options.streams ?? true,
      blocked: options.blocked,
      signal: lifetime2.signal
    };
    const unsubscribe = () => {
      signal.removeEventListener("abort", unsubscribe);
      lifetime2.abort();
      hub.remove(subscription);
    };
    hub.add(subscription);
    signal.addEventListener("abort", unsubscribe, { once: true });
    return unsubscribe;
  }
  var RequestHub = class {
    subscribers = /* @__PURE__ */ new Set();
    guards = /* @__PURE__ */ new Set();
    readers = /* @__PURE__ */ new Set();
    win;
    previous;
    wrapper;
    inlineEdit;
    generation = 0;
    constructor(win2) {
      this.win = win2;
      this.previous = win2.fetch;
      const hub = this;
      this.wrapper = function(input2, init) {
        const checked = hub.guards.size ? hub.describeSafely(input2, init) : null;
        if (checked) {
          const reason = hub.check(checked);
          if (reason) {
            hub.blocked(checked, reason);
            return Promise.reject(new DOMException(reason, "AbortError"));
          }
        }
        const args = arguments.length === 1 ? [input2] : [input2, init];
        const response = Reflect.apply(hub.previous, this, args);
        if (hub.subscribers.size) {
          const event = checked ?? hub.describeSafely(input2, init);
          if (event) hub.afterDispatch(event, response);
        }
        return response;
      };
      win2.fetch = this.wrapper;
    }
    add(subscription) {
      this.subscribers.add(subscription);
    }
    addGuard(check) {
      this.inlineEdit ??= observeInlineEdit(this.win.document);
      this.guards.add(check);
    }
    removeGuard(check) {
      if (!this.guards.delete(check)) return;
      if (!this.guards.size) {
        this.inlineEdit?.stop();
        this.inlineEdit = void 0;
      }
      this.releaseIfUnused();
    }
    remove(subscription) {
      if (this.subscribers.delete(subscription)) this.releaseIfUnused();
    }
    check(event) {
      if (event.kind === "resume") return null;
      this.inlineEdit?.identify(event);
      for (const guard of this.guards) {
        try {
          const reason = guard({ ...event });
          if (reason) return reason;
        } catch {
          this.warn(tr("模型预设的发前核验未完成。"));
          return tr("模型预设无法核实，请切回官网档位后重试。");
        }
      }
      return null;
    }
    releaseIfUnused() {
      if (![...this.subscribers].some((sub) => sub.streams)) {
        for (const reader of this.readers) {
          this.readers.delete(reader);
          void reader.cancel().catch(() => this.warn(tr("流副本已失效，读取器将在结束时释放。")));
        }
      }
      if (this.subscribers.size) return;
      this.generation += 1;
      if (this.guards.size) return;
      if (this.win.fetch === this.wrapper) {
        this.win.fetch = this.previous;
        hubs.delete(this.win);
      }
    }
    describeSafely(input2, init) {
      try {
        return this.describe(input2, init);
      } catch {
        this.warn(tr("网页请求信息不可读取，本次观察已跳过。"));
        return null;
      }
    }
    afterDispatch(event, response) {
      const generation = this.generation;
      this.emit(event);
      void response.then(
        (result) => {
          if (generation !== this.generation) return;
          const received = {
            ...event,
            phase: "response",
            at: Date.now(),
            httpStatus: result.status
          };
          this.emit(received);
          if ([...this.subscribers].some((sub) => sub.streams) && result.ok && result.headers.get("content-type")?.toLowerCase().includes("text/event-stream")) {
            void this.watchStream(received, result, generation);
          }
        },
        () => {
          if (generation === this.generation)
            this.emit({ ...event, phase: "network-error", at: Date.now() });
        }
      ).catch(() => this.warn(tr("官网响应信息不可读取，本次状态保持未知。")));
    }
    describe(input2, init) {
      const request = typeof input2 === "object" && "url" in input2 ? input2 : null;
      const address = request ? request.url : String(input2);
      const url = new URL(address, this.win.location.href);
      if (url.origin !== this.win.location.origin) return null;
      const kind = routeKind(url.pathname, (init?.method ?? request?.method ?? "GET").toUpperCase());
      if (!kind) return null;
      const now = Date.now();
      return {
        kind,
        phase: "dispatch",
        at: now,
        dispatchedAt: now,
        requestId: this.win.crypto.randomUUID(),
        ...requestMetadata(init?.body, this.win.location.pathname),
        terminal: false,
        httpStatus: null
      };
    }
    async watchStream(event, response, generation) {
      let reader;
      const boundary2 = new TurnStreamBoundary();
      try {
        reader = response.clone().body?.getReader();
        if (!reader) return;
        this.readers.add(reader);
        const decoder = new TextDecoder("utf-8", { fatal: true });
        for (; ; ) {
          const chunk = await reader.read();
          if (chunk.done || generation !== this.generation) break;
          boundary2.push(decoder.decode(chunk.value, { stream: true }));
          if (boundary2.protocolComplete) {
            void reader.cancel().catch(() => void 0);
            break;
          }
        }
        if (generation !== this.generation || !this.readers.has(reader)) return;
        boundary2.push(decoder.decode());
        this.emit({
          ...event,
          phase: boundary2.cleanStream ? "stream-end" : "stream-error",
          at: Date.now(),
          terminal: boundary2.cleanStream && (boundary2.terminal || boundary2.protocolComplete),
          finalAssistant: boundary2.cleanStream && boundary2.finalAssistant,
          cleanStream: boundary2.cleanStream,
          transportDone: boundary2.transportDone,
          conversationId: boundary2.conversationId ?? event.conversationId,
          imagePrompts: boundary2.imagePrompts
        });
      } catch {
        if (reader) void reader.cancel().catch(() => this.warn(tr("流副本已失效。")));
        if (generation === this.generation)
          this.emit({
            ...event,
            phase: "stream-error",
            at: Date.now(),
            imagePrompts: boundary2.imagePrompts
          });
      } finally {
        if (reader) {
          this.readers.delete(reader);
          reader.releaseLock();
        }
      }
    }
    emit(event) {
      for (const subscriber of this.subscribers) {
        if (!subscriber.streams && (event.phase === "stream-end" || event.phase === "stream-error"))
          continue;
        try {
          subscriber.listener({ ...event });
        } catch {
          this.notifyError(subscriber, tr("观察回调未完成，官网请求已照常处理。"));
        }
      }
    }
    blocked(event, reason) {
      for (const subscriber of this.subscribers) {
        try {
          subscriber.blocked?.({ ...event }, reason);
        } catch {
          this.notifyError(subscriber, tr("未能通知本地发送已暂停。"));
        }
      }
    }
    warn(message) {
      for (const subscriber of this.subscribers) this.notifyError(subscriber, message);
    }
    notifyError(subscriber, message) {
      try {
        subscriber.error(message);
      } catch {
        this.win.console.warn(tr("[工具箱·发送观察] 诊断监听不可用"));
      }
    }
  };

  // features/images/prompts.css
  var prompts_default = "/* 跟在回复操作栏下面，字号和颜色与操作栏的时间一致。 */\n[data-cgt-image-prompts] {\n  max-width: 100%;\n  margin: 2px 0 8px;\n  color: var(--text-secondary, GrayText);\n  font-size: 13px;\n  line-height: 20px;\n}\n[data-cgt-image-prompts] summary {\n  width: fit-content;\n  cursor: pointer;\n}\n[data-cgt-image-prompts] summary:hover {\n  color: var(--text-primary, CanvasText);\n}\n[data-cgt-image-prompts] section {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  margin-top: 6px;\n  padding: 8px 8px 8px 12px;\n  border-radius: 12px;\n  background: color-mix(in srgb, currentColor 7%, transparent);\n}\n[data-cgt-image-prompts] p {\n  flex: 1;\n  min-width: 0;\n  margin: 0;\n  color: var(--text-primary, CanvasText);\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n[data-cgt-image-prompts] button {\n  flex: none;\n  padding: 0 8px;\n  border-radius: 6px;\n  cursor: pointer;\n}\n[data-cgt-image-prompts] button:hover {\n  background: color-mix(in srgb, currentColor 12%, transparent);\n}\n";

  // features/images/prompts.ts
  var NOTE = "data-cgt-image-prompts";
  function promptNote(ctx, prompts2) {
    const { doc } = ctx;
    const note = doc.createElement("details");
    note.setAttribute(NOTE, "");
    note.setAttribute("data-toolbox-ui", "");
    note.setAttribute("data-markdown-copy", "exclude");
    const summary = doc.createElement("summary");
    summary.textContent = tr("生图提示词");
    note.append(summary);
    for (const prompt of prompts2) {
      const section = doc.createElement("section");
      const text = doc.createElement("p");
      text.textContent = prompt;
      const copy = doc.createElement("button");
      copy.type = "button";
      copy.textContent = tr("复制");
      copy.onclick = async () => {
        try {
          await ctx.win.navigator.clipboard.writeText(prompt);
          copy.textContent = tr("已复制");
        } catch {
          copy.textContent = tr("复制失败");
        }
        ctx.win.setTimeout(() => copy.textContent = tr("复制"), 1500);
      };
      section.append(text, copy);
      note.append(section);
    }
    return note;
  }
  var promptFeature = {
    id: "image-prompt",
    name: tr("生图提示词"),
    description: tr("生成的图片下面可以展开官网实际使用的提示词，并能复制。"),
    start(ctx) {
      const { doc } = ctx;
      const known = /* @__PURE__ */ new Map();
      const shown2 = /* @__PURE__ */ new WeakMap();
      const style2 = doc.createElement("style");
      style2.textContent = prompts_default;
      function update(turn) {
        const files = new Set(
          Array.from(turn.querySelectorAll("img"), photoFile).filter((file) => file !== null)
        );
        if (!files.size) return;
        if ([...files].some((file) => !known.has(file)))
          for (const [file, prompt] of cachedPrompts(doc)) known.set(file, prompt);
        const prompts2 = [...new Set([...files].flatMap((file) => known.get(file) ?? []))];
        const key2 = prompts2.join("\n\n");
        const old = turn.querySelector(`:scope > [${NOTE}]`);
        if (!prompts2.length || old && shown2.get(turn) === key2) return;
        if (!style2.isConnected) (doc.head ?? doc.documentElement).append(style2);
        const note = promptNote(ctx, prompts2);
        shown2.set(turn, key2);
        if (old) old.replaceWith(note);
        else turn.append(note);
        ctx.diagnose("images.prompt", true, tr("已从官网的对话数据里取到提示词。"));
      }
      ctx.diagnose("images.prompt", null, tr("打开含有生成图片的对话后可检验。"));
      doc.addEventListener(
        "load",
        (event) => {
          const target2 = event.target;
          const turn = target2 instanceof ctx.win.HTMLImageElement && target2.closest(TURN_SELECTOR);
          if (turn) update(turn);
        },
        { capture: true, signal: ctx.signal }
      );
      ctx.onCleanup(
        observeTurnRequests(ctx.win, ctx.signal, ({ imagePrompts }) => {
          if (!imagePrompts?.length) return;
          for (const [file, prompt] of imagePrompts) known.set(file, prompt);
          turns(doc).slice(-2).forEach(update);
        })
      );
      turns(doc).forEach(update);
      return () => {
        style2.remove();
        for (const note of doc.querySelectorAll(`[${NOTE}]`)) note.remove();
      };
    }
  };

  // site/images/sketch-surface.ts
  var CANVAS = '[role="dialog"] canvas[role="application"]';
  function sketchDialogs(root) {
    const inside = Array.from(root.querySelectorAll(CANVAS));
    if (root.nodeType === 1 && root.matches(CANVAS)) inside.push(root);
    return inside.flatMap((canvas) => canvas.closest('[role="dialog"]') ?? []);
  }

  // features/images/sketch.css
  var sketch_default = "/* 官网弹窗用 translate 居中，宽高写在行内并限制为正方形，这里一并放开。\n   画布由官网按容器尺寸自行重排，画过的内容会跟着放大。 */\n[data-cgt-sketch-full] {\n  inset: 0 !important;\n  width: 100% !important;\n  height: 100% !important;\n  aspect-ratio: auto !important;\n  translate: none !important;\n  border-radius: 0 !important;\n}\n/* 紧挨官网的关闭按钮，大小和它一致。 */\n[data-cgt-sketch-toggle] {\n  position: absolute;\n  z-index: 31;\n  inset: 12px auto auto 50px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  width: 36px;\n  height: 36px;\n  border-radius: 18px;\n  color: var(--text-secondary, GrayText);\n  cursor: pointer;\n}\n[data-cgt-sketch-toggle]:hover {\n  background: color-mix(in srgb, currentColor 12%, transparent);\n}\n[data-cgt-sketch-toggle] svg {\n  width: 18px;\n  height: 18px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.8;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n";

  // features/images/sketch.ts
  var FULL = "data-cgt-sketch-full";
  var TOGGLE = "data-cgt-sketch-toggle";
  var EXPAND = "M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6";
  var SHRINK = "M19 11h-6V5M5 13h6v6M13 11l6-6M11 13l-6 6";
  var sketchFeature = {
    id: "sketch-fullscreen",
    name: tr("Sketch 绘图全屏"),
    description: tr(
      "官网 Sketch 画板的关闭键旁边多一个按钮，让画板铺满窗口。按 Esc 先还原，再按才关闭。"
    ),
    start(ctx) {
      const { doc, win: win2, signal } = ctx;
      ctx.diagnose("images.sketch", null, tr("打开官网 Sketch 后可检验。"));
      const style2 = doc.createElement("style");
      style2.textContent = sketch_default;
      function enhance(dialog) {
        if (dialog.querySelector(`[${TOGGLE}]`)) return;
        if (!style2.isConnected) (doc.head ?? doc.documentElement).append(style2);
        const toggle = doc.createElement("button");
        toggle.type = "button";
        toggle.setAttribute(TOGGLE, "");
        toggle.setAttribute("data-toolbox-ui", "");
        const render = () => {
          const full = dialog.hasAttribute(FULL);
          toggle.title = full ? tr("还原画板（Esc）") : tr("画板铺满窗口");
          toggle.setAttribute("aria-label", toggle.title);
          toggle.replaceChildren(icon(doc, full ? SHRINK : EXPAND));
        };
        toggle.onclick = () => {
          dialog.toggleAttribute(FULL);
          render();
        };
        render();
        dialog.append(toggle);
        ctx.diagnose("images.sketch", true, tr("已在官网 Sketch 画板上加入铺满按钮。"));
      }
      const observer = new win2.MutationObserver((records2) => {
        for (const { addedNodes } of records2)
          for (const node of addedNodes)
            if (node instanceof win2.Element) sketchDialogs(node).forEach(enhance);
      });
      observer.observe(doc, { childList: true, subtree: true });
      sketchDialogs(doc).forEach(enhance);
      win2.addEventListener(
        "keydown",
        (event) => {
          if (event.key !== "Escape" || event.isComposing) return;
          const toggle = doc.querySelector(`[${FULL}] > [${TOGGLE}]`);
          if (!toggle) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          toggle.click();
        },
        { capture: true, signal }
      );
      return () => {
        observer.disconnect();
        style2.remove();
        for (const toggle of doc.querySelectorAll(`[${TOGGLE}]`)) toggle.remove();
        for (const dialog of doc.querySelectorAll(`[${FULL}]`)) dialog.removeAttribute(FULL);
      };
    }
  };

  // features/images/index.ts
  var features = [viewerFeature, promptFeature, sketchFeature];
  var images_default = features;

  // site/timeline-tail.ts
  function bag(value) {
    return value && typeof value === "object" ? value : null;
  }
  function matchesConversation(anchor, id, path) {
    if (!path || id === path) return true;
    if (typeof id !== "string" || !id.startsWith("local-chatgpt:")) return false;
    const owner = firstCommittedProps(
      anchor,
      (p) => typeof p.scrollStateConversationId === "string" && "composerConversationId" in p
    );
    return owner?.conversationId === id && owner.composerConversationId === id && owner.scrollStateConversationId === path;
  }
  function timelineTail(doc, includeText = false) {
    const mounted = turns(doc);
    const anchor = mounted.at(-1);
    const visible = {
      element: anchor,
      key: anchor?.getAttribute("data-turn-key") ?? null,
      state: null,
      userId: null,
      userText: null,
      output: false,
      thinking: false,
      finalAnswer: false
    };
    if (!anchor) return visible;
    const props = firstCommittedProps(
      anchor,
      (p) => Array.isArray(p.rows) && typeof p.onTurnLayoutReady === "function"
    );
    const rows = props?.rows;
    const row = Array.isArray(rows) ? bag(rows.at(-1)) : null;
    const turn = bag(row?.turn);
    const path = activeConversation(doc);
    if (!row || !turn || row.isMostRecentTurn !== true || typeof row.turnKey !== "string" || typeof turn.status !== "string" || !Array.isArray(turn.items) || !matchesConversation(anchor, row.conversationId, path))
      return visible;
    const user = bag(turn.items.find((item) => bag(item)?.type === "user-message"));
    if (typeof user?.messageId !== "string") return visible;
    const tail = bag(turn.items.at(-1));
    return {
      element: mounted.findLast((n) => n.getAttribute("data-turn-key") === row.turnKey),
      key: row.turnKey,
      state: turn.status,
      userId: user.messageId,
      // 只在确认一条已提交队首时取用户文字；计时、诊断和日志只需要语义标记。
      userText: includeText && typeof user.message === "string" ? user.message : null,
      output: turn.items.some((item) => {
        const p = bag(item);
        return p?.type === "assistant-message" && typeof p.content === "string" && p.content.length > 0;
      }),
      thinking: turn.status === "in_progress" && tail?.type === "chatgpt-reasoning-group",
      finalAnswer: turn.status === "complete" && row.hasStreamingFinalText === false && row.showPendingLoadingMessage === false && !row.errorMessage && tail?.type === "assistant-message" && tail.phase === "final_answer" && tail.completed === true
    };
  }

  // site/sending/native-mode.ts
  function nativeSubmissionMode(doc) {
    const form = composer(doc);
    if (!form) return null;
    const props = firstCommittedProps(
      form,
      (value) => typeof value.isSteeringEnabled === "boolean" && typeof value.isStreaming === "boolean" && typeof value.isSubmitting === "boolean" && typeof value.canQueueNativeAnswerSubmission === "boolean" && typeof value.onSubmit === "function"
    );
    if (!props) return null;
    const busy = props.isStreaming === true || props.isSubmitting === true || props.isStopping === true;
    return {
      busy,
      submitBlocked: !!(props.isSubmitting || props.isStopping || props.disableSubmit || props.readOnly),
      streamingReply: props.isStreaming === true && !props.isSubmitting && !props.isStopping,
      steer: busy && props.isSteeringEnabled === true && props.isStopping === false && props.canQueueNativeAnswerSubmission === false && props.disableSubmit !== true && props.readOnly !== true
    };
  }

  // site/sending.ts
  var STOP = /^(?:stop(?: (?:generating|streaming|response|responding))?|停止(?:生成|回复|响应)?)$/iu;
  var STEER = /^(?:steer(?: (?:turn|response))?|guide (?:the )?response|插话|引导(?:当前)?回复)$/iu;
  var BACKGROUND = /^(?:send(?: message)? in (?:the )?background|background send|(?:在)?后台发送(?:消息)?)$/iu;
  var SEND = /^(?:send(?: message| prompt)?|submit|发送(?:消息|提示词)?)$/iu;
  var TURN_STATE = "[data-talvt-turn-state]";
  function label(button2) {
    return (button2.getAttribute("aria-label") || button2.title || button2.textContent || "").trim();
  }
  function usable(button2) {
    return !!button2 && button2.isConnected && !button2.disabled && button2.getAttribute("aria-disabled") !== "true" && !button2.closest('[hidden],[inert],[aria-hidden="true"]') && button2.checkVisibility();
  }
  function actionOfButton(doc, button2) {
    const form = composer(doc);
    if (!form || !(form.contains(button2) || button2.form === form)) return null;
    return classify(button2, () => nativeSubmissionMode(doc));
  }
  function isComposerSendButton(doc, button2) {
    const form = composer(doc);
    return !!form && button2.form === form && classify(button2, () => null) === "send" && usable(button2);
  }
  function classify(button2, mode) {
    const name = label(button2);
    if (STOP.test(name)) return "stop";
    if (STEER.test(name)) return "steer";
    if (BACKGROUND.test(name)) return "background";
    if (button2.getAttribute("type") !== "submit" || !SEND.test(name) && name !== "") return null;
    return mode()?.steer ? "steer" : "send";
  }
  function actionButton(doc, wanted, knownMode) {
    const form = composer(doc);
    if (!form) return null;
    let mode = knownMode;
    const readMode = () => {
      if (mode === void 0) mode = nativeSubmissionMode(doc);
      return mode;
    };
    for (const button2 of form.querySelectorAll("button")) {
      if (classify(button2, readMode) === wanted && usable(button2)) return button2;
    }
    return null;
  }
  function submitButtonForEvent(doc, event) {
    const form = composer(doc);
    if (!form || event.type !== "submit" || event.target !== form) return null;
    const button2 = event.submitter;
    if (button2 instanceof doc.defaultView.HTMLButtonElement && button2.form === form) return button2;
    return actionButton(doc, "steer") ?? actionButton(doc, "send");
  }
  function availableComposerSubmission(doc) {
    const mode = nativeSubmissionMode(doc);
    if (!mode || mode.submitBlocked || mode.busy && !mode.steer) return null;
    return actionButton(doc, mode.steer ? "steer" : "send", mode);
  }
  function stateOf(turn) {
    return turn?.getAttribute("data-talvt-turn-state") ?? turn?.querySelector(TURN_STATE)?.getAttribute("data-talvt-turn-state") ?? null;
  }
  function readSendState(doc, options) {
    const tail = options?.tail ?? timelineTail(doc, options?.includeUserText);
    const last = tail.element;
    const state = tail.state ?? stateOf(last);
    const unit = last?.matches(USER_UNIT_SELECTOR) ? last : last?.querySelector(USER_UNIT_SELECTOR);
    const bubble = options?.includeUserText ? last?.querySelector(USER_BUBBLE_SELECTOR) : null;
    const rawId = tail.userId ?? unit?.getAttribute("data-chatgpt-search-message-ids") ?? "";
    const mode = nativeSubmissionMode(doc);
    const turnBusy = ["running", "pending", "streaming", "in_progress"].includes(state ?? "");
    const stillResponding = turnBusy || tail.finalAnswer && mode?.streamingReply;
    return {
      nativeReply: stillResponding ? "responding" : tail.finalAnswer && mode && !mode.busy ? "complete" : void 0,
      busy: mode?.busy === true || !!actionButton(doc, "stop", mode) || !!actionButton(doc, "steer", mode) || turnBusy,
      complete: state === "complete",
      failed: ["failed", "error", "cancelled", "canceled", "stopped", "interrupted"].includes(
        state ?? ""
      ),
      turnKey: tail.key,
      userId: /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(rawId) ? rawId : null,
      userText: tail.userText ?? (bubble ? bubble.innerText ?? bubble.textContent : null),
      imageReady: !!last && state === "complete" && !!loadedGeneratedImage(last)
    };
  }

  // site/input/attachment-state.ts
  var visibleTray = "[data-composer-attachments][data-visible-attachments]";
  var removeName = /^(?:remove\s+|移除\s*|删除\s*)(.+)$/iu;
  function attachmentUploadInProgress(doc) {
    return !!composer(doc)?.querySelector(visibleTray)?.querySelector('[role="progressbar"],progress,[aria-busy="true"]');
  }
  function observeAttachmentReadiness(form, check) {
    const observer = new form.ownerDocument.defaultView.MutationObserver(check);
    observer.observe(form, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "disabled",
        "aria-disabled",
        "aria-label",
        "aria-busy",
        "role",
        "data-visible-attachments"
      ]
    });
    return observer;
  }
  function attachmentSources(doc) {
    const surface = composer(doc) ?? activePage(doc).querySelector("[data-composer-body]");
    if (!surface) return [];
    const tray = surface.querySelector(visibleTray);
    if (tray) {
      const buttons = [...tray.querySelectorAll("button[aria-label]")].filter(
        (button2) => removeName.test(button2.getAttribute("aria-label") ?? "")
      );
      if (buttons.length) return buttons;
    }
    const files = [...surface.querySelectorAll('input[type="file"]')].flatMap(
      (input2) => Array.from(input2.files ?? [])
    );
    if (files.length) return files;
    if (tray) return [tray];
    const chips = [
      ...surface.querySelectorAll(
        "[data-attachment-id],[data-composer-attachment-id],button[data-remove-attachment]"
      )
    ];
    if (chips.length) return chips;
    return [...surface.querySelectorAll("button[aria-label]")].filter(
      (button2) => /^(?:remove (?:file|attachment|image)|移除(?:文件|附件|图片))/i.test(
        button2.getAttribute("aria-label") ?? ""
      )
    );
  }
  function hasAttachments(doc) {
    return attachmentSources(doc).length > 0;
  }
  function draftAttachments(doc) {
    return attachmentSources(doc).map((source) => {
      if (!("getAttribute" in source)) return { identity: source, name: source.name };
      const name = removeName.exec(source.getAttribute("aria-label") ?? "")?.[1];
      for (const props of committedProps(source)) {
        const attachment = props.attachment;
        if (attachment && typeof attachment === "object" && "uploadId" in attachment && typeof attachment.uploadId === "string" && attachment.uploadId) {
          const file = { identity: attachment.uploadId, name };
          if ("isBigPaste" in attachment && attachment.isBigPaste === true) {
            file.pastedTextStatus = "status" in attachment && typeof attachment.status === "string" ? attachment.status : "unknown";
          }
          return file;
        }
      }
      return { identity: source, name };
    });
  }
  function sameDraftAttachments(before, after) {
    return before.length === after.length && before.every((a, index) => {
      const b = after[index];
      if (a.identity === b.identity) return true;
      if (typeof a.identity === "string" && typeof b.identity === "string") return false;
      return !!a.name && a.name === b.name;
    });
  }

  // site/input/controls.ts
  function temporaryChat(doc) {
    if (new URL(doc.location.href).searchParams.get("temporary-chat") === "true") return true;
    return !!activePage(doc).querySelector(
      '[data-temporary-chat="true"],[data-is-temporary-chat="true"]'
    );
  }
  function draftField(doc) {
    if (!isDots(doc)) return editor(doc);
    return activePage(doc).querySelector(`[data-composer-body] ${EDITOR_SELECTOR}`);
  }
  function inputSurface(doc) {
    return isDots(doc) ? draftField(doc)?.closest("[data-composer-body]") ?? null : composer(doc);
  }
  function enabledAction(root, label4) {
    if (!root) return null;
    for (const button2 of root.querySelectorAll("button")) {
      const name = button2.getAttribute("aria-label") ?? button2.title;
      if (!label4.test(name.trim())) continue;
      if (button2.disabled || button2.getAttribute("aria-disabled") === "true" || button2.checkVisibility?.() === false)
        continue;
      return button2;
    }
    return null;
  }
  function nativeSendButton(doc) {
    if (!isDots(doc)) return actionButton(doc, "send");
    return enabledAction(inputSurface(doc), /^(?:send(?: message| prompt)?|发送(?:消息|提示词)?)$/i);
  }
  function backgroundButton(doc) {
    return isDots(doc) ? null : actionButton(doc, "background");
  }
  function copiedUserPrompt(doc, target2) {
    if (!(target2 instanceof doc.defaultView.Element)) return null;
    const button2 = target2.closest("button");
    if (!button2 || !/^(copy(?: message| prompt)?|复制(?:消息|提示词)?)$/i.test(
      (button2.ariaLabel ?? button2.title).trim()
    ))
      return null;
    const part = button2.closest('[data-chatgpt-search-unit-key$=":user"]');
    return part?.querySelector(USER_BUBBLE_SELECTOR)?.innerText || null;
  }
  function selectedUserText(doc) {
    const selection = doc.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    const node = range.commonAncestorContainer;
    const element2 = node.nodeType === 1 ? node : node.parentElement;
    return element2?.closest(USER_BUBBLE_SELECTOR) ? selection.toString() || null : null;
  }
  var DICTATION_CONTROLS = "[data-dictation-recording-controls]";
  function isDictationEnd(button2) {
    return /^(?:cancel dictation|stop dictation|取消听写|停止听写|取消录音|停止录音)$/iu.test(
      button2.getAttribute("aria-label")?.trim() ?? ""
    );
  }
  function isDictationSend(doc, button2, recording) {
    const form = composer(doc);
    return !!form && button2.form === form && button2.type === "button" && /^(?:send|发送)$/iu.test(button2.getAttribute("aria-label")?.trim() ?? "") && button2.closest(DICTATION_CONTROLS) === recording && dictationControls(form) === recording;
  }
  function dictationControls(surface) {
    return surface.querySelector(DICTATION_CONTROLS);
  }

  // site/input/keyboard-scope.ts
  var profiles = /* @__PURE__ */ new WeakMap();
  function watchKeyboardAccount(doc, source, observer) {
    let profile = profiles.get(doc);
    if (!profile) {
      const created = { proof: null, observers: /* @__PURE__ */ new Set(), stop() {
      } };
      let generation = 0;
      const sync = async () => {
        const now = ++generation;
        created.proof = null;
        const valid = source.capture(doc);
        if (!valid) return;
        try {
          const id = await source.read(doc);
          if (now !== generation || !id || !valid() || !/^[a-f\d]{64}$/i.test(id)) return;
          created.proof = { id, valid };
          for (const subscriber of created.observers) subscriber.changed();
        } catch (error) {
          if (now === generation) for (const subscriber of created.observers) subscriber.error(error);
        }
      };
      const end = source.watch(doc, () => {
        void sync();
      });
      created.stop = () => {
        ++generation;
        end();
        created.proof = null;
      };
      profiles.set(doc, created);
      profile = created;
      void sync();
    }
    const current2 = profile;
    current2.observers.add(observer);
    if (current2.proof?.valid()) observer.changed();
    return () => {
      current2.observers.delete(observer);
      if (!current2.observers.size) {
        current2.stop();
        profiles.delete(doc);
      }
    };
  }
  function verifiedKeyboardScope(doc) {
    const proof = profiles.get(doc)?.proof;
    return proof?.valid() ? proof.id : null;
  }

  // site/input/keymap.ts
  var KEYBOARD_PATH = "/settings/keyboard-shortcuts";
  var ROW = '[data-settings-search-entry^="keyboard-shortcut-"]';
  var SNAPSHOT = "chatgpt-toolbox:observed-send-keys:v2:";
  var observations = /* @__PURE__ */ new WeakMap();
  function keyboardRow(doc, command) {
    if (!/^[\w.-]+$/.test(command)) return null;
    return doc.querySelector(
      `[data-settings-search-entry="keyboard-shortcut-${command}"]`
    );
  }
  function rowBindings(row) {
    const labels2 = Array.from(row.querySelectorAll("kbd"), (key2) => key2.textContent?.trim() ?? "");
    if (!labels2.length) {
      return [...row.querySelectorAll("button[aria-label]")].some(
        (b) => /^(?:set shortcut|设置快捷键|为.+设置快捷键)/i.test(b.getAttribute("aria-label") ?? "")
      ) ? "" : null;
    }
    const chords = labels2.map(parseChordLabel);
    return chords.every((v) => v !== null) ? [...new Set(chords)].join(",") : null;
  }
  function readVisibleBindings(doc) {
    if (doc.location.pathname !== KEYBOARD_PATH) return null;
    const primary = keyboardRow(doc, "composer.submit");
    const secondary = keyboardRow(doc, "composer.submitInBackground");
    if (!primary || !secondary) return null;
    const send = rowBindings(primary);
    const background = rowBindings(secondary);
    return send !== null && background !== null ? { send, background } : null;
  }
  function siteStamp(doc) {
    return doc.documentElement?.getAttribute("data-build") ?? "";
  }
  function rememberBindings(doc, keys) {
    const scope = verifiedKeyboardScope(doc);
    if (!scope) return;
    const stamp = siteStamp(doc);
    const known = observations.get(doc);
    if (known?.scope === scope && known.stamp === stamp && known.keys.send === keys.send && known.keys.background === keys.background)
      return;
    const next = { scope, stamp, keys };
    observations.set(doc, next);
    doc.defaultView.localStorage.setItem(SNAPSHOT + scope, JSON.stringify(next));
  }
  function forgetCachedBindings(doc, event) {
    if (event.key?.startsWith(SNAPSHOT) || event.key === null) observations.delete(doc);
  }
  function readBindings(doc) {
    const scope = verifiedKeyboardScope(doc);
    if (!scope) return null;
    const stamp = siteStamp(doc);
    const inPage = observations.get(doc);
    if (inPage?.scope === scope && inPage.stamp === stamp) return inPage.keys;
    const stored = doc.defaultView.localStorage.getItem(SNAPSHOT + scope);
    if (!stored) return null;
    try {
      const cached = JSON.parse(stored);
      if (!cached || typeof cached !== "object" || !("stamp" in cached) || cached.stamp !== stamp || !("keys" in cached) || !cached.keys || typeof cached.keys !== "object" || !("send" in cached.keys) || typeof cached.keys.send !== "string" || !("background" in cached.keys) || typeof cached.keys.background !== "string")
        return null;
      const send = normalizeShortcuts(cached.keys.send);
      const background = normalizeShortcuts(cached.keys.background);
      if (send === null || background === null) return null;
      const keys = { send, background };
      observations.set(doc, { scope, stamp, keys });
      return keys;
    } catch {
      return null;
    }
  }
  function classifyNativeSend(doc, event) {
    if (event.isComposing || event.keyCode === 229) return "other";
    const pressed = shortcutChord(event);
    if (!pressed) return "other";
    const hint = nativeSendButton(doc)?.getAttribute("aria-keyshortcuts");
    if (hint && parseChordLabel(hint) === pressed) return "send";
    const keys = readBindings(doc);
    if (!keys) return "unknown";
    const primary = keys.send.split(",").includes(pressed);
    const background = keys.background.split(",").includes(pressed);
    if (primary && background) return "unknown";
    return primary ? "send" : background ? "background" : "other";
  }
  function plainEnter(e) {
    return e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey;
  }
  function composerKeyAction(doc, event) {
    if (event.isComposing || event.keyCode === 229) return "other";
    if (plainEnter(event)) return "newline";
    if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
      const mac3 = /Mac|iPhone|iPad/u.test(doc.defaultView?.navigator.platform ?? "");
      if (event.metaKey && !event.ctrlKey || !mac3 && event.ctrlKey && !event.metaKey)
        return "send";
    }
    return classifyNativeSend(doc, event);
  }

  // features/input/composition.ts
  function installComposition(ctx) {
    const { doc, win: win2 } = ctx;
    let composing = null;
    let ended = null;
    let endTime = 0;
    const options = { capture: true, signal: ctx.signal };
    doc.addEventListener(
      "compositionstart",
      (event) => {
        composing = event.target;
        ended = null;
      },
      options
    );
    doc.addEventListener(
      "compositionend",
      (event) => {
        composing = null;
        ended = event.target;
        endTime = win2.performance.now();
      },
      options
    );
    doc.addEventListener(
      "keyup",
      (event) => {
        if (event.key === "Enter") ended = null;
      },
      options
    );
    return (event) => event.isComposing || event.keyCode === 229 || !!composing && event.target === composing || event.key === "Enter" && event.target === ended && win2.performance.now() - endTime < 45;
  }

  // core/corner.ts
  var taken = 0;
  var watchers = /* @__PURE__ */ new Set();
  function claimCorner(width) {
    if (width === taken) return;
    taken = width;
    for (const watcher of [...watchers]) watcher();
  }
  function besideCorner(place) {
    const update = () => place(taken);
    watchers.add(update);
    update();
    return () => watchers.delete(update);
  }

  // site/header.ts
  var TITLEBAR = "[data-app-shell-main-titlebar]";
  var TITLE = "[data-app-shell-page-header]";
  var DOT_MESSAGES = '[data-role="messages-scroll"]';
  function titlebarBottom(doc) {
    return activePage(doc).querySelector(TITLEBAR)?.getBoundingClientRect().bottom || 52;
  }
  function keepInConversationHeader(doc, element2, signal) {
    const win2 = doc.defaultView;
    let row = null;
    let witness = null;
    let frame = 0;
    function place() {
      frame = 0;
      const page = activePage(doc);
      witness = page.querySelector(isDots(doc) ? DOT_MESSAGES : TURN_SELECTOR);
      const actions2 = witness && page.querySelector(TITLEBAR)?.lastElementChild;
      row = actions2 && !actions2.matches(TITLE) && !actions2.querySelector(TITLE) ? actions2 : null;
      element2.toggleAttribute("data-tight", isDots(doc));
      if (!row) element2.remove();
      else if (element2.parentElement !== row) row.prepend(element2);
    }
    const observer = new win2.MutationObserver((records2) => {
      if (frame) return;
      const settled2 = row && witness?.isConnected && element2.parentElement === row && row.isConnected;
      if (settled2 && !records2.some((record) => record.type === "attributes")) return;
      frame = win2.requestAnimationFrame(place);
    });
    observer.observe(doc.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [ACTIVE_PAGE_ATTRIBUTE]
    });
    signal.addEventListener(
      "abort",
      () => {
        observer.disconnect();
        win2.cancelAnimationFrame(frame);
        element2.remove();
      },
      { once: true }
    );
    place();
  }

  // site/input/text.ts
  function normalizeLines(value) {
    return value.replace(/\r\n?/g, "\n");
  }
  function isTextarea(field) {
    return field.tagName === "TEXTAREA";
  }
  function readDraft2(field) {
    if (isTextarea(field)) return normalizeLines(field.value);
    if (!(field.textContent ?? "").trim() && !field.querySelector('img,[contenteditable="false"]')) {
      return (field.textContent ?? "").length ? normalizeLines(field.innerText ?? field.textContent ?? "") : "";
    }
    return normalizeLines(field.innerText ?? field.textContent ?? "");
  }
  function hasOpaqueContent(field) {
    if (isTextarea(field)) return false;
    return [...field.querySelectorAll('img,[contenteditable="false"]')].some(
      (node) => !node.closest("a[href]") && !node.querySelector("a[href]")
    );
  }
  function selectText(field, position) {
    field.focus({ preventScroll: true });
    if (position === "selection") return;
    if (isTextarea(field)) {
      const at = position === "start" ? 0 : field.value.length;
      field.setSelectionRange(at, at);
      return;
    }
    const doc = field.ownerDocument;
    const range = doc.createRange();
    const start3 = position === "start";
    const block = (start3 ? field.firstElementChild : field.lastElementChild) ?? field;
    const leaf = start3 ? block.firstChild : block.lastChild;
    if (leaf?.nodeType === 3) range.setStart(leaf, start3 ? 0 : (leaf.textContent ?? "").length);
    else {
      range.selectNodeContents(block);
      range.collapse(start3);
    }
    range.collapse(true);
    const selection = doc.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    doc.dispatchEvent(new doc.defaultView.Event("selectionchange"));
  }
  function insertText(field, text, position = "selection") {
    const doc = field.ownerDocument;
    const win2 = doc.defaultView;
    selectText(field, position);
    if (isTextarea(field)) {
      const begin = field.selectionStart ?? field.value.length;
      const end = field.selectionEnd ?? begin;
      field.setRangeText(text, begin, end, "end");
      field.dispatchEvent(
        new win2.InputEvent("input", { bubbles: true, inputType: "insertText", data: text })
      );
      return true;
    }
    if (text === "\n" && typeof doc.execCommand === "function" && doc.execCommand("insertLineBreak"))
      return true;
    if (text.includes("\n") && typeof win2.DataTransfer === "function" && typeof win2.ClipboardEvent === "function") {
      const data = new win2.DataTransfer();
      data.setData("text/plain", text);
      const event = new win2.ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: data
      });
      if (!field.dispatchEvent(event)) return true;
    }
    return typeof doc.execCommand === "function" && doc.execCommand("insertText", false, text);
  }

  // features/input/copy-draft.css
  var copy_draft_default = "/* 复制自己的消息后短暂出现在右上角，标题栏下面、目录左边。放在输入框上方会挡住正在读的回答。 */\n:host {\n  position: fixed;\n  z-index: 40;\n  color-scheme: inherit;\n}\nbutton {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  height: 34px;\n  padding: 0 14px 0 11px;\n  border: 1px solid color-mix(in srgb, CanvasText 12%, transparent);\n  border-radius: 17px;\n  background: light-dark(#fff, #2f2f2f);\n  color: light-dark(#0d0d0d, #ececec);\n  box-shadow: 0 2px 10px rgb(0 0 0 / 8%);\n  font:\n    13px/1 system-ui,\n    sans-serif;\n  white-space: nowrap;\n  cursor: pointer;\n}\nbutton:hover {\n  background: light-dark(#f4f4f4, #3a3a3a);\n}\nbutton:focus-visible {\n  outline: 2px solid Highlight;\n  outline-offset: 2px;\n}\nsvg {\n  color: var(--cgt-accent);\n  width: 16px;\n  height: 16px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.8;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n";

  // features/input/copy-draft.ts
  var TICKET = "chatgpt-toolbox:copied-prompt-draft:v1";
  var MAX_AGE = 9e4;
  function decodeDraftTicket(raw, now) {
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || !("text" in data) || typeof data.text !== "string" || !data.text.trim() || !("temporary" in data) || typeof data.temporary !== "boolean" || !("time" in data) || typeof data.time !== "number" || !Number.isFinite(data.time) || data.time > now || now - data.time > MAX_AGE)
        return null;
      return { time: data.time, temporary: data.temporary, text: data.text };
    } catch {
      return null;
    }
  }
  function receive(ctx) {
    const { doc, win: win2 } = ctx;
    const store = win2.sessionStorage;
    const raw = store.getItem(TICKET);
    if (!raw) return;
    const ticket = decodeDraftTicket(raw, Date.now());
    if (!ticket || doc.location.pathname !== "/" || temporaryChat(doc) !== ticket.temporary) {
      store.removeItem(TICKET);
      return;
    }
    let frame = 0;
    let settled2 = false;
    const observer = new win2.MutationObserver(schedule);
    const timer2 = win2.setTimeout(clear, MAX_AGE - (Date.now() - ticket.time));
    function clear() {
      settled2 = true;
      observer.disconnect();
      win2.cancelAnimationFrame(frame);
      win2.clearTimeout(timer2);
      if (store.getItem(TICKET) === raw) store.removeItem(TICKET);
    }
    function schedule() {
      if (settled2 || frame || !draftField(doc)) return;
      frame = win2.requestAnimationFrame(() => {
        frame = win2.requestAnimationFrame(fill2);
      });
    }
    function fill2() {
      frame = 0;
      if (settled2 || !ticket) return;
      const field = draftField(doc);
      if (!field) return;
      clear();
      if (doc.location.pathname !== "/" || activeConversation(doc) || temporaryChat(doc) !== ticket.temporary)
        return;
      if (readDraft2(field) || hasAttachments(doc)) {
        ctx.notify(tr("首页已经有草稿，复制的提示词仍可从剪贴板粘贴"));
        return;
      }
      if (!insertText(field, ticket.text, "end"))
        ctx.notify(tr("官网输入框未接收草稿，可以手动粘贴"));
    }
    ctx.onCleanup(clear);
    observer.observe(doc.documentElement, { childList: true, subtree: true });
    schedule();
  }
  var COMPOSE = "M12 20h8M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4z";
  function offerButton(doc) {
    const host = doc.createElement("div");
    host.dataset.toolboxUi = "copy-prompt";
    const button2 = doc.createElement("button");
    button2.type = "button";
    button2.append(icon(doc, COMPOSE), tr("用这条发起新对话"));
    const style2 = doc.createElement("style");
    style2.textContent = copy_draft_default;
    host.attachShadow({ mode: "open" }).append(style2, button2);
    host.style.top = titlebarBottom(doc) - 4 + "px";
    return { host, button: button2 };
  }
  function openWith(ctx, text) {
    const { doc, win: win2 } = ctx;
    const existing = draftField(doc);
    if (existing && readDraft2(existing).trim() || hasAttachments(doc)) {
      ctx.notify(tr("当前还有草稿或附件，先处理后再打开新对话"));
      return false;
    }
    const temporary = temporaryChat(doc);
    const next = new URL("/", doc.location.origin);
    if (temporary) next.searchParams.set("temporary-chat", "true");
    try {
      win2.sessionStorage.setItem(TICKET, JSON.stringify({ text, temporary, time: Date.now() }));
    } catch (error) {
      ctx.report(tr("复制提示词"), error instanceof Error ? error.message : tr("无法暂存草稿"));
      ctx.notify(tr("无法暂存这份草稿，复制的提示词仍在剪贴板"));
      return false;
    }
    doc.location.assign(next.href);
    return true;
  }
  function installCopyDraft(ctx) {
    const { doc, win: win2 } = ctx;
    let shown2 = null;
    let timer2 = 0;
    let unplace = () => {
    };
    function dismiss() {
      unplace();
      shown2?.remove();
      shown2 = null;
      win2.clearTimeout(timer2);
    }
    function offer(text) {
      if (!text?.trim() || isDots(doc) || !doc.body) return;
      dismiss();
      const { host, button: button2 } = offerButton(doc);
      const from = doc.location.href;
      button2.addEventListener("click", () => {
        if (from !== doc.location.href || openWith(ctx, text)) dismiss();
      });
      shown2 = host;
      unplace = besideCorner((taken2) => host.style.right = Math.max(taken2, 8) + 4 + "px");
      doc.body.append(host);
      timer2 = win2.setTimeout(dismiss, 12e3);
    }
    doc.addEventListener("click", (event) => offer(copiedUserPrompt(doc, event.target)), {
      signal: ctx.signal
    });
    doc.addEventListener("copy", () => offer(selectedUserText(doc)), { signal: ctx.signal });
    ctx.onCleanup(dismiss);
    receive(ctx);
  }

  // site/input/composer-keys.ts
  var order = ["clock", "reading", "queue", "confirm", "input"];
  var documents = /* @__PURE__ */ new WeakMap();
  function listen(doc) {
    const win2 = doc.defaultView;
    const lifetime2 = new win2.AbortController();
    const options = { capture: true, signal: lifetime2.signal };
    const handlers = /* @__PURE__ */ new Map();
    let composing = null;
    let committed = null;
    let commitTime = 0;
    win2.addEventListener(
      "compositionstart",
      (e) => {
        composing = e.target;
        committed = null;
      },
      options
    );
    win2.addEventListener(
      "compositionend",
      (e) => {
        composing = null;
        committed = e.target;
        commitTime = win2.performance.now();
      },
      options
    );
    win2.addEventListener(
      "keyup",
      (e) => {
        if (e.key === "Enter") committed = null;
      },
      options
    );
    win2.addEventListener(
      "keydown",
      (e) => {
        if (e.defaultPrevented || !(e.target instanceof win2.Node)) return;
        const field = draftField(doc);
        if (!field?.contains(e.target)) return;
        const inComposition = e.isComposing || e.keyCode === 229 || e.target === composing;
        const justCommitted = e.target === committed && win2.performance.now() - commitTime < 45;
        if (inComposition || justCommitted && e.key === "Enter") {
          if (e.key === "Enter") {
            e.stopImmediatePropagation();
            if (justCommitted && !inComposition) e.preventDefault();
          }
          return;
        }
        for (const owner of order) {
          handlers.get(owner)?.(e);
          if (e.defaultPrevented || e.cancelBubble) break;
        }
      },
      options
    );
    return { handlers, lifetime: lifetime2 };
  }
  function onComposerKey(doc, owner, signal, handle) {
    if (signal.aborted) return;
    const entry = documents.get(doc) ?? listen(doc);
    documents.set(doc, entry);
    entry.handlers.set(owner, handle);
    signal.addEventListener(
      "abort",
      () => {
        if (entry.handlers.get(owner) === handle) entry.handlers.delete(owner);
        if (!entry.handlers.size) {
          entry.lifetime.abort();
          documents.delete(doc);
        }
      },
      { once: true }
    );
  }

  // site/input/native-composer.ts
  function currentController(doc) {
    const form = composer(doc), field = editor(doc);
    if (!form || !field) return null;
    for (const props of committedProps(form)) {
      const c = props.composerController;
      if (c?.view?.dom === field && !c.view.isDestroyed) return c;
    }
    return null;
  }
  function submitComposerKey(doc, event) {
    if (!event.isTrusted || event.repeat || event.isComposing || event.keyCode === 229) return false;
    const controller = currentController(doc);
    if (!controller?.submitReady || typeof controller.addSubmitHandler !== "function" || typeof controller.eventEmitter?.emit !== "function")
      return false;
    controller.eventEmitter.emit("submit", event);
    return true;
  }

  // site/models/controller.ts
  var VOICE_END = 'button[aria-label="End Voice"],button[aria-label="结束语音"],button[aria-label="结束语音通话"]';
  var MODEL_TRIGGER = 'button[data-composer-navigation-target="reasoning"]';
  function bag2(value) {
    return value !== null && typeof value === "object" ? value : null;
  }
  function records(value) {
    return Array.isArray(value) ? value.flatMap((entry) => bag2(entry) ? [entry] : []) : [];
  }
  function stringValue(value) {
    return typeof value === "string" && value.trim() ? value : null;
  }
  function modelTrigger(doc) {
    return composer(doc)?.querySelector(MODEL_TRIGGER) ?? null;
  }
  function modelMenu(doc) {
    const trigger = modelTrigger(doc);
    if (trigger?.getAttribute("aria-expanded") !== "true") return null;
    const controlled2 = trigger.getAttribute("aria-controls");
    const linked = controlled2 ? doc.getElementById(controlled2) : null;
    if (linked?.matches('[role="menu"][data-radix-menu-content]')) return linked;
    return Array.from(doc.querySelectorAll('[role="menu"][data-radix-menu-content]')).find(
      (menu) => menu.querySelector('[data-reasoning-slider], [role="menuitemradio"][data-model-selected]')
    ) ?? null;
  }
  function dictationSelectionReady(selected, versions) {
    if (!versions.length) return false;
    if (stringValue(selected.thinkingEffort)) return true;
    return !records(versions).some(
      (version) => records(version.options).some(
        (row) => row.slug === selected.slug && stringValue(row.thinkingEffort)
      )
    );
  }
  function nativeController(doc) {
    const form = composer(doc);
    if (!form) return null;
    const trigger = form.querySelector(MODEL_TRIGGER);
    const source = trigger ?? (dictationControls(form) ? form : null);
    if (!source) return null;
    let power = null;
    let tier = null;
    let blocked = !trigger || trigger.disabled || trigger.getAttribute("aria-disabled") === "true";
    for (const props of committedProps(source)) {
      tier ??= stringValue(props.selectedServiceTier);
      if (Array.isArray(props.powerSelections) && props.modelListConfig) {
        power ??= bag2(props.selectedPowerSelection);
        blocked ||= props.modelSelectionDisabled === true || props.powerSelectionDisabled === true || props.showLockedPowerSlider === true;
      }
      const selected = bag2(props.selectedModel);
      const models2 = bag2(props.models);
      const change = props.onModelChange;
      const changeTier = props.onServiceTierChange;
      const disabledReason = props.getModelDisabledReason;
      if (selected && stringValue(selected.slug) && models2 && Array.isArray(models2.versionOptions) && typeof change === "function") {
        if (!trigger && !dictationSelectionReady(selected, models2.versionOptions)) continue;
        return {
          selected,
          models: models2,
          power,
          tier,
          blocked,
          select: (value) => {
            change(value);
          },
          selectTier: typeof changeTier === "function" ? (id) => {
            changeTier(id);
          } : null,
          unavailableHere: (slug) => typeof disabledReason === "function" && Boolean(disabledReason(slug))
        };
      }
    }
    return null;
  }
  function conversationMode(doc) {
    if (isDots(doc)) return "dots";
    if (/^\/live(?:\/|$)/.test(doc.location.pathname)) return "live";
    const page = activePage(doc);
    if (page.querySelector(VOICE_END)) return "live";
    const form = composer(doc);
    if (!form) return "other";
    if (!form.querySelector("[data-composer-voice-start]")) {
      const voice = firstCommittedProps(
        form,
        (props) => typeof bag2(props.voiceControls)?.isVoiceLayoutActive === "boolean"
      );
      if (bag2(voice?.voiceControls)?.isVoiceLayoutActive === true) return "live";
    }
    return modelTrigger(doc) || nativeController(doc) ? "chat" : "other";
  }

  // site/models/levels.ts
  function isProLevel(model, effort) {
    return effort === "ultra" || !!model && /(?:^|[-_.])pro(?:$|[-_.])/i.test(model);
  }
  var RANK_BY_TITLE = {
    instant: 1,
    light: 1,
    medium: 2,
    high: 3,
    "extra high": 4,
    max: 5,
    pro: 6
  };
  var RANK_BY_EFFORT = {
    min: 1,
    standard: 2,
    extended: 3,
    xhigh: 4,
    max: 5,
    ultra: 6
  };
  function levelRank(level) {
    if (isProLevel(level.model, level.effort)) return 6;
    return RANK_BY_TITLE[level.title?.trim().toLowerCase() ?? ""] ?? RANK_BY_EFFORT[level.effort ?? ""] ?? 1;
  }
  function nativeLevels(state) {
    const levels = [];
    for (const group of records(state.models.versionOptions)) {
      const version = stringValue(group.id);
      if (!version || group.disabled === true || group.isLocked === true) continue;
      for (const option of records(group.options)) {
        const model = stringValue(option.slug);
        if (!model || option.isAvailable !== true || option.isLocked === true || option.disabled === true || state.unavailableHere(model))
          continue;
        const family = stringValue(group.label) ?? version;
        const title = stringValue(option.title);
        levels.push({
          version,
          model,
          effort: stringValue(option.thinkingEffort),
          label: title ? family + " · " + title : family,
          // 默认范围那一组里混着几种模型，组名只写 Default，所以优先用每一项自己的模型名。
          family: stringValue(option.modelTitle) ?? family,
          title
        });
      }
    }
    return levels;
  }
  function levelSelected(state, row) {
    return row.model === state.selected.slug && row.version === state.selected.versionId && row.effort === stringValue(state.selected.thinkingEffort);
  }
  function currentLevel(state) {
    const levels = nativeLevels(state);
    return levels.find((row) => levelSelected(state, row)) ?? levels.find(
      (row) => row.model === state.selected.slug && row.effort === stringValue(state.selected.thinkingEffort)
    ) ?? null;
  }
  function onAutoInstant(state, pure) {
    return !levelSelected(state, pure) && settledOn(state, pure) && nativeLevels(state).some((row) => sameSelection(row, pure));
  }
  function settledOn(state, wanted) {
    if (levelSelected(state, wanted)) return true;
    const { slug, thinkingEffort } = state.selected;
    return wanted.effort === null && !stringValue(thinkingEffort) && wanted.model === String(slug) + "-instant";
  }
  function sameSelection(a, b) {
    return a.version === b.version && a.model === b.model && a.effort === b.effort;
  }
  function steps(state, withInstant = false) {
    return nativeLevels(state).filter(
      (row) => row.version === state.selected.versionId && (withInstant || row.effort !== null) && !isProLevel(row.model, row.effort)
    );
  }
  function steppedLevel(state, direction, withInstant = false) {
    const levels = steps(state, withInstant);
    const index = levels.findIndex((row) => levelSelected(state, row));
    if (index < 0)
      return direction < 0 && isProLevel(stringValue(state.selected.slug), stringValue(state.selected.thinkingEffort)) ? levels.at(-1) ?? null : null;
    return levels[index + direction] ?? null;
  }
  function offersTier(state, model, tier) {
    const tiers = bag2(state.models.serviceTiersByModelSlug)?.[model];
    return records(tiers).some((row) => row.id === tier);
  }
  async function settled(doc, signal, check) {
    const win2 = doc.defaultView;
    const until = Date.now() + 1500;
    while (win2 && !signal.aborted && Date.now() < until) {
      const state = nativeController(doc);
      if (state && check(state)) return true;
      await new Promise((resolve) => win2.setTimeout(resolve, 24));
    }
    return false;
  }
  async function chooseLevel(doc, wanted, signal, tier) {
    const state = nativeController(doc);
    if (!state || state.blocked || signal.aborted) return false;
    if (!nativeLevels(state).some((row) => sameSelection(row, wanted))) return false;
    if (!levelSelected(state, wanted)) {
      const before = state.selected.slug;
      state.select({
        slug: wanted.model,
        versionId: wanted.version,
        thinkingEffort: wanted.effort
      });
      const changed = await settled(
        doc,
        signal,
        (next) => levelSelected(next, wanted) || next.selected.slug !== before && settledOn(next, wanted)
      );
      if (!changed) {
        const now = nativeController(doc);
        if (signal.aborted || !now || !settledOn(now, wanted)) return false;
      }
    }
    if (!tier) return true;
    const current2 = nativeController(doc);
    if (!current2 || !offersTier(current2, wanted.model, tier)) return true;
    if (current2.tier === tier) return true;
    current2.selectTier?.(tier);
    return settled(doc, signal, (next) => next.tier === tier);
  }

  // site/models.ts
  function readSelectedModel(doc) {
    const state = nativeController(doc);
    const model = stringValue(state?.selected.slug);
    if (!state || !model) return null;
    const effort = stringValue(state.selected.thinkingEffort);
    const row = nativeLevels(state).find((level) => levelSelected(state, level));
    const title = stringValue(bag2(bag2(state.models.modelConfigBySlug)?.[model])?.title);
    return {
      model,
      label: row?.label ?? title ?? model,
      effort,
      pro: isProLevel(model, effort)
    };
  }
  function inTextChat(doc) {
    return conversationMode(doc) === "chat";
  }

  // features/input/preferences.ts
  var mac2 = typeof navigator !== "undefined" && /^Mac/.test(navigator.platform);
  var prompts = [
    { id: "zh", label: tr("翻译成中文"), text: tr("翻译成中文"), shortcut: mac2 ? "Ctrl+KeyZ" : "" },
    { id: "de", label: tr("翻译成德语"), text: tr("翻译成德语"), shortcut: mac2 ? "Ctrl+KeyD" : "" },
    { id: "en", label: tr("翻译成英文"), text: tr("翻译成英文"), shortcut: mac2 ? "Ctrl+KeyE" : "" },
    { id: "explain", label: tr("啥意思"), text: tr("啥意思"), shortcut: mac2 ? "Ctrl+KeyS" : "" }
  ];
  var dotsDefault = "Enter,NumpadEnter," + (mac2 ? "Meta+Enter" : "Ctrl+Enter");
  var dotsKey = "input.shortcut.dots";
  var promptKey = (id) => `input.prompt.${id}`;
  var shortcutKey = (id) => `input.shortcut.${id}`;
  var inputFields = [
    ...prompts.flatMap((action2) => [
      {
        kind: "shortcut",
        key: shortcutKey(action2.id),
        label: tr("{0}并发送", action2.label),
        defaultValue: action2.shortcut
      },
      {
        kind: "multiline",
        key: promptKey(action2.id),
        label: tr("{0}的 Prompt", action2.label),
        defaultValue: action2.text,
        description: tr("原样加在草稿开头，可以包含换行和代码。")
      }
    ]),
    { kind: "shortcut", key: dotsKey, label: tr("Dots 发送"), defaultValue: dotsDefault }
  ];

  // storage/account.ts
  var USER = "data-theme-user-id";
  var ACCOUNT = "data-theme-account-id";
  function identity(doc) {
    const user = doc.documentElement?.getAttribute(USER)?.trim();
    const account = doc.documentElement?.getAttribute(ACCOUNT)?.trim();
    const valid = (value) => !!value && !/^(?:null|undefined|anonymous|guest|unknown)$/i.test(value);
    return valid(user) && valid(account) ? [user, account] : null;
  }
  async function deriveScopeId(crypto, user, account) {
    const source = new TextEncoder().encode(
      JSON.stringify(["chatgpt-toolbox/account/v1", user, account])
    );
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", source));
    return [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  async function readActiveScope(doc) {
    const before = identity(doc);
    const win2 = doc.defaultView;
    if (!before || !win2) return null;
    const id = await deriveScopeId(win2.crypto, before[0], before[1]);
    const current2 = identity(doc);
    return current2?.[0] === before[0] && current2[1] === before[1] ? id : null;
  }
  function captureActiveIdentity(doc) {
    const first = identity(doc);
    if (!first) return null;
    return () => {
      const now = identity(doc);
      return now?.[0] === first[0] && now[1] === first[1];
    };
  }
  function watchActiveScope(doc, onChange) {
    const win2 = doc.defaultView;
    if (!win2) return () => void 0;
    const observer = new win2.MutationObserver(onChange);
    observer.observe(doc.documentElement, { attributes: true, attributeFilter: [USER, ACCOUNT] });
    return () => observer.disconnect();
  }

  // features/input/prompt-send.ts
  function cancelOnInteraction(form, signal, cancel) {
    const doc = form.ownerDocument;
    const options = { capture: true, signal };
    for (const name of [
      "beforeinput",
      "paste",
      "drop",
      "change",
      "compositionstart",
      "click",
      "submit"
    ])
      form.addEventListener(name, cancel, options);
    doc.addEventListener("pointerdown", cancel, options);
    doc.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" || e.key === "Enter") cancel();
      },
      options
    );
    doc.addEventListener(
      "visibilitychange",
      () => {
        if (doc.hidden) cancel();
      },
      options
    );
    doc.defaultView.addEventListener("pagehide", cancel, options);
  }
  function promptSender(ctx) {
    const { win: win2, doc } = ctx;
    let pending = null;
    function cancel() {
      pending?.abort();
      pending = null;
    }
    ctx.onCleanup(cancel);
    function submit(field, expected, files) {
      const form = field.closest("form");
      if (!form) return;
      const path = win2.location.pathname;
      const account = captureActiveIdentity(doc);
      const task = new win2.AbortController();
      pending = task;
      cancelOnInteraction(form, task.signal, cancel);
      let observer;
      let timer2 = 0;
      const check = () => {
        if (task.signal.aborted) return;
        if (ctx.signal.aborted || path !== win2.location.pathname || draftField(doc) !== field || account && !account())
          return cancel();
        const now = draftAttachments(doc);
        if (!sameDraftAttachments(files, now) || !expected.includes(readDraft2(field).trimEnd())) {
          cancel();
          ctx.notify(tr("草稿或附件有变化，请检查后手动发送"));
          return;
        }
        const button2 = (!files.length || !attachmentUploadInProgress(doc)) && nativeSendButton(doc);
        if (button2) {
          cancel();
          button2.click();
          return;
        }
        if (!files.length || readSendState(doc).busy) {
          cancel();
          ctx.notify(tr("请检查带有 Prompt 的草稿后手动发送"));
          return;
        }
        if (observer) return;
        observer = observeAttachmentReadiness(form, check);
        timer2 = win2.setTimeout(() => {
          cancel();
          ctx.notify(tr("附件还未就绪，翻译提示词和草稿已保留，请手动发送"));
        }, 6e4);
      };
      const frame = win2.requestAnimationFrame(check);
      task.signal.addEventListener(
        "abort",
        () => {
          win2.cancelAnimationFrame(frame);
          win2.clearTimeout(timer2);
          observer?.disconnect();
        },
        { once: true }
      );
    }
    return { submit, waiting: () => pending !== null };
  }

  // features/input/prompts.ts
  function prefixText(template) {
    const text = normalizeLines(template);
    return text.endsWith("\n") ? text : text + "\n";
  }
  function matchingAction(ctx, event) {
    return prompts.find(
      (action2) => matchesShortcut(event, ctx.settings.get(shortcutKey(action2.id), action2.shortcut))
    );
  }
  function promptShortcuts(ctx) {
    const send = promptSender(ctx);
    const { doc } = ctx;
    return (event) => {
      const field = draftField(doc);
      if (!field || isDots(doc) || !field.contains(doc.activeElement)) return false;
      const action2 = matchingAction(ctx, event);
      if (!action2) return false;
      const draft = readDraft2(field);
      const files = draftAttachments(doc);
      if (!draft.trim() && !files.length) return false;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat || send.waiting()) return true;
      const prefix2 = ctx.settings.get(promptKey(action2.id), action2.text);
      if (!prefix2.trim() || hasOpaqueContent(field)) {
        ctx.notify(
          !prefix2.trim() ? tr("请先填写这个快捷键的 Prompt") : tr("草稿含有特殊内容，请检查后手动发送")
        );
        return true;
      }
      const before = draft.trim() ? prefixText(prefix2) : normalizeLines(prefix2);
      if (!insertText(field, before, "start")) {
        ctx.notify(tr("官网输入框未接受 Prompt，草稿仍可继续编辑"));
        return true;
      }
      send.submit(field, [(before + draft).trimEnd(), (before + "\n" + draft).trimEnd()], files);
      return true;
    };
  }

  // features/input/keyboard.ts
  function claim(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  function installKeyboard(ctx, composing) {
    const { doc } = ctx;
    const runPrompt = promptShortcuts(ctx);
    onComposerKey(doc, "input", ctx.signal, (event) => {
      if (event.defaultPrevented || composing(event)) return;
      const field = draftField(doc);
      if (!field || !(event.target instanceof ctx.win.Node) || !field.contains(event.target)) return;
      const enter = event.key === "Enter";
      if (isDots(doc)) {
        if (matchesShortcut(event, ctx.settings.get(dotsKey, dotsDefault))) {
          claim(event);
          if (!event.repeat) nativeSendButton(doc)?.click();
        } else if (plainEnter(event)) {
          claim(event);
          insertText(field, "\n");
        } else runPrompt(event);
        return;
      }
      if (plainEnter(event)) {
        claim(event);
        insertText(field, "\n");
        return;
      }
      if (runPrompt(event) || !enter) return;
      const action2 = composerKeyAction(doc, event);
      if (action2 !== "send" && action2 !== "background") return;
      claim(event);
      if (event.repeat) return;
      if (readSendState(doc).busy) {
        if (action2 === "send") availableComposerSubmission(doc)?.click();
        return;
      }
      const button2 = action2 === "background" ? backgroundButton(doc) : nativeSendButton(doc);
      if (!button2) return;
      if (action2 === "send" && inTextChat(doc) && submitComposerKey(doc, event)) return;
      button2.click();
    });
  }

  // site/input/native-preset.ts
  function targets(mac3) {
    return {
      focusMainChat: "Shift+Escape",
      newTask: mac3 ? "Shift+Meta+KeyO" : "Ctrl+Shift+KeyO",
      "composer.submit": mac3 ? "Meta+Enter" : "Ctrl+Enter"
    };
  }
  var labels = {
    clear: /^(?:clear shortcut|清除快捷键|清除.+快捷键)/i,
    set: /^(?:set shortcut|设置快捷键|为.+设置快捷键)/i,
    add: /^(?:create new shortcut|add shortcut|添加快捷键|创建.+快捷键)/i
  };
  function control(row, kind) {
    if (!row) return null;
    return [...row.querySelectorAll("button[aria-label]")].find(
      (button2) => !button2.disabled && labels[kind].test(button2.getAttribute("aria-label") ?? "")
    ) ?? null;
  }
  function nativeKeyboardRows(doc) {
    return doc.location.pathname === KEYBOARD_PATH ? [...doc.querySelectorAll(ROW)] : [];
  }
  function wholeKeyboardPage(doc) {
    if (doc.location.pathname !== KEYBOARD_PATH) return false;
    const search2 = [
      ...doc.querySelectorAll("input[placeholder],input[aria-label]")
    ].find((field) => {
      const label4 = [field.placeholder, field.getAttribute("aria-label")].join(" ");
      return /shortcut|快捷键/i.test(label4) && /search|filter|搜索|筛选/i.test(label4);
    });
    return !!search2 && search2.value.trim() === "" && ["focusMainChat", "newTask", "composer.submit", "composer.submitInBackground"].every(
      (id) => keyboardRow(doc, id)
    );
  }
  function planNativeKeys(doc, mac3) {
    if (!wholeKeyboardPage(doc)) return null;
    const desired = targets(mac3);
    const changes = [];
    let skipped = 0;
    for (const row of nativeKeyboardRows(doc)) {
      const id = row.getAttribute("data-settings-search-entry").slice("keyboard-shortcut-".length);
      const before = rowBindings(row);
      const after = desired[id] ?? "";
      if (before === null || before && before !== after && !control(row, "clear")) {
        if (Object.hasOwn(desired, id)) return null;
        skipped++;
        continue;
      }
      if (before !== after) changes.push({ id, before, after });
    }
    return { changes, skipped };
  }
  function requireActive(doc, signal, guard) {
    if (signal.aborted || doc.location.pathname !== KEYBOARD_PATH || !guard.active())
      throw new Error(tr("当前账号、快捷键设置或功能状态已变化"));
  }
  function waitFor(doc, signal, guard, ready) {
    requireActive(doc, signal, guard);
    if (ready()) return Promise.resolve();
    const win2 = doc.defaultView;
    return new Promise((resolve, reject) => {
      const finish = (failure) => {
        observer.disconnect();
        win2.clearTimeout(timeout);
        signal.removeEventListener("abort", abort);
        if (failure !== void 0) reject(failure);
        else resolve();
      };
      const abort = () => finish(new Error(tr("快捷键设置已关闭")));
      const observer = new win2.MutationObserver(() => {
        try {
          requireActive(doc, signal, guard);
          if (ready()) finish();
        } catch (error) {
          finish(error);
        }
      });
      const timeout = win2.setTimeout(
        () => finish(new Error(tr("官网尚未确认新绑定，请检查当前行"))),
        2200
      );
      signal.addEventListener("abort", abort, { once: true });
      observer.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true
      });
    });
  }
  function afterRemovingOne(before) {
    const chords = before.split(",");
    return [
      .../* @__PURE__ */ new Set([
        "",
        ...chords.map((_key, index) => chords.filter((_other, other) => other !== index).join(","))
      ])
    ];
  }
  function cancelButton(row) {
    if (!row) return null;
    return [...row.querySelectorAll("button")].find(
      (button2) => /^(cancel|取消)$/i.test((button2.innerText || button2.getAttribute("aria-label") || "").trim())
    ) ?? null;
  }
  function emitChord(target2, codeSpec) {
    const win2 = target2.ownerDocument.defaultView;
    const parts = codeSpec.split("+");
    const code = parts.pop();
    const shifted = parts.includes("Shift");
    const letter = /^Key[A-Z]$/.test(code) ? code.slice(3) : "";
    const key2 = letter ? shifted ? letter : letter.toLowerCase() : /^Digit[0-9]$/.test(code) ? code.slice(5) : code === "Space" ? " " : code;
    const init = {
      code,
      key: key2,
      bubbles: true,
      cancelable: true,
      ctrlKey: parts.includes("Ctrl"),
      altKey: parts.includes("Alt"),
      metaKey: parts.includes("Meta"),
      shiftKey: shifted
    };
    target2.dispatchEvent(new win2.KeyboardEvent("keydown", init));
    target2.dispatchEvent(new win2.KeyboardEvent("keyup", init));
  }
  function currentValue(doc, id) {
    const row = keyboardRow(doc, id);
    return row ? rowBindings(row) : null;
  }
  async function recordChord(doc, id, from, chord2, signal, guard) {
    requireActive(doc, signal, guard);
    const expected = from ? from + "," + chord2 : chord2;
    const row = () => keyboardRow(doc, id);
    const record = control(row(), from ? "add" : "set");
    if (currentValue(doc, id) !== from || !record) throw new Error(tr("官网没有提供预期的录制控件"));
    guard.checkpoint([from, expected]);
    record.click();
    let ownRecorder = null;
    try {
      await waitFor(doc, signal, guard, () => !!cancelButton(row()));
      requireActive(doc, signal, guard);
      ownRecorder = cancelButton(row());
      const focus = doc.activeElement;
      if (!focus || !row()?.contains(focus)) throw new Error(tr("按键录制已失去焦点"));
      emitChord(focus, chord2);
      await waitFor(doc, signal, guard, () => currentValue(doc, id) === expected);
      requireActive(doc, signal, guard);
      guard.checkpoint([expected]);
      return expected;
    } finally {
      if (ownRecorder && !signal.aborted && guard.active() && ownRecorder === cancelButton(row()))
        ownRecorder.click();
    }
  }
  async function writeNativeRow(doc, change, signal, guard) {
    requireActive(doc, signal, guard);
    let value = currentValue(doc, change.id);
    if (value !== change.before) throw new Error(tr("官网快捷键已在其他位置更改"));
    if (value === change.after) return;
    const maximum = value ? value.split(",").length : 0;
    for (let index = 0; value && index < maximum; index++) {
      requireActive(doc, signal, guard);
      const clear = control(keyboardRow(doc, change.id), "clear");
      if (!clear || currentValue(doc, change.id) !== value)
        throw new Error(tr("官网没有提供预期的清除控件"));
      const allowed = afterRemovingOne(value);
      guard.checkpoint([value, ...allowed]);
      clear.click();
      await waitFor(doc, signal, guard, () => {
        const now = currentValue(doc, change.id);
        return now !== null && allowed.includes(now);
      });
      requireActive(doc, signal, guard);
      value = currentValue(doc, change.id);
      if (value === null || !allowed.includes(value)) throw new Error(tr("清除后的快捷键与预期不同"));
      guard.checkpoint([value]);
    }
    if (value !== "") throw new Error(tr("官网没有确认清空原组合"));
    for (const chord2 of change.after.split(",").filter(Boolean)) {
      value = await recordChord(doc, change.id, value, chord2, signal, guard);
    }
    if (currentValue(doc, change.id) !== change.after)
      throw new Error(tr("官网显示的组合与预期不同"));
  }

  // features/input/native-restore.ts
  function validSpec(value) {
    return typeof value === "string" && normalizeShortcuts(value) === value;
  }
  function validRow(value) {
    if (!value || typeof value !== "object") return false;
    return "id" in value && typeof value.id === "string" && /^[\w.-]+$/.test(value.id) && "original" in value && validSpec(value.original) && "possible" in value && Array.isArray(value.possible) && value.possible.length > 0 && value.possible.every(validSpec);
  }
  function historyFor(ctx, key2) {
    const stored = ctx.settings.get(key2, []);
    if (!Array.isArray(stored) || !stored.every(validRow) || new Set(stored.map((row) => row.id)).size !== stored.length)
      throw new Error(tr("保存的撤销清单无法核对，已保留供恢复"));
    return new Map(stored.map((row) => [row.id, { ...row, possible: [...row.possible] }]));
  }
  function binding(doc, id) {
    const row = keyboardRow(doc, id);
    return row ? rowBindings(row) : null;
  }
  function undoPlan(doc, history2) {
    const changes = [];
    let skipped = 0;
    for (const row of history2.values()) {
      const actual = binding(doc, row.id);
      if (actual === row.original) continue;
      if (actual === null || !row.possible.includes(actual)) {
        skipped++;
        continue;
      }
      changes.push({ id: row.id, before: actual, after: row.original });
    }
    return { changes, skipped };
  }
  function captureOriginals(history2, changes) {
    for (const change of changes) {
      const saved2 = history2.get(change.id);
      if (!saved2 || !saved2.possible.includes(change.before)) {
        history2.set(change.id, { id: change.id, original: change.before, possible: [change.before] });
      }
    }
  }
  function inWriteOrder(changes) {
    return [
      ...changes.filter((row) => row.before).map((row) => ({ id: row.id, before: row.before, after: "" })),
      ...changes.filter((row) => row.after).map((row) => ({ id: row.id, before: "", after: row.after }))
    ];
  }
  async function perform(ctx, scopeFor, scope, undo) {
    const { win: win2, doc } = ctx;
    const active = () => !ctx.signal.aborted && scopeFor(doc) === scope && wholeKeyboardPage(doc);
    if (!active()) {
      ctx.notify(tr("请清空官网快捷键搜索并结束录制，待完整设置列表出现后再试"));
      return;
    }
    const key2 = "input.native-keys.undo.v2:" + encodeURIComponent(scope);
    const history2 = historyFor(ctx, key2);
    const plan = undo ? undoPlan(doc, history2) : planNativeKeys(doc, /^Mac/i.test(win2.navigator.platform));
    if (!plan) {
      ctx.notify(tr("官网尚未显示可核对的完整快捷键列表"));
      return;
    }
    const skip = plan.skipped ? tr("，另有 {0} 项无法安全核对", plan.skipped) : "";
    if (!plan.changes.length) {
      ctx.notify(
        undo ? tr("当前没有可撤销的官网绑定{0}", skip) : tr("官网可编辑的绑定已经符合预设{0}", skip)
      );
      return;
    }
    const description = undo ? tr("恢复此次预设前保存的组合") : tr("启用聚焦输入框、新建对话、普通发送，并停用其余可编辑组合");
    if (!win2.confirm(tr("{0}。本次修改 {1} 项{2}。继续吗？", description, plan.changes.length, skip)))
      return;
    if (!active()) throw new Error(tr("当前账号、搜索条件或功能状态已变化"));
    for (const row of plan.changes)
      if (binding(doc, row.id) !== row.before)
        throw new Error(tr("确认期间官网绑定发生变化，请重新核对"));
    captureOriginals(history2, plan.changes);
    const save = () => ctx.settings.set(
      key2,
      [...history2.values()].map((row) => ({ ...row, possible: [...row.possible] }))
    );
    save();
    for (const step of inWriteOrder(plan.changes)) {
      const row = history2.get(step.id);
      await writeNativeRow(doc, step, ctx.signal, {
        active,
        checkpoint(states) {
          row.possible = [...new Set(states)];
          save();
        }
      });
    }
    if (undo) {
      for (const row of plan.changes) {
        const prior = history2.get(row.id);
        if (prior && binding(doc, row.id) === prior.original) history2.delete(row.id);
      }
      save();
    }
    ctx.notify(tr("已更新 {0} 项官网快捷键{1}", plan.changes.length, skip));
  }
  function createNativeRestore(ctx, scopeFor = verifiedKeyboardScope) {
    const { win: win2, doc } = ctx;
    let running = false;
    return async (undo) => {
      if (running || ctx.signal.aborted) return;
      const scope = scopeFor(doc);
      if (!scope) {
        ctx.notify(tr("当前账号身份尚未核实，暂缓修改官网快捷键"));
        return;
      }
      running = true;
      try {
        const locks = win2.navigator.locks;
        if (locks?.request) {
          await locks.request(
            "chatgpt-toolbox:native-keyboard:" + scope,
            { ifAvailable: true },
            async (lock) => {
              if (lock) await perform(ctx, scopeFor, scope, undo);
              else ctx.notify(tr("另一个标签页正在修改同账号快捷键"));
            }
          );
        } else {
          await perform(ctx, scopeFor, scope, undo);
        }
      } catch (error) {
        ctx.report(tr("官网快捷键"), error instanceof Error ? error.message : tr("官网录制失败"));
        ctx.notify(tr("官网快捷键更改已中止。回到原账号的完整快捷键页可以撤销已更改的组合"));
      } finally {
        running = false;
      }
    };
  }

  // features/input/keyboard-settings.ts
  function controls(ctx, change) {
    const { doc } = ctx;
    const section = doc.createElement("section");
    section.dataset.toolboxUi = "keyboard-bridge";
    section.style.cssText = "display:block;padding-block:12px";
    const editor2 = doc.createElement("div");
    editor2.dataset.toolboxKeyboard = "inline";
    section.append(editor2);
    const add = (label4, run) => {
      const button2 = doc.createElement("button");
      button2.type = "button";
      button2.textContent = label4;
      button2.style.cssText = "border:1px solid GrayText;border-radius:6px;padding:5px 9px;background:Canvas;color:CanvasText;font:inherit;cursor:pointer";
      button2.addEventListener("click", run);
      section.append(button2);
    };
    add(tr("应用官网快捷键预设"), () => {
      void change(false);
    });
    add(tr("撤销上次官网预设"), () => {
      void change(true);
    });
    return section;
  }
  function installKeyboardSettings(ctx) {
    const { doc, win: win2 } = ctx;
    const change = createNativeRestore(ctx);
    let section = null;
    const clear = () => {
      section?.querySelector("[data-toolbox-keyboard]")?.dispatchEvent(new win2.Event("chatgpt-toolbox:unmount-shortcuts"));
      section?.remove();
      section = null;
    };
    function mount() {
      if (doc.location.pathname !== KEYBOARD_PATH) {
        clear();
        return;
      }
      const bindings3 = readVisibleBindings(doc);
      if (bindings3) rememberBindings(doc, bindings3);
      if (section?.isConnected) return;
      const anchor = nativeKeyboardRows(doc).at(-1);
      if (!anchor) return;
      clear();
      section = controls(ctx, change);
      anchor.after(section);
      section.querySelector("[data-toolbox-keyboard]")?.dispatchEvent(new win2.Event("chatgpt-toolbox:mount-shortcuts", { bubbles: true }));
    }
    const observer = new win2.MutationObserver(() => {
      if (section || doc.location.pathname === KEYBOARD_PATH) mount();
    });
    observer.observe(doc.documentElement, { childList: true, subtree: true, characterData: true });
    const account = watchKeyboardAccount(
      doc,
      {
        capture: captureActiveIdentity,
        read: readActiveScope,
        watch: watchActiveScope
      },
      { changed: mount, error: (e) => ctx.report(tr("官网快捷键账户"), String(e)) }
    );
    win2.addEventListener("storage", (event) => forgetCachedBindings(doc, event), {
      signal: ctx.signal
    });
    ctx.onCleanup(() => {
      account();
      observer.disconnect();
      clear();
    });
    mount();
  }

  // site/route.ts
  function onRouteChange(win2, signal, changed) {
    const navigation = win2.navigation;
    if (navigation) navigation.addEventListener("currententrychange", changed, { signal });
    else win2.addEventListener("popstate", changed, { signal });
  }
  function navigateWithin(win2, path) {
    const index = win2.history.state?.idx;
    if (typeof index !== "number") {
      win2.location.assign(path);
      return;
    }
    const key2 = Math.random().toString(36).slice(2, 10);
    const state = { usr: null, key: key2, idx: index + 1 };
    win2.history.pushState(state, "", path);
    win2.dispatchEvent(new win2.PopStateEvent("popstate", { state }));
  }

  // site/input/locked-new-chat.ts
  var projectRoute = /^\/g\/(g-p-[a-f\d]{32})(?:-([^/]+))?\/(project|c\/[^/]+)\/?$/iu;
  var lockNowName = /^(?:lock now|立即锁定|立即上锁)$/iu;
  function isLockNowButton(doc, target2) {
    const button2 = target2 instanceof doc.defaultView.Element ? target2.closest("button") : null;
    return !!button2 && activePage(doc).contains(button2) && lockNowName.test((button2.getAttribute("aria-label") || button2.textContent).trim());
  }
  function lockedProject(doc) {
    const route = projectRoute.exec(doc.location.pathname);
    if (!route) return null;
    const [, id, slug, view] = route;
    const page = activePage(doc);
    const landing = view === "project";
    const password = doc.querySelector('input[type="password"]');
    const lockControl = landing && [...page.querySelectorAll("button")].some(
      (b) => lockNowName.test((b.getAttribute("aria-label") || b.textContent).trim())
    );
    if (slug !== "locked-chats" && !lockControl && !(landing && password)) return null;
    return {
      landing,
      password,
      verified: lockControl,
      path: "/g/" + id + "/project"
    };
  }
  function verifiedLockedProjectPath(doc) {
    const project = lockedProject(doc);
    return project?.verified ? project.path : null;
  }
  function inUnlockedLockedProject(doc) {
    const project = lockedProject(doc);
    return !!project && !project.password && (project.verified || !project.landing);
  }
  function openLockedComposer(doc) {
    const project = lockedProject(doc);
    if (!project) return false;
    const { landing, password, path } = project;
    if (password || landing) (password ?? editor(doc))?.focus({ preventScroll: true });
    else navigateWithin(doc.defaultView, path);
    return true;
  }

  // site/tools/sidebar.ts
  var SIDEBAR = "[data-sidebar-navigation-root]";
  var FRAME_STATE = "[data-app-shell-sidebar-open]";
  var TOGGLE2 = 'button[data-app-shell-sidebar-toggle][aria-controls="app-shell-sidebar"]';
  var SIDEBAR_MOUNT = `${FRAME_STATE},${TOGGLE2}`;
  var SIDEBAR_STATE_ATTRIBUTE = "data-app-shell-sidebar-open";
  var RAIL_BLANK = '[data-app-navigation-rail] > button[aria-controls="app-shell-sidebar"]:not([data-app-shell-sidebar-toggle])';
  var NEW_CHAT_ACTION = 'button[data-initial-home-action="new-chat"]';
  var NEW_CHAT_NAME = /^(?:New chat(?: outside a project)?|New conversation|新建对话|新建聊天)$/iu;
  function visibleToggle(doc) {
    return [...doc.querySelectorAll(TOGGLE2)].find(
      (button2) => button2.checkVisibility()
    ) ?? null;
  }
  function collapseSidebar(doc) {
    const toggle = visibleToggle(doc);
    if (!toggle || !committedFiber(toggle)) return false;
    if (doc.querySelector(FRAME_STATE)?.getAttribute(SIDEBAR_STATE_ATTRIBUTE) === "false")
      return true;
    if (toggle.getAttribute("aria-expanded") === "true") toggle.click();
    return false;
  }
  function isSidebarToggle(doc, target2) {
    return target2 instanceof doc.defaultView.Element && !!target2.closest(TOGGLE2);
  }
  function isNewChatControl(doc, target2) {
    if (!(target2 instanceof doc.defaultView.Element)) return false;
    const button2 = target2.closest("button,a");
    if (!button2 || button2.closest("[data-turn-key],form")) return false;
    return button2.matches(NEW_CHAT_ACTION) || NEW_CHAT_NAME.test((button2.getAttribute("aria-label") || button2.textContent).trim());
  }
  function watchNewChatGesture(doc, signal, handle) {
    const win2 = doc.defaultView;
    const options = { capture: true, signal };
    win2.addEventListener(
      "keydown",
      (e) => {
        if (e.isTrusted && (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.code === "KeyO")
          handle(e);
      },
      options
    );
    win2.addEventListener(
      "click",
      (e) => {
        if (e.isTrusted && isNewChatControl(doc, e.target)) handle(e);
      },
      options
    );
  }

  // features/input/locked-new-chat.ts
  function installLockedNewChat(ctx) {
    const { doc, win: win2, signal } = ctx;
    watchNewChatGesture(doc, signal, (event) => {
      if (!(event instanceof win2.KeyboardEvent) || !openLockedComposer(doc)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    });
  }

  // features/input/index.ts
  var input = {
    id: "input",
    name: tr("输入、快捷键和 Prompt"),
    description: tr("发送和换行、自定义翻译、复制提示词开新对话。"),
    fields: inputFields,
    actions: [
      {
        id: "native-keyboard",
        label: tr("快捷键设置…"),
        menu: true,
        run(ctx) {
          if (ctx.doc.location.pathname === KEYBOARD_PATH) {
            ctx.doc.querySelector('[data-toolbox-keyboard="inline"]')?.scrollIntoView({ block: "start" });
          } else {
            ctx.doc.location.hash = "settings/Keyboard";
          }
        }
      }
    ],
    start(ctx) {
      installKeyboardSettings(ctx);
      installLockedNewChat(ctx);
      installKeyboard(ctx, installComposition(ctx));
      installCopyDraft(ctx);
    }
  };
  var input_default = input;

  // site/models/watch.ts
  var MODEL_SURFACE = [
    COMPOSER_SELECTOR,
    'button[data-composer-navigation-target="reasoning"]',
    '[role="menu"][data-radix-menu-content]',
    "[data-reasoning-slider]",
    "[data-composer-voice-start]",
    VOICE_END
  ].join(", ");
  var COMPOSER_CONTENT = EDITOR_SELECTOR + ", [data-dictation-recording-controls]";
  var MUTATION_CONTEXT = MODEL_SURFACE + ", " + COMPOSER_CONTENT;
  function isNativeModelControl(doc, target2) {
    if (!target2 || !("closest" in target2)) return false;
    const element2 = target2;
    const row = element2.closest(
      '[data-reasoning-slider], [role="menuitemradio"][data-radix-collection-item]'
    );
    return !!row && !!modelMenu(doc)?.contains(row);
  }
  function affectsModelSurface(mutation) {
    const target2 = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
    if (target2?.closest(TURN_SELECTOR) || target2?.closest("[data-toolbox-model-ui]")) return false;
    if (mutation.type === "attributes") {
      return mutation.attributeName === ACTIVE_PAGE_ATTRIBUTE || !!target2?.matches(MODEL_SURFACE);
    }
    const owner = target2?.closest(MUTATION_CONTEXT);
    if (owner && !owner.matches(COMPOSER_CONTENT)) return true;
    return [...mutation.addedNodes, ...mutation.removedNodes].some((node) => {
      if (node.nodeType !== 1) return false;
      const el = node;
      return !el.hasAttribute("data-toolbox-model-ui") && (el.matches(MODEL_SURFACE) || !!el.querySelector(MODEL_SURFACE));
    });
  }
  function watchModelSurface(doc, signal, update, newChat) {
    const view = doc.defaultView;
    if (!view || signal.aborted) return;
    let frame = null;
    let retry = null;
    let attempt = 0;
    const delays = [80, 200, 450, 900, 1800, 3500];
    const check = () => {
      frame = null;
      if (signal.aborted || update() !== false || attempt >= delays.length) return;
      retry = view.setTimeout(() => {
        retry = null;
        frame = view.requestAnimationFrame(check);
      }, delays[attempt++]);
    };
    const schedule = () => {
      if (signal.aborted) return;
      if (retry !== null) view.clearTimeout(retry);
      retry = null;
      attempt = 0;
      if (frame === null) frame = view.requestAnimationFrame(check);
    };
    const observer = new view.MutationObserver((mutations) => {
      if (mutations.some(affectsModelSurface)) schedule();
    });
    observer.observe(doc.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        "aria-expanded",
        "aria-checked",
        "aria-pressed",
        "aria-disabled",
        "disabled",
        "data-selected-reasoning-effort",
        COMPOSER_PLACEMENT_ATTRIBUTE,
        ACTIVE_PAGE_ATTRIBUTE
      ]
    });
    view.addEventListener("popstate", schedule, { signal });
    if (newChat) {
      watchNewChatGesture(doc, signal, (event) => {
        if (event instanceof view.MouseEvent && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey))
          return;
        if (event instanceof view.KeyboardEvent && event.repeat) return;
        newChat();
        schedule();
      });
    }
    doc.addEventListener(
      "focusin",
      (event) => {
        if (event.target === modelTrigger(doc)) schedule();
      },
      { signal }
    );
    signal.addEventListener(
      "abort",
      () => {
        observer.disconnect();
        if (frame !== null) view.cancelAnimationFrame(frame);
        if (retry !== null) view.clearTimeout(retry);
      },
      { once: true }
    );
    schedule();
  }

  // features/models/default-level.ts
  var KEY = "model.default";
  var BUILT_IN = {
    version: "6.3 Astra",
    model: "gpt-6.3-astra-wm",
    effort: "standard",
    tier: "fast",
    label: "GPT-6.3 Astra · Medium"
  };
  var RESTRICTED = {
    version: "6.2",
    model: "gpt-6-2-instant",
    effort: null,
    tier: null,
    label: "GPT-6.2 · Instant"
  };
  var PURE_WINDOW_MS = 1e4;
  var PURE_TRIES = 3;
  function newChatPlace(doc) {
    if (!isNewChat(doc)) return null;
    if (temporaryChat(doc)) return "temporary";
    return verifiedLockedProjectPath(doc) ? "locked" : "ordinary";
  }
  function isDefaultLevel(value) {
    if (!value || typeof value !== "object") return false;
    const level = value;
    return typeof level.version === "string" && typeof level.model === "string" && (level.effort === null || typeof level.effort === "string") && (level.tier === null || typeof level.tier === "string") && typeof level.label === "string";
  }
  function readDefault(ctx, place) {
    const saved2 = ctx.settings.get(KEY, null);
    if (saved2 === false) return null;
    if (place !== "ordinary") return RESTRICTED;
    return isDefaultLevel(saved2) ? saved2 : BUILT_IN;
  }
  var describe = (level) => level.label + (level.tier === "fast" ? " · Fast" : "");
  function saveCurrentAsDefault(ctx) {
    const state = nativeController(ctx.doc);
    const row = state && nativeLevels(state).find((level2) => levelSelected(state, level2));
    if (!state || !row) {
      ctx.notify(tr("还没读到当前档位，请在有输入框的页面再试"));
      return;
    }
    const level = { ...row, tier: state.tier };
    ctx.settings.set(KEY, level);
    ctx.notify(tr("新对话默认使用 {0}", describe(level)));
  }
  function useSiteDefault(ctx) {
    ctx.settings.set(KEY, false);
    ctx.notify(tr("新对话改用官网默认档位"));
  }
  function newChatDefault(ctx) {
    const { doc, signal } = ctx;
    let at = null;
    let done = false;
    let choosing = false;
    let path = "";
    let tries = [];
    const choose = (level, name) => {
      choosing = true;
      void chooseLevel(doc, level, signal, level.tier ?? void 0).then((ok) => {
        choosing = false;
        if (signal.aborted || !ok && !isNewChat(doc)) return;
        ctx.diagnose(
          name,
          ok,
          ok ? tr("官网已确认 {0} · site/models/levels.ts", describe(level)) : tr("官网没有确认 {0} · site/models/levels.ts", describe(level))
        );
      });
    };
    return {
      /**
       * 加锁和临时聊天里一直用纯 Instant。官网发完第一条会把它改记成 gpt-6-2，按钮照样写着 Instant，
       * 之后的消息却会自动升到推理档并消耗额度。只纠正这一种情况，用户选的其他档位不动。
       */
      keepPureInstant() {
        if (choosing || ctx.settings.get(KEY, null) === false) return;
        if (!inUnlockedLockedProject(doc) && !temporaryChat(doc)) return;
        const state = nativeController(doc);
        if (!state || state.blocked || !onAutoInstant(state, RESTRICTED)) return;
        const now = Date.now();
        if (path !== doc.location.pathname) tries = [];
        path = doc.location.pathname;
        tries = tries.filter((time) => now - time < PURE_WINDOW_MS);
        if (tries.length >= PURE_TRIES) return;
        tries.push(now);
        choose(RESTRICTED, tr("保持纯 Instant"));
      },
      /** 用户点了新建对话。首页地址不变时，只有这个手势能说明是另一段新对话。 */
      restart() {
        done = false;
      },
      /** 用户已经自己选了档位，这段新对话不再改动。 */
      yield() {
        at = newChatPlace(doc);
        done = true;
      },
      /** 返回 false 表示官网目录还没就绪，需要稍后再试。 */
      apply() {
        const place = newChatPlace(doc);
        if (place !== at) {
          at = place;
          done = false;
        }
        if (!place || done) return true;
        const wanted = readDefault(ctx, place);
        if (!wanted) {
          done = true;
          return true;
        }
        const state = nativeController(doc);
        const ready = state && !state.blocked && nativeLevels(state).some(
          (row) => row.version === wanted.version && row.model === wanted.model && row.effort === wanted.effort
        );
        if (!ready) return false;
        done = true;
        choose(wanted, tr("新对话默认档位"));
        return true;
      }
    };
  }

  // features/models/keys.ts
  var steps2 = [
    {
      key: "model.lower",
      label: tr("模型降一档"),
      defaultValue: reservedModelBindings.lower,
      action: { step: -1 }
    },
    {
      key: "model.raise",
      label: tr("模型升一档（不会升到 Pro）"),
      defaultValue: reservedModelBindings.raise,
      action: { step: 1 }
    }
  ];
  var picks = [
    {
      key: "model.pick.luna",
      label: "6 Luna Medium",
      version: "6 Luna",
      model: "gpt-6-luna-wm",
      effort: "standard"
    },
    {
      key: "model.pick.sol-medium",
      label: "6.2 Sol Medium",
      version: "6.2",
      model: "gpt-6-2-thinking-wm",
      effort: "standard"
    },
    {
      key: "model.pick.sol-xhigh",
      label: "6.2 Sol Extra High",
      version: "6.2",
      model: "gpt-6-2-thinking-wm",
      effort: "xhigh"
    }
  ];
  var bindings2 = [
    ...steps2,
    ...picks.map(({ key: key2, label: label4, version, model, effort }, index) => ({
      key: key2,
      label: tr("选择 {0}", label4),
      defaultValue: `Alt+Digit${index + 1},Alt+Numpad${index + 1}`,
      action: { pick: { version, model, effort }, label: label4 }
    }))
  ];
  var modelFields = bindings2.map(
    ({ key: key2, label: label4, defaultValue }) => ({
      kind: "shortcut",
      key: key2,
      label: label4,
      defaultValue
    })
  );
  function insideToolboxField(ctx, event) {
    return event.composedPath().some(
      (node) => node instanceof ctx.win.HTMLElement && (node.tagName === "INPUT" || node.tagName === "TEXTAREA") && node.getRootNode() instanceof ctx.win.ShadowRoot
    );
  }
  function registerModelKeys(ctx, run) {
    const current2 = (index) => ctx.settings.get(bindings2[index].key, bindings2[index].defaultValue);
    const find = (matches2) => {
      const index = bindings2.findIndex((_, i) => matches2(current2(i)));
      return bindings2[index]?.action;
    };
    ctx.onCleanup(
      onReservedModelKey(ctx.doc, (chord2) => {
        const action2 = find((spec) => matchesChord(chord2, spec));
        return !!action2 && run(action2);
      })
    );
    ctx.doc.addEventListener(
      "keydown",
      (event) => {
        if (event.defaultPrevented || event.isComposing || event.repeat) return;
        const action2 = find((spec) => matchesShortcut(event, spec));
        if (!action2 || insideToolboxField(ctx, event) || !run(action2)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      { capture: true, signal: ctx.signal }
    );
  }

  // features/models/level-card.css
  var level_card_default = "/* 换档后挨着输入框的提示卡片。 */\n:host {\n  all: initial;\n  color-scheme: inherit;\n}\n[role='status'] {\n  position: fixed;\n  z-index: 2147483646;\n  box-sizing: border-box;\n  min-width: 180px;\n  max-width: min(24rem, calc(100vw - 24px));\n  padding: 13px 28px 15px;\n  border-radius: 20px;\n  /* 白色那一档靠描边和阴影与白页面分开。 */\n  background: var(--rank);\n  color: var(--cgt-on-rank);\n  border: 1.5px solid rgb(0 0 0 / 12%);\n  box-shadow: 0 14px 44px rgb(0 0 0 / 22%);\n  font-family:\n    Inter,\n    system-ui,\n    -apple-system,\n    'PingFang SC',\n    sans-serif;\n  text-align: center;\n  transform: translateX(-50%);\n  pointer-events: none;\n  opacity: 0;\n  visibility: hidden;\n  transition:\n    opacity 160ms ease-out,\n    visibility 0s 160ms;\n}\n[role='status'].on {\n  opacity: 1;\n  visibility: visible;\n  /* 出现时不做淡入：按下去就要看见。 */\n  transition: none;\n}\nsmall,\nstrong,\nspan {\n  display: block;\n}\nsmall {\n  font-size: 13px;\n  font-weight: 500;\n  line-height: 18px;\n  opacity: 0.7;\n}\nstrong {\n  font-size: 28px;\n  font-weight: 680;\n  line-height: 36px;\n  letter-spacing: -0.02em;\n}\nspan {\n  margin-top: 4px;\n  font-size: 13px;\n  line-height: 18px;\n  opacity: 0.85;\n}\n:empty {\n  display: none;\n}\n@media (prefers-reduced-motion: reduce) {\n  [role='status'] {\n    transition: none;\n  }\n}\n";

  // features/models/level-card.ts
  var ROOM2 = 130;
  var GAP = 16;
  function makeLevelCard(ctx) {
    const { doc, win: win2, signal } = ctx;
    const host = doc.createElement("div");
    host.dataset.toolboxUi = "level";
    const style2 = doc.createElement("style");
    style2.textContent = level_card_default;
    const card = doc.createElement("div");
    card.setAttribute("role", "status");
    const family = doc.createElement("small");
    const title = doc.createElement("strong");
    const note = doc.createElement("span");
    card.append(family, title, note);
    host.attachShadow({ mode: "open" }).append(style2, card);
    let timeout = 0;
    ctx.onCleanup(() => {
      win2.clearTimeout(timeout);
      host.remove();
    });
    return (level, message = "") => {
      const box = composer(doc)?.getBoundingClientRect();
      if (signal.aborted || !box) return;
      if (!host.isConnected) doc.body.append(host);
      family.textContent = level.title ? level.family : "";
      title.textContent = level.title ?? level.family;
      note.textContent = message;
      card.style.setProperty("--rank", `var(--cgt-rank-${levelRank(level)})`);
      const above = win2.innerHeight - box.bottom < ROOM2;
      card.style.left = box.left + box.width / 2 + "px";
      card.style.bottom = above ? win2.innerHeight - box.top + GAP + "px" : "auto";
      card.style.top = above ? "auto" : box.bottom + GAP + "px";
      card.classList.add("on");
      win2.clearTimeout(timeout);
      timeout = win2.setTimeout(() => card.classList.remove("on"), message ? 2800 : 1500);
    };
  }

  // features/models/index.ts
  function start2(ctx) {
    const { doc, signal } = ctx;
    const fresh = newChatDefault(ctx);
    const card = makeLevelCard(ctx);
    let latest = 0;
    function tell(message, note = message) {
      const state = nativeController(doc);
      const level = state && currentLevel(state);
      if (level) card(level, note);
      else ctx.notify(message);
    }
    function choose(level, label4) {
      const own = ++latest;
      fresh.yield();
      void chooseLevel(doc, level, signal).then((ok) => {
        if (signal.aborted || own !== latest) return;
        if (ok) tell(label4, "");
        else tell(tr("官网没有切换到 {0}，请在模型菜单里选择", label4));
        ctx.diagnose(
          tr("模型切换"),
          ok,
          ok ? tr("官网已确认 {0}", label4) : tr("官网没有确认 {0}", label4)
        );
      });
    }
    registerModelKeys(ctx, (action2) => {
      const state = inTextChat(doc) ? nativeController(doc) : null;
      if (!state || state.blocked) return false;
      const temporary = temporaryChat(doc);
      if ("pick" in action2) {
        const { pick } = action2;
        if (state.unavailableHere(pick.model)) tell(tr("官网在这个项目里不提供 {0}", action2.label));
        else if (temporary && !nativeLevels(state).some((row) => sameSelection(row, pick)))
          tell(tr("官网的临时对话不提供 {0}，可以用升降档快捷键换档", action2.label));
        else choose(pick, action2.label);
        return true;
      }
      const next = steppedLevel(state, action2.step, temporary);
      if (next) choose(next, next.label);
      else if (!temporary && !state.selected.thinkingEffort || !steps(state, temporary).length)
        tell(tr("当前模型没有可调的档位，请从模型菜单选"));
      else tell(action2.step > 0 ? tr("已经是最高档，Pro 请从模型菜单选") : tr("已经是最低档"));
      return true;
    });
    for (const type of ["pointerdown", "keydown"])
      doc.addEventListener(
        type,
        (event) => {
          if (event.isTrusted && isNativeModelControl(doc, event.target)) fresh.yield();
        },
        { capture: true, signal }
      );
    watchModelSurface(
      doc,
      signal,
      () => {
        const ready = fresh.apply();
        fresh.keepPureInstant();
        return ready;
      },
      () => fresh.restart()
    );
  }
  var models = {
    id: "models",
    name: tr("模型快捷键与默认档位"),
    description: tr(
      "新对话默认使用 6.3 Astra Medium 加 Fast，加锁和临时聊天用不了新模型，默认 6.2 Instant。快捷键升降档或直接选档，不会误入 Pro。"
    ),
    fields: modelFields,
    actions: [
      { id: "models.save-default", label: tr("把当前档位设为新对话默认"), run: saveCurrentAsDefault },
      { id: "models.site-default", label: tr("新对话使用官网默认档位"), run: useSiteDefault }
    ],
    start: start2
  };
  var models_default = models;

  // site/reading-position.ts
  var readingPageAttribute = ACTIVE_PAGE_ATTRIBUTE;
  function affectsReadingLayout(page, change) {
    if (change.type === "attributes") return true;
    const target2 = change.target;
    if (!page.contains(target2)) return false;
    const element2 = target2.nodeType === 1 ? target2 : target2.parentElement;
    return !element2?.closest(COMPOSER_SELECTOR) || !!element2.closest(TURN_SELECTOR);
  }
  var TIMELINE_SCROLL = "[data-app-action-timeline-scroll]," + DOT_MESSAGES;
  var READING_UNIT = TURN_SELECTOR + "," + DOT_MESSAGE_SELECTOR;
  function readingUnitKey(unit) {
    return turnKey(unit) ?? unit.getAttribute("data-message-id");
  }
  function readingRoute(doc) {
    return activeConversation(doc) ?? doc.location.pathname;
  }
  function siteRestoresPosition(doc) {
    return activeConversation(doc) !== null || isDots(doc);
  }
  function opensHistoryEntry(doc, event) {
    const win2 = doc.defaultView;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented)
      return false;
    let target2 = event.target instanceof win2.Element ? event.target : null;
    if (!target2) return false;
    if (event instanceof win2.KeyboardEvent) {
      if (event.key !== "Enter" || event.repeat || event.isComposing || event.keyCode === 229)
        return false;
      if (target2.matches('input[role="combobox"]')) {
        const dialog = target2.closest('[role="dialog"]');
        const option = doc.getElementById(target2.getAttribute("aria-activedescendant") ?? "");
        if (!option || !dialog?.contains(option) || !option.matches('[role="option"]')) return false;
        target2 = option;
      }
    } else if (event.button !== 0) return false;
    const link = target2.closest("a[href]");
    if (!link || link.target && link.target !== "_self" || link.hasAttribute("download"))
      return false;
    if (!link.closest(SIDEBAR) && !(link.matches('[role="option"]') && link.closest('[role="listbox"]') && link.closest('[role="dialog"]')?.querySelector('input[role="combobox"][aria-controls]')))
      return false;
    return link.origin === doc.location.origin && conversationFromPath(link.pathname) !== null;
  }
  function scrollParent(doc, child, viewportOnly) {
    const win2 = doc.defaultView;
    if (!win2) return null;
    for (let el = child.parentElement; el && el !== doc.body; el = el.parentElement) {
      const overflow = win2.getComputedStyle(el).overflowY;
      if (el.clientHeight > 0 && /^(auto|scroll|overlay)$/.test(overflow)) {
        if (!viewportOnly || el.scrollHeight > el.clientHeight) return el;
      }
    }
    const root = doc.scrollingElement;
    return root instanceof win2.HTMLElement && (!viewportOnly || root.scrollHeight > root.clientHeight) ? root : null;
  }
  function findReadingSurface(doc, previous) {
    const page = activePage(doc);
    if (!page) return null;
    const route = readingRoute(doc);
    if (previous?.page === page && previous.route === route && page.contains(previous.host) && previous.host.clientHeight > 0 && previous.host.matches(TIMELINE_SCROLL))
      return previous;
    for (const native of page.querySelectorAll(TIMELINE_SCROLL)) {
      if (native.clientHeight > 0) return { page, host: native, route };
    }
    if (previous?.page === page && previous.route === route && page.contains(previous.host) && previous.host.clientHeight > 0 && previous.host !== doc.scrollingElement)
      return previous;
    const first = page.querySelector(READING_UNIT);
    let host = first ? scrollParent(doc, first, false) : null;
    if (!host && (activeConversation(doc) || isDots(doc)) && doc.defaultView) {
      const { innerWidth, innerHeight } = doc.defaultView;
      const hit = doc.elementFromPoint(innerWidth / 2, innerHeight / 2);
      if (hit && page.contains(hit) && !hit.closest('form, nav, aside, [role="dialog"]')) {
        host = scrollParent(doc, hit, true);
      }
    }
    return host ? { page, host, route } : null;
  }
  function latestOwnMessage(doc) {
    const own = activePage(doc).querySelectorAll(DOT_MESSAGE_SELECTOR + ".self");
    const element2 = own[own.length - 1];
    return element2 ? { key: element2.dataset.messageId, element: element2 } : null;
  }
  function turnAt(surface, element2) {
    const turn = element2?.closest(READING_UNIT);
    return turn && surface.page.contains(turn) && surface.host.contains(turn) ? turn : null;
  }
  function remountedTurn(surface, key2) {
    for (const turn of surface.host.querySelectorAll(READING_UNIT)) {
      if (surface.page.contains(turn) && readingUnitKey(turn) === key2) return turn;
    }
    return null;
  }
  function readingBodies(turn, speaker) {
    if (speaker === "turn") return [turn];
    const selector = speaker === "user" ? USER_BUBBLE_SELECTOR : ASSISTANT_BODY_SELECTOR;
    return Array.from(turn.querySelectorAll(selector)).filter(
      (body) => !body.parentElement?.closest(selector) && body.closest(READING_UNIT) === turn
    );
  }
  function readingPart(turn, text) {
    for (const speaker of ["user", "assistant"]) {
      const parts = readingBodies(turn, speaker);
      const index = parts.findIndex((body) => body.contains(text));
      if (index >= 0) return { speaker, index, root: parts[index] };
    }
    return { speaker: "turn", index: 0, root: turn };
  }
  function remountedParts(turn, speaker, index) {
    const parts = readingBodies(turn, speaker);
    const previous = parts[index];
    return previous ? [previous, ...parts.filter((part) => part !== previous)] : parts;
  }
  function viewportOf(host) {
    const win2 = host.ownerDocument.defaultView;
    const rect = host.getBoundingClientRect();
    const documentScroll = host === host.ownerDocument.scrollingElement;
    return {
      top: documentScroll ? 0 : Math.max(0, rect.top + host.clientTop),
      bottom: documentScroll ? win2.innerHeight : Math.min(win2.innerHeight, rect.bottom),
      left: documentScroll ? 0 : Math.max(0, rect.left + host.clientLeft),
      right: documentScroll ? win2.innerWidth : Math.min(win2.innerWidth, rect.right)
    };
  }
  var SEPARATE_SCROLL_AREAS = `dialog, [role="dialog"], [aria-modal="true"], [role="menu"], [role="listbox"], [popover], nav, [role="navigation"], aside, [${ACTIVE_PAGE_ATTRIBUTE}="false"]`;
  function readingGestureTarget(surface, target2, gesture) {
    const doc = surface.host.ownerDocument;
    if (target2 === doc || target2 === doc.defaultView || target2 === doc.body || target2 === doc.documentElement)
      return "timeline";
    if (!(target2 instanceof doc.defaultView.Element) || !surface.host.contains(target2)) return null;
    if (target2.closest(SEPARATE_SCROLL_AREAS)) return null;
    const control2 = target2.closest(
      'form, input, textarea, select, [contenteditable="true"], [role="textbox"]'
    );
    if (!control2) return "timeline";
    if (gesture === "focus") return null;
    const form = control2.closest("form");
    if (form?.matches(COMPOSER_SELECTOR)) {
      return surface.page.contains(form) && surface.host.contains(form) ? form : null;
    }
    return target2.closest(TURN_SELECTOR) ? "timeline" : null;
  }
  function isReadingJump(doc, target2) {
    if (!(target2 instanceof doc.defaultView.Element)) return false;
    const control2 = target2.closest('button, a[href^="#"], [role="button"]');
    if (!control2 || !activePage(doc).contains(control2)) return false;
    if (control2.matches('a[href^="#"]')) return true;
    const label4 = [control2.getAttribute("aria-label"), control2.getAttribute("title")].join(" ");
    return /scroll to (?:the )?(?:bottom|end)|jump to (?:the )?(?:bottom|end)|滚动到(?:底部|末尾)|回到(?:底部|最新)|跳到(?:底部|最新)/i.test(
      label4
    );
  }

  // site/navigation.ts
  var UNIT = "[data-chatgpt-search-unit-key]";
  var TURN = TURN_SELECTOR;
  function leadText(element2) {
    const walker2 = element2.ownerDocument.createTreeWalker(element2, 4);
    let value = "";
    while (value.length < 140 && walker2.nextNode())
      value += walker2.currentNode.nodeValue?.slice(0, 140) ?? "";
    return value.replace(/\s+/g, " ").trim().slice(0, 120);
  }
  function describe2(element2, turn, role) {
    const turnId = turn.getAttribute("data-turn-key") ?? "";
    const unitElement = element2.closest(UNIT);
    const unit = unitElement?.getAttribute("data-chatgpt-search-unit-key") ?? "";
    const nativeId = element2.closest("[data-message-id]")?.getAttribute("data-message-id") ?? "";
    const searchIds = unitElement?.getAttribute("data-chatgpt-search-message-ids") ?? "";
    const ids = searchIds.match(/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}/gi) ?? [];
    const aliases = [...new Set([nativeId, unit, ...ids, turnId].filter(Boolean))];
    const key2 = (nativeId || unit || turnId) + "|" + role;
    return {
      key: key2,
      role,
      aliases,
      turnId,
      element: element2,
      label: leadText(element2) || (role === "user" ? tr("用户消息") : tr("助手回复"))
    };
  }
  function mountedMessages(doc) {
    const found = /* @__PURE__ */ new Map();
    for (const turn of turns(doc)) {
      for (const el of turn.querySelectorAll(
        [USER_BUBBLE_SELECTOR, ASSISTANT_BODY_SELECTOR, USER_UNIT_SELECTOR].join(", ")
      )) {
        const unit = el.matches(USER_UNIT_SELECTOR);
        if (unit && !el.matches(USER_BUBBLE_SELECTOR) && el.querySelector(USER_BUBBLE_SELECTOR)) continue;
        const role = el.matches(USER_BUBBLE_SELECTOR) || unit ? "user" : "assistant";
        if (el.parentElement?.closest(role === "user" ? USER_BUBBLE_SELECTOR : ASSISTANT_BODY_SELECTOR) || el.closest(TURN) !== turn)
          continue;
        const item = describe2(el, turn, role);
        if (!found.has(item.key)) found.set(item.key, item);
      }
    }
    return [...found.values()];
  }
  function messageAt(doc, el) {
    const body = el.closest(USER_BUBBLE_SELECTOR + ", " + ASSISTANT_BODY_SELECTOR);
    const turn = body?.closest(TURN);
    if (!body || !turn || !activePage(doc).contains(body)) return null;
    const role = body.matches(USER_BUBBLE_SELECTOR) ? "user" : "assistant";
    const outer = body.parentElement?.closest(role === "user" ? USER_BUBBLE_SELECTOR : ASSISTANT_BODY_SELECTOR);
    return describe2(outer ?? body, turn, role);
  }
  function hasTimeline(doc) {
    return !!activePage(doc).querySelector(TURN);
  }
  function affectsTimeline(node, descendants = true) {
    const element2 = node.nodeType === 1 ? node : node.parentElement;
    return !!element2 && (element2.matches(TURN) || descendants && !!element2.querySelector?.(TURN) || !!element2.closest(TURN));
  }
  function readingScroller(doc, item) {
    return findReadingSurface(doc, null)?.host ?? (item?.ownerDocument.scrollingElement ?? doc.documentElement);
  }
  function viewportFor(scroller) {
    const { top, bottom } = viewportOf(scroller);
    return { top, bottom, line: top + Math.min(110, Math.max(28, (bottom - top) * 0.17)) };
  }
  function isBottomControl(doc, target2) {
    const button2 = target2.closest("button");
    if (!button2 || button2.closest(TURN) || !activePage(doc).contains(button2)) return false;
    return isReadingJump(doc, button2);
  }
  function savedConversationUrl(doc, id, path) {
    if (!/^[\w-]{1,180}$/.test(id)) return null;
    const plain = "/c/" + encodeURIComponent(id);
    const known = path && /^\/(?:g\/[\w-]+\/)?c\/[\w-]+\/?$/.test(path) && path.replace(/\/$/, "").endsWith(plain);
    return new URL(known && path ? path : plain, doc.location.origin);
  }

  // features/navigator/catalog.ts
  function weave(known, visible, earlier = false) {
    if (!known.length) return [...visible];
    if (!visible.length) return [...known];
    const existing = new Set(known);
    const before = /* @__PURE__ */ new Map();
    const discovered = /* @__PURE__ */ new Set();
    let pending = [], last = null;
    for (const key2 of visible) {
      if (existing.has(key2)) {
        if (pending.length) before.set(key2, pending);
        pending = [];
        last = key2;
      } else if (!discovered.has(key2)) {
        pending.push(key2);
        discovered.add(key2);
      }
    }
    if (!last) return earlier ? [...pending, ...known] : [...known, ...pending];
    const next = [];
    for (const key2 of known) {
      for (const entry of before.get(key2) ?? []) next.push(entry);
      next.push(key2);
      if (key2 === last) for (const entry of pending) next.push(entry);
    }
    return next;
  }
  function matches(item, target2) {
    if (target2.role && target2.role !== item.role) return false;
    if (target2.messageId)
      return item.key === target2.messageId || item.aliases.includes(target2.messageId);
    return !!target2.turnId && target2.turnId === item.turnId;
  }
  var Catalog = class {
    doc;
    order = [];
    items = /* @__PURE__ */ new Map();
    mounted = [];
    constructor(doc) {
      this.doc = doc;
    }
    reset() {
      this.order = [];
      this.items.clear();
      this.mounted = [];
    }
    refresh(earlier = false) {
      const mounted = mountedMessages(this.doc);
      this.mounted = mounted;
      this.order = weave(
        this.order,
        mounted.map((item) => item.key),
        earlier
      );
      const scroller = readingScroller(this.doc, mounted[0]?.element);
      const end = scroller.scrollHeight - scroller.scrollTop + viewportFor(scroller).line;
      for (const { element: element2, ...item } of mounted)
        this.items.set(item.key, { ...item, below: end - element2.getBoundingClientRect().top });
    }
    /** 滚动时只在已挂载的有序条目中二分，避免长回复每一帧把所有正文重新扫一遍。 */
    current() {
      if (!this.mounted.length) return void 0;
      const scroller = readingScroller(this.doc, this.mounted[0]?.element);
      const { line: line2 } = viewportFor(scroller);
      let low = 0;
      let high = this.mounted.length;
      while (low < high) {
        const mid = low + high >>> 1;
        if ((this.mounted[mid]?.element.getBoundingClientRect().top ?? Infinity) <= line2)
          low = mid + 1;
        else high = mid;
      }
      return this.mounted[Math.max(0, low - 1)];
    }
    find(target2) {
      const byId = this.mounted.filter((item) => matches(item, target2));
      if (byId.length === 1) return byId[0];
      const quote = target2.quote?.exact;
      if (!quote || quote.length < 16) return void 0;
      const hits = (byId.length ? byId : this.mounted).filter(
        (item) => (!target2.role || item.role === target2.role) && item.element.textContent?.includes(quote)
      );
      return hits.length === 1 ? hits[0] : void 0;
    }
    known(target2) {
      const direct = this.items.get(target2.messageId);
      if (direct) return direct;
      const hits = [...this.items.values()].filter((item) => matches(item, target2));
      return hits.length === 1 ? hits[0] : void 0;
    }
  };

  // features/navigator/records.ts
  var PIN_LIFETIME = 30 * 24 * 60 * 60 * 1e3;
  function isPin(value) {
    return !!value && typeof value === "object" && value.kind === "pin";
  }
  function expired(pin, now) {
    return now - pin.created >= PIN_LIFETIME;
  }
  function daysLeft(pin, now) {
    return Math.max(1, Math.ceil((pin.created + PIN_LIFETIME - now) / 864e5));
  }
  function pinTitle(pin) {
    return pin.target.label || tr("已保存的位置");
  }

  // features/navigator/storage.ts
  var DATABASE = "cgt-toolbox-navigation-v1";
  var VERSION = 2;
  var TABLE = "records";
  var EXPIRY = "expiry";
  var CHANNEL = "cgt-toolbox-navigation-changed";
  var PinStore = class {
    win;
    scope;
    changed;
    opening = null;
    channel = null;
    closed = false;
    constructor(win2, scope, changed) {
      this.win = win2;
      this.scope = scope;
      this.changed = changed;
      if (typeof win2.BroadcastChannel === "function") {
        this.channel = new win2.BroadcastChannel(CHANNEL + "-" + scope);
        this.channel.onmessage = changed;
      }
    }
    open() {
      if (this.closed) return Promise.reject(new Error(tr("对话目录已关闭")));
      this.opening ??= new Promise((resolve, reject) => {
        const request = this.win.indexedDB.open(DATABASE + "-" + this.scope, VERSION);
        request.onupgradeneeded = () => {
          const { result: db, transaction } = request;
          const table = db.objectStoreNames.contains(TABLE) ? transaction.objectStore(TABLE) : db.createObjectStore(TABLE, { keyPath: "id" });
          if (!table.indexNames.contains(EXPIRY)) table.createIndex(EXPIRY, "expiresAt");
        };
        request.onsuccess = () => {
          const db = request.result;
          if (this.closed) {
            db.close();
            reject(new Error(tr("对话目录已关闭")));
            return;
          }
          db.onversionchange = () => {
            db.close();
            this.opening = null;
          };
          resolve(db);
        };
        request.onerror = () => reject(request.error ?? new Error(tr("无法打开图钉数据库")));
      }).catch((error) => {
        this.opening = null;
        throw error;
      });
      return this.opening;
    }
    /** 在一个读写事务里处理全部图钉，事务提交后才算完成。 */
    async transact(work) {
      const db = await this.open();
      const written = await new Promise((resolve, reject) => {
        const tx = db.transaction(TABLE, "readwrite");
        const table = tx.objectStore(TABLE);
        const query2 = table.getAll();
        let touched = false;
        query2.onsuccess = () => {
          try {
            touched = work(table, query2.result.filter(isPin));
          } catch (error) {
            tx.abort();
            reject(error);
          }
        };
        tx.oncomplete = () => resolve(touched);
        tx.onabort = () => reject(tx.error ?? new Error(tr("保存图钉失败")));
      });
      if (!written || this.closed) return;
      this.changed();
      this.channel?.postMessage("changed");
    }
    async read(now) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(TABLE, "readonly");
        const request = tx.objectStore(TABLE).getAll();
        tx.oncomplete = () => resolve(request.result.filter(isPin).filter((pin) => !expired(pin, now)));
        tx.onabort = () => reject(tx.error ?? request.error ?? new Error(tr("读取图钉失败")));
      });
    }
    /** edit 根据事务内的最新图钉决定新增或移除哪一个。 */
    change(edit, now) {
      return this.transact((table, pins) => {
        const update = edit(pins.filter((pin) => !expired(pin, now)));
        if (update?.add) table.put(update.add);
        if (update?.remove) table.delete(update.remove);
        return !!update;
      });
    }
    /** 真正删除到期图钉，每次打开页面运行一次。长期不关的标签页由 read 过滤，不会继续显示。 */
    purge(now) {
      return this.transact((table, pins) => {
        const old = pins.filter((pin) => expired(pin, now));
        for (const pin of old) table.delete(pin.id);
        return old.length > 0;
      });
    }
    close() {
      this.closed = true;
      this.channel?.close();
      this.channel = null;
      void this.opening?.then(
        (db) => db.close(),
        () => void 0
      );
    }
  };

  // features/navigator/library.ts
  var Library = class {
    pins = [];
    available = false;
    ctx;
    refresh;
    generation = 0;
    readNumber = 0;
    current = null;
    loading = null;
    constructor(ctx, refresh) {
      this.ctx = ctx;
      this.refresh = refresh;
    }
    reset() {
      this.generation++;
      this.current?.store.close();
      this.current = null;
      this.loading = null;
      this.pins = [];
      this.available = false;
      this.refresh();
    }
    ensure() {
      if (this.ctx.signal.aborted) return Promise.resolve();
      if (this.loading) return this.loading;
      const generation = this.generation;
      this.loading = this.connect(generation).catch(() => {
        if (generation !== this.generation || this.ctx.signal.aborted) return;
        this.current?.store.close();
        this.current = null;
        this.ctx.diagnose(
          "navigator.storage",
          false,
          tr("无法打开此账号的图钉。可在工具箱诊断中重新打开导航重试。")
        );
        this.loading = null;
      });
      return this.loading;
    }
    async connect(generation) {
      const scope = await readActiveScope(this.ctx.doc);
      if (generation !== this.generation || this.ctx.signal.aborted) return;
      if (!scope) {
        this.ctx.diagnose("navigator.storage", null, tr("尚未确认官网账号，目前可使用本页目录。"));
        this.loading = null;
        return;
      }
      const store = new PinStore(this.ctx.win, scope, () => void this.reload());
      this.current = { id: scope, store };
      await store.purge(Date.now());
      await this.reload();
    }
    async reload() {
      const current2 = this.current;
      if (!current2) return;
      const ticket = ++this.readNumber;
      const stale = () => this.current !== current2 || this.ctx.signal.aborted;
      try {
        const pins = await current2.store.read(Date.now());
        if (stale() || ticket !== this.readNumber) return;
        this.pins = pins;
        this.available = true;
        this.ctx.diagnose("navigator.storage", true, tr("当前账号的图钉可读。"));
      } catch {
        if (stale()) return;
        this.pins = [];
        this.available = false;
        this.ctx.diagnose("navigator.storage", false, tr("当前账号的图钉读取失败。"));
      }
      this.refresh();
    }
    /** 每次用户写入前再次确认账号，窗口尚未收到切换事件时也不会写入上一个用户的库。 */
    async edit(change) {
      const started = this.generation;
      await this.ensure();
      const current2 = this.current;
      const verified = await readActiveScope(this.ctx.doc).catch(() => null);
      if (this.generation !== started || !current2 || current2 !== this.current || current2.id !== verified || this.ctx.signal.aborted) {
        this.ctx.notify(tr("请先等待官网确认当前账号，再保存图钉。"));
        return false;
      }
      try {
        await current2.store.change(change, Date.now());
        return true;
      } catch {
        if (!this.ctx.signal.aborted) this.ctx.notify(tr("此项未能保存，原有图钉保持可用。"));
        return false;
      }
    }
  };

  // site/text-position.ts
  function caretAtPoint(document, x, y) {
    const doc = document;
    const caret = doc.caretPositionFromPoint?.(x, y);
    const legacy = caret ? null : doc.caretRangeFromPoint?.(x, y);
    const node = caret?.offsetNode ?? legacy?.startContainer;
    const offset = caret?.offset ?? legacy?.startOffset;
    return node && offset !== void 0 ? { node, offset } : null;
  }
  function offsetAtPoint(root, x, y) {
    const caret = caretAtPoint(root.ownerDocument, x, y);
    if (!caret || !root.contains(caret.node)) return null;
    const range = root.ownerDocument.createRange();
    range.selectNodeContents(root);
    range.setEnd(caret.node, caret.offset);
    return range.toString().length;
  }
  function textSpan(root, absolute2) {
    const walker2 = root.ownerDocument.createTreeWalker(root, 4);
    let start3 = 0;
    for (let node = walker2.nextNode(); node; node = walker2.nextNode()) {
      const end = start3 + (node.nodeValue?.length ?? 0);
      if (end > start3 && absolute2 <= end) return [start3, end];
      start3 = end;
    }
    return null;
  }
  function textRange(root, absolute2) {
    const walker2 = root.ownerDocument.createTreeWalker(root, 4);
    let remaining = Math.max(0, absolute2);
    for (let node = walker2.nextNode(); node; node = walker2.nextNode()) {
      const size = node.nodeValue?.length ?? 0;
      if (size > 0 && remaining <= size) {
        const range = root.ownerDocument.createRange();
        const start3 = Math.min(remaining, size - 1);
        range.setStart(node, start3);
        range.setEnd(node, start3 + 1);
        return range;
      }
      remaining -= size;
    }
    return null;
  }
  function textRect(root, absolute2) {
    const rect = textRange(root, absolute2)?.getBoundingClientRect();
    return rect && rect.height > 0 ? rect : null;
  }

  // features/navigator/quote.ts
  function quoteAt(text, point) {
    if (!text.trim()) return void 0;
    const position = Math.max(0, Math.min(text.length, point));
    const start3 = Math.max(0, position - 24);
    const end = Math.min(text.length, start3 + 80);
    return {
      exact: text.slice(start3, end),
      prefix: text.slice(Math.max(0, start3 - 32), start3),
      suffix: text.slice(end, end + 32),
      offset: start3,
      focus: position - start3
    };
  }
  function labelAt(text, point, [from, to]) {
    let start3 = from;
    for (const stop of text.slice(from, point).matchAll(/[。！？；.!?;\n]/gu))
      start3 = from + stop.index + 1;
    if (point - start3 > 24) start3 = point;
    const end = to - start3 >= 6 ? to : text.length;
    return text.slice(start3, Math.min(end, start3 + 80)).replace(/\s+/g, " ").trim();
  }
  function contextScore(text, start3, quote) {
    let score = 0;
    for (let i = 1; i <= quote.prefix.length; i++) {
      if (text[start3 - i] !== quote.prefix[quote.prefix.length - i]) break;
      score++;
    }
    const end = start3 + quote.exact.length;
    for (let i = 0; i < quote.suffix.length; i++) {
      if (text[end + i] !== quote.suffix[i]) break;
      score++;
    }
    return score;
  }
  function exactPoint(text, quote, expected) {
    let best = -1;
    let bestScore = -1;
    let bestDistance = Infinity;
    for (let at = text.indexOf(quote.exact); at !== -1; at = text.indexOf(quote.exact, at + 1)) {
      const score = contextScore(text, at, quote);
      const distance = Math.abs(at - expected);
      if (score > bestScore || score === bestScore && distance < bestDistance) {
        best = at;
        bestScore = score;
        bestDistance = distance;
      }
    }
    return best < 0 ? null : best + Math.max(0, Math.min(quote.focus, quote.exact.length));
  }
  function compact(text) {
    const offsets = [];
    const pieces = [];
    let space = false;
    for (let i = 0; i < text.length; i++) {
      const nextSpace = /\s/u.test(text[i]);
      if (!space || !nextSpace) {
        offsets.push(i);
        pieces.push(nextSpace ? " " : text[i]);
      }
      space = nextSpace;
    }
    offsets.push(text.length);
    return { text: pieces.join(""), offsets };
  }
  function locateQuote(text, quote) {
    if (!quote.exact) return null;
    const expected = quote.offset;
    const hit = exactPoint(text, quote, expected);
    if (hit !== null || quote.exact.trim().length < 8) return hit;
    const page = compact(text);
    const needle = compact(quote.exact);
    const mapped = page.offsets.findIndex((offset) => offset >= expected);
    const point = exactPoint(
      page.text,
      {
        ...quote,
        exact: needle.text,
        prefix: compact(quote.prefix).text,
        suffix: compact(quote.suffix).text,
        focus: Math.max(
          0,
          needle.offsets.findIndex((offset) => offset >= quote.focus)
        )
      },
      mapped < 0 ? page.text.length : mapped
    );
    return point === null ? null : page.offsets[point] ?? null;
  }

  // features/navigator/seek.ts
  function seeker(catalog, target2) {
    let started = false;
    let low = 0;
    let high = Infinity;
    let waits = 0;
    return (host) => {
      const known = catalog.known(target2);
      if (!started) {
        started = true;
        const below = known?.below ?? target2.below;
        if (below !== void 0) return host.scrollHeight - below;
      }
      const index = known ? catalog.order.indexOf(known.key) : -1;
      if (index < 0) return ++waits > 12 ? "unknown" : null;
      const first = catalog.mounted[0];
      const last = catalog.mounted[catalog.mounted.length - 1];
      if (!first || !last) return null;
      const { top, bottom } = viewportFor(host);
      if (first.element.getBoundingClientRect().top > bottom || last.element.getBoundingClientRect().bottom < top)
        return null;
      if (index < catalog.order.indexOf(first.key)) high = host.scrollTop;
      else if (index > catalog.order.indexOf(last.key)) low = host.scrollTop;
      else return null;
      const limit = host.scrollHeight - host.clientHeight;
      if (Math.min(high, limit) - low < 4) {
        low = 0;
        high = limit;
      }
      return (low + Math.min(high, limit)) / 2;
    };
  }

  // features/navigator/motion.ts
  var RETURNABLE = 12e4;
  function pause(win2, signal, ms) {
    if (signal.aborted) return Promise.resolve(false);
    return new Promise((resolve) => {
      const timer2 = win2.setTimeout(() => finish(true), ms);
      function cancel() {
        finish(false);
      }
      function finish(elapsed2) {
        win2.clearTimeout(timer2);
        signal.removeEventListener("abort", cancel);
        resolve(elapsed2);
      }
      signal.addEventListener("abort", cancel, { once: true });
    });
  }
  function destination(doc, item) {
    return {
      conversation: activeConversation(doc) ?? "",
      path: doc.location.pathname,
      title: doc.title.slice(0, 180),
      messageId: item.key,
      turnId: item.turnId,
      role: item.role,
      label: item.label,
      below: item.below
    };
  }
  var Motion = class {
    ctx;
    catalog;
    work = null;
    back = null;
    scanning = false;
    render;
    constructor(ctx, catalog, render) {
      this.ctx = ctx;
      this.catalog = catalog;
      this.render = render;
    }
    get canReturn() {
      return this.back?.route === this.route() && Date.now() - this.back.at < RETURNABLE;
    }
    route() {
      return this.ctx.doc.location.pathname;
    }
    scroll(host, top) {
      this.ctx.doc.dispatchEvent(new this.ctx.win.Event("cgt:navigate-reading"));
      host.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    }
    toDistance(below) {
      const host = readingScroller(this.ctx.doc);
      this.scroll(host, host.scrollHeight - below);
    }
    remember() {
      this.catalog.refresh();
      const item = this.catalog.current();
      const host = readingScroller(this.ctx.doc, item?.element);
      const saved2 = item && this.catalog.items.get(item.key);
      this.back = {
        route: this.route(),
        at: Date.now(),
        below: host.scrollHeight - host.scrollTop,
        delta: item ? item.element.getBoundingClientRect().top - viewportFor(host).line : 0,
        target: saved2 ? destination(this.ctx.doc, saved2) : void 0
      };
      this.render();
      this.ctx.win.setTimeout(() => !this.ctx.signal.aborted && this.render(), RETURNABLE + 50);
    }
    cancel() {
      this.work?.abort();
      this.work = null;
      if (this.scanning) {
        this.scanning = false;
        this.render();
      }
    }
    reset() {
      this.cancel();
      this.back = null;
    }
    begin() {
      this.cancel();
      this.work = new AbortController();
      return this.work.signal;
    }
    /** 失去原句时只定位到已核实的消息，并告知用户文字可能发生变化。 */
    async position(target2, delta, signal) {
      const { doc, win: win2 } = this.ctx;
      const path = this.route();
      const seek = seeker(this.catalog, target2);
      for (let tick = 0; tick < 28 && !signal.aborted && path === this.route(); tick++) {
        this.catalog.refresh();
        const hit = this.catalog.find(target2);
        const host = readingScroller(doc, hit?.element ?? this.catalog.mounted[0]?.element);
        if (hit) {
          const offset = target2.quote ? locateQuote(hit.element.textContent ?? "", target2.quote) : null;
          const rect = offset !== null && textRect(hit.element, offset) || hit.element.getBoundingClientRect();
          this.scroll(host, host.scrollTop + rect.top - viewportFor(host).line - delta);
          if (target2.quote && offset === null)
            this.ctx.notify(tr("已定位到消息，原来钉住的文字可能已修改。"));
          return true;
        }
        const top = seek(host);
        if (top === "unknown") return false;
        if (top !== null) this.scroll(host, top);
        if (!await pause(win2, signal, 110)) break;
      }
      return false;
    }
    async go(target2) {
      const signal = this.begin();
      this.remember();
      if (target2.conversation && target2.conversation !== activeConversation(this.ctx.doc)) return;
      let found = await this.position(target2, 0, signal);
      if (!found && !signal.aborted && !this.catalog.known(target2)) {
        this.ctx.notify(tr("这条在更早的内容里，正在往上找…"));
        await this.climb(signal, () => !!this.catalog.find(target2));
        found = !signal.aborted && await this.position(target2, 0, signal);
      }
      if (!found && !signal.aborted)
        this.ctx.notify(tr("没有找到这条消息，它可能在另一个分支里，或者已被编辑。"));
      this.render();
    }
    async goBack() {
      const place = this.back;
      if (!place || place.route !== this.route()) return;
      const signal = this.begin();
      this.back = null;
      const found = place.target && await this.position(place.target, place.delta, signal);
      if (!found && !signal.aborted && place.route === this.route()) {
        this.toDistance(place.below);
      }
      this.render();
    }
    /** 逐屏往上翻，让官网补齐更早的内容。到顶、找到目标或用户动手时停下。 */
    async climb(signal, found) {
      const route = this.route();
      const host = readingScroller(this.ctx.doc);
      this.scanning = true;
      this.render();
      let settled2 = 0;
      let previous = "";
      const deadline = Date.now() + 6e4;
      try {
        while (!signal.aborted && Date.now() < deadline && this.route() === route && host.isConnected) {
          this.scroll(host, host.scrollTop - Math.max(120, host.clientHeight * 0.6));
          if (!await pause(this.ctx.win, signal, host.scrollTop <= 2 ? 350 : 80)) return;
          this.catalog.refresh(true);
          if (found()) return;
          const extent = host.scrollHeight + "/" + this.catalog.order.length;
          settled2 = host.scrollTop <= 2 && extent === previous ? settled2 + 1 : 0;
          previous = extent;
          if (settled2 >= 5) return;
        }
      } finally {
        if (this.work?.signal === signal) {
          this.scanning = false;
          this.render();
        }
      }
    }
    async scanEarlier() {
      if (this.scanning) {
        this.cancel();
        return;
      }
      const before = this.back;
      const signal = this.begin();
      this.remember();
      const restore = this.back;
      const route = this.route();
      await this.climb(signal, () => false);
      if (signal.aborted || this.route() !== route) return;
      this.ctx.notify(tr("已收录官网本次载入的 {0} 条消息。", this.catalog.order.length));
      if (restore?.target) {
        const restored = await this.position(restore.target, restore.delta, signal);
        if (!restored && !signal.aborted) this.toDistance(restore.below);
      }
      if (this.work?.signal !== signal) return;
      this.back = before;
      this.render();
    }
  };

  // features/navigator/marks.ts
  var Marks = class {
    ctx;
    catalog;
    library;
    motion;
    constructor(ctx, catalog, library, motion) {
      this.ctx = ctx;
      this.catalog = catalog;
      this.library = library;
      this.motion = motion;
    }
    atReadingLine() {
      this.catalog.refresh();
      const item = this.catalog.current();
      if (!item) {
        this.ctx.notify(tr("当前没有已加载的消息可钉住。"));
        return;
      }
      const rect = item.element.getBoundingClientRect();
      const viewport = viewportFor(readingScroller(this.ctx.doc, item.element));
      const x = Math.max(
        1,
        Math.min(this.ctx.win.innerWidth - 1, rect.left + Math.min(30, rect.width / 3))
      );
      const y = Math.max(rect.top + 2, Math.min(rect.bottom - 2, viewport.line));
      this.pin(item, x, y, false);
    }
    /** toggle 为真时，再次点同一处会移除已有图钉。 */
    pin(item, x, y, toggle) {
      const doc = this.ctx.doc;
      const target2 = destination(doc, this.catalog.items.get(item.key) ?? item);
      if (!target2.conversation) {
        this.ctx.notify(tr("对话保存后即可固定正文位置。"));
        return;
      }
      const text = item.element.textContent ?? "";
      const at = offsetAtPoint(item.element, x, y) ?? 0;
      const quote = quoteAt(text, at);
      if (quote) {
        target2.quote = quote;
        const line2 = textSpan(item.element, at) ?? [0, text.length];
        target2.label = labelAt(text, at, line2) || quote.exact.replace(/\s+/g, " ").trim();
      }
      void this.library.edit((pins) => {
        const near = pins.find((pin) => {
          if (pin.target.conversation !== target2.conversation || !matches(item, pin.target))
            return false;
          if (!quote || !pin.target.quote) return !quote && !pin.target.quote;
          const stored = locateQuote(text, pin.target.quote);
          return stored !== null && Math.abs(stored - at) <= 6;
        });
        if (near) return toggle ? { remove: near.id } : null;
        const id = this.ctx.win.crypto.randomUUID();
        return { add: { id, kind: "pin", created: Date.now(), target: target2 } };
      });
    }
    remove(id) {
      void this.library.edit(() => ({ remove: id }));
    }
    open(pin) {
      if (pin.target.conversation === activeConversation(this.ctx.doc)) {
        void this.motion.go(pin.target);
        return;
      }
      const url = savedConversationUrl(this.ctx.doc, pin.target.conversation, pin.target.path);
      if (!url) {
        this.ctx.notify(tr("这个图钉的对话标识无效。"));
        return;
      }
      url.hash = new URLSearchParams({ "cgt-mark": pin.id }).toString();
      this.ctx.win.open(url.href, "_blank", "noopener");
    }
  };

  // features/navigator/dock.ts
  var BACK = "M9 6 4.5 10.5 9 15M5 10.5h9a5 5 0 0 1 0 10h-3";
  var BACK_LABEL = tr("回到刚才读到的位置");
  var MINUS = "M6 12h12";
  var RELOAD = "M19 12a7 7 0 1 1-2.05-4.95L19 9.1M19 4.5v4.6h-4.6";
  var SEARCH = "M15.5 15.5 20 20M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0z";
  function action(doc, face, label4, run) {
    const button2 = doc.createElement("button");
    button2.type = "button";
    button2.append(face);
    button2.title = label4;
    button2.setAttribute("aria-label", label4);
    button2.onclick = run;
    return button2;
  }
  function navigationDock(doc, toggle, back) {
    const handle = doc.createElement("div");
    handle.className = "nav-handle";
    const dock = action(doc, "≡", tr("轮次导航"), toggle);
    dock.className = "dock";
    dock.title = tr("点击展开；Esc 收起");
    dock.setAttribute("aria-expanded", "false");
    const map = doc.createElement("span");
    map.className = "dock-map";
    dock.append(map);
    const returnButton = action(doc, tr("返回"), BACK_LABEL, back);
    returnButton.hidden = true;
    handle.append(dock, returnButton);
    return { handle, dock, returnButton };
  }
  function navigationHeader(doc, hide, scan, find) {
    const header = doc.createElement("header"), title = doc.createElement("h2");
    title.textContent = tr("上下文导航");
    const reload = action(doc, icon(doc, RELOAD), tr("载入完整目录"), scan);
    header.append(
      title,
      action(doc, icon(doc, MINUS), tr("收起上下文导航"), hide),
      reload,
      action(doc, icon(doc, SEARCH), tr("筛选条目"), find)
    );
    return { header, reload };
  }
  function navigationFooter(doc, list, back) {
    const footer = doc.createElement("footer");
    const returning = action(doc, icon(doc, BACK), BACK_LABEL, back);
    footer.append(returning);
    for (const [glyph, label4, where] of [
      ["⤒", tr("跳到第一项"), "first"],
      ["↑", tr("上一项"), "previous"],
      ["↓", tr("下一项"), "next"],
      ["⤓", tr("跳到最后一项"), "last"]
    ]) {
      footer.append(action(doc, glyph, label4, () => list.jump(where)));
    }
    return { footer, returning };
  }

  // features/navigator/layout.ts
  function saved(ctx, key2) {
    const v = ctx.settings.get("navigator." + key2, null);
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  }
  function resizeHandles(doc, box) {
    const grip = doc.createElement("div");
    grip.className = "resize-grip";
    grip.title = tr("调整导航宽度");
    box.append(grip);
    const corner = doc.createElement("div");
    corner.className = "resize-corner";
    corner.title = tr("调整导航大小");
    box.append(corner);
    return { grip, corner };
  }
  var DOCK_SPACE = 26;
  function installLayout(ctx, box, header, onSize) {
    const { win: win2, doc, signal, settings } = ctx;
    const host = box.getRootNode().host;
    let width = saved(ctx, "width") ?? 168, height = saved(ctx, "height");
    let left = saved(ctx, "x"), top = saved(ctx, "y") ?? 64;
    const clamp2 = (n, lo, hi) => Math.min(Math.max(lo, hi), Math.max(lo, n));
    const apply2 = () => {
      const w = clamp2(width, 140, win2.innerWidth - 48);
      const h = clamp2(height ?? Math.min(520, win2.innerHeight * 0.7), 120, win2.innerHeight - 12);
      const x = clamp2(left ?? Infinity, 4, win2.innerWidth - w - DOCK_SPACE);
      const y = clamp2(top, 4, win2.innerHeight - h - 4);
      for (const [key2, n] of Object.entries({ x, y, w, h }))
        host.style.setProperty("--nav-" + key2, n + "px");
      onSize({ x, y, w });
    };
    const { grip, corner } = resizeHandles(doc, box);
    function draggable(node, mode) {
      let start3 = null;
      node.addEventListener(
        "pointerdown",
        (e) => {
          if (e.button !== 0 || e.target.closest("button")) return;
          start3 = { id: e.pointerId, x: e.clientX, y: e.clientY, box: box.getBoundingClientRect() };
          node.setPointerCapture(e.pointerId);
          e.preventDefault();
        },
        { signal }
      );
      node.addEventListener(
        "pointermove",
        (e) => {
          if (start3?.id !== e.pointerId) return;
          const dx = e.clientX - start3.x, dy = e.clientY - start3.y;
          if (mode === "move") {
            left = start3.box.left + dx;
            top = start3.box.top + dy;
          } else {
            width = clamp2(start3.box.width - dx, 140, Math.max(140, start3.box.right - 4));
            left = start3.box.right - width;
            if (mode === "size") height = start3.box.height + dy;
          }
          apply2();
        },
        { signal }
      );
      node.addEventListener(
        "lostpointercapture",
        () => {
          if (!start3) return;
          const rect = box.getBoundingClientRect();
          settings.set("navigator.x", Math.round(rect.left));
          if (mode === "move") settings.set("navigator.y", Math.round(rect.top));
          else settings.set("navigator.width", Math.round(rect.width));
          if (mode === "size") settings.set("navigator.height", Math.round(rect.height));
          start3 = null;
        },
        { signal }
      );
    }
    draggable(header, "move");
    draggable(grip, "width");
    draggable(corner, "size");
    win2.addEventListener("resize", apply2, { signal });
    apply2();
    return apply2;
  }

  // features/navigator/list.ts
  var HEIGHT = 30;
  var WindowedList = class {
    outer;
    inner;
    rows = [];
    start = -1;
    end = -1;
    doc;
    action;
    selectedId = null;
    constructor(doc, action2) {
      this.doc = doc;
      this.action = action2;
      this.outer = doc.createElement("div");
      this.outer.className = "nav-scroll";
      this.outer.setAttribute("aria-label", tr("目录条目"));
      this.outer.tabIndex = 0;
      this.inner = doc.createElement("div");
      this.inner.className = "nav-space";
      this.outer.append(this.inner);
      this.outer.addEventListener("scroll", () => this.draw(), { passive: true });
    }
    set(rows) {
      this.rows = rows;
      this.start = -1;
      this.inner.style.height = Math.max(HEIGHT, rows.length * HEIGHT) + "px";
      this.draw();
    }
    jump(where) {
      const entries2 = this.rows.filter((row2) => row2.kind !== "heading");
      const current2 = entries2.findIndex((row2) => row2.current);
      const selected = current2 >= 0 ? current2 : entries2.findIndex((row2) => row2.id === this.selectedId);
      const at = where === "first" ? 0 : where === "last" ? entries2.length - 1 : Math.min(entries2.length - 1, Math.max(0, selected + (where === "previous" ? -1 : 1)));
      const row = entries2[at];
      if (row) {
        this.selectedId = row.id;
        this.action(row, "open");
      }
    }
    draw() {
      const visible = Math.ceil((this.outer.clientHeight || 400) / HEIGHT);
      const start3 = Math.max(
        0,
        Math.min(
          Math.max(0, this.rows.length - visible),
          Math.floor(this.outer.scrollTop / HEIGHT) - 2
        )
      );
      const end = Math.min(
        this.rows.length,
        start3 + Math.ceil((this.outer.clientHeight || 400) / HEIGHT) + 5
      );
      if (start3 === this.start && end === this.end) return;
      this.start = start3;
      this.end = end;
      const fragment = this.doc.createDocumentFragment();
      for (let i = start3; i < end; i++) {
        const row = this.rows[i];
        if (row) fragment.append(this.makeRow(row, i));
      }
      if (!this.rows.length) {
        const empty = this.doc.createElement("p");
        empty.className = "empty";
        empty.textContent = tr("此处暂无条目");
        fragment.append(empty);
      }
      this.inner.replaceChildren(fragment);
    }
    makeRow(row, index) {
      const el = this.doc.createElement("div");
      el.className = "nav-row";
      el.style.top = index * HEIGHT + "px";
      if (row.current) el.classList.add("current");
      if (row.kind === "heading") {
        el.classList.add("group");
        el.textContent = row.title;
        return el;
      }
      const open = this.doc.createElement("button");
      open.type = "button";
      open.className = "entry";
      open.title = row.hint;
      if (row.current) open.setAttribute("aria-current", "location");
      const small = this.doc.createElement("small");
      small.textContent = row.order === void 0 ? "" : row.order + ".";
      el.dataset.role = row.role ?? row.kind;
      const title = this.doc.createElement("span");
      title.textContent = row.title;
      open.append(small, title);
      open.onclick = () => {
        this.selectedId = row.id;
        this.action(row, "open");
      };
      el.append(open);
      if (row.kind === "pin") {
        const remove = this.doc.createElement("button");
        remove.type = "button";
        remove.className = "remove";
        remove.textContent = "×";
        remove.title = tr("移除图钉");
        remove.setAttribute("aria-label", tr("移除图钉"));
        remove.onclick = () => this.action(row, "remove");
        el.append(remove);
      }
      return el;
    }
  };

  // features/navigator/panel.css
  var panel_default2 = ":host {\n  color-scheme: inherit;\n  --bg: var(--cgt-surface);\n  --ink: var(--cgt-ink);\n  --muted: var(--cgt-muted);\n  --line: var(--cgt-line);\n  --accent: var(--cgt-accent);\n  --shadow: 0 1px 3px light-dark(rgb(12 45 52 / 8%), rgb(0 0 0 / 30%));\n  color: var(--ink);\n  font:\n    13px/1.4 system-ui,\n    sans-serif;\n}\n* {\n  box-sizing: border-box;\n}\n[hidden] {\n  display: none !important;\n}\nbutton,\nselect,\ninput {\n  font: inherit;\n  color: inherit;\n}\nbutton,\nselect,\ninput {\n  border: 1px solid var(--line);\n  border-radius: 6px;\n  background: var(--bg);\n}\nbutton {\n  cursor: pointer;\n  padding: 2px 5px;\n}\nbutton:is(:hover, :focus-visible) {\n  background: color-mix(in srgb, var(--accent) 10%, var(--bg));\n}\nbutton:focus-visible,\ninput:focus-visible,\nselect:focus-visible {\n  outline: 2px solid var(--accent);\n  outline-offset: 1px;\n}\nbutton:disabled {\n  opacity: 0.52;\n  cursor: default;\n}\n.nav-handle,\n.nav-box {\n  position: fixed;\n  z-index: 31;\n  top: var(--nav-y, 64px);\n}\n.nav-handle {\n  left: calc(var(--nav-x, 100vw - 194px) + var(--nav-w, 168px) + 4px);\n  display: flex;\n  gap: 3px;\n  align-items: start;\n}\n.nav-handle > button:not(.dock) {\n  position: absolute;\n  right: 27px;\n  font-size: 10px;\n  white-space: nowrap;\n}\n.dock {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  width: 20px;\n  height: 112px;\n  padding: 5px 3px 7px;\n  gap: 5px;\n  border: 1px solid color-mix(in srgb, var(--accent) 40%, var(--bg));\n  border-radius: 7px;\n  color: var(--accent);\n  font: 18px/1 system-ui;\n}\n.dock[aria-expanded='true'] {\n  height: var(--nav-h, 356px);\n}\n.dock-map {\n  width: 9px;\n  flex: 1;\n  background: repeating-linear-gradient(\n    to bottom,\n    currentColor 0 1px,\n    transparent 1px calc(100% / var(--intervals, 7))\n  );\n  border-bottom: 1px solid currentColor;\n  opacity: 0.72;\n}\n.nav-box {\n  left: var(--nav-x);\n  width: var(--nav-w, 168px);\n  height: var(--nav-h, 356px);\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\nheader,\nnav,\n.tools,\n.entry-filters {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  background: var(--bg);\n  border: 1px solid var(--line);\n  border-radius: 8px;\n  box-shadow: var(--shadow);\n  padding: 3px;\n}\nheader {\n  padding: 4px 8px;\n  cursor: move;\n  user-select: none;\n  touch-action: none;\n}\nheader h2 {\n  flex: 1;\n  min-width: 10px;\n  margin: 0;\n  font: 600 11px/1.3 system-ui;\n  overflow: hidden;\n  white-space: nowrap;\n}\nheader button {\n  display: grid;\n  place-items: center;\n  width: 21px;\n  height: 21px;\n  padding: 0;\n}\nheader svg,\nfooter svg {\n  width: 13px;\n  height: 13px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\nnav button {\n  flex: 1;\n  border: 1px solid transparent;\n  font-size: 11px;\n  padding: 3px 5px;\n  height: 26px;\n  background: transparent;\n}\nnav button[aria-pressed='true'] {\n  background: var(--cgt-tint);\n  color: var(--cgt-on-tint);\n  font-weight: 650;\n}\n.tools {\n  flex-wrap: wrap;\n  font-size: 11px;\n}\n.tools:empty {\n  display: none;\n}\n.tools button,\n.tools select {\n  min-width: 0;\n  max-width: 100%;\n}\n.entry-filters input {\n  width: 100%;\n  min-width: 0;\n}\n.nav-scroll {\n  flex: 1;\n  min-height: 0;\n  overflow: auto;\n  scrollbar-width: thin;\n  overscroll-behavior: contain;\n}\n.nav-space {\n  position: relative;\n}\n.nav-row {\n  --mark: var(--muted);\n  --paper: var(--bg);\n  --row-ink: var(--ink);\n  position: absolute;\n  inset-inline: 0;\n  display: flex;\n  align-items: center;\n  height: 25px;\n  border: 1px solid var(--line);\n  border-radius: 6px;\n  background: var(--paper);\n  color: var(--row-ink);\n  box-shadow: var(--shadow);\n}\n.nav-row[data-role='user'] {\n  /* 和自己的消息气泡同色，回答保持中性，扫一眼就能分出是谁说的。 */\n  --mark: var(--accent);\n  --paper: var(--cgt-tint);\n  --row-ink: var(--cgt-on-tint);\n  border-color: transparent;\n}\n.nav-row.current {\n  background: var(--cgt-tint-strong);\n  color: var(--cgt-on-tint);\n  font-weight: 650;\n  box-shadow:\n    inset 3px 0 var(--cgt-action),\n    var(--shadow);\n  border-color: transparent;\n}\n.nav-row.group {\n  padding: 2px 6px;\n  font-weight: 650;\n}\n.entry {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  min-width: 0;\n  flex: 1;\n  padding: 2px 2px 2px 8px;\n  text-align: start;\n  border: 0;\n  background: transparent;\n}\n.entry small {\n  color: var(--mark);\n  font-size: 11px;\n  font-weight: 650;\n}\n.nav-row.current .entry small {\n  color: inherit;\n}\n.nav-row button:is(:hover, :focus-visible) {\n  background: color-mix(in srgb, currentColor 12%, transparent);\n}\n.nav-row button:focus-visible {\n  outline-color: currentColor;\n  outline-offset: -2px;\n}\n.entry span {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: 12px;\n}\n.remove {\n  flex: none;\n  width: 20px;\n  height: 20px;\n  padding: 0 2px;\n  border: 0;\n  background: transparent;\n  color: var(--muted);\n  font-size: 13px;\n}\nfooter {\n  display: flex;\n  gap: 3px;\n}\nfooter button {\n  display: grid;\n  place-items: center;\n  flex: 1;\n  height: 27px;\n  border-radius: 8px;\n  box-shadow: var(--shadow);\n}\n.empty {\n  color: var(--muted);\n  font-size: 11px;\n  background: var(--bg);\n}\n.resize-grip,\n.resize-corner {\n  position: absolute;\n  left: -5px;\n  width: 9px;\n  touch-action: none;\n}\n.resize-grip {\n  top: 0;\n  bottom: 10px;\n  cursor: ew-resize;\n}\n.resize-corner {\n  bottom: -3px;\n  height: 12px;\n  cursor: nesw-resize;\n}\n.pin {\n  position: fixed;\n  z-index: 30;\n  min-width: 21px;\n  padding: 2px 4px;\n  font-size: 11px;\n}\n";

  // features/navigator/panel.ts
  var RETURN_WIDTH = 40;
  var CORNER_BOTTOM = 90;
  var NavigatorPanel = class {
    root;
    filters = { section: "messages", all: false, query: "" };
    open = false;
    doc;
    actions;
    handle;
    dock;
    reload;
    box;
    tools;
    list;
    search;
    tabs = /* @__PURE__ */ new Map();
    returnButton;
    returning;
    resize;
    toolsKey = "";
    spot = { x: 0, y: 0, w: 0 };
    constructor(ctx, actions2) {
      this.doc = ctx.doc;
      this.actions = actions2;
      const host = ctx.doc.createElement("div");
      host.dataset.toolboxUi = "navigator";
      host.dataset.cgtNavigator = "";
      this.root = host.attachShadow({ mode: "open" });
      const style2 = this.doc.createElement("style");
      style2.textContent = panel_default2;
      ({
        handle: this.handle,
        dock: this.dock,
        returnButton: this.returnButton
      } = navigationDock(ctx.doc, () => this.open ? this.hide() : this.show(), actions2.back));
      this.box = this.el("section", "nav-box");
      this.box.setAttribute("aria-label", tr("对话导航"));
      this.box.hidden = true;
      const nav = this.el("nav");
      nav.setAttribute("aria-label", tr("查看类别"));
      for (const [id, name] of [
        ["messages", tr("目录")],
        ["pins", tr("图钉")]
      ]) {
        const button2 = this.btn(name, () => this.select(id));
        this.tabs.set(id, button2);
        nav.append(button2);
      }
      const line2 = this.el("div", "entry-filters");
      this.search = this.el("input");
      this.search.type = "search";
      this.search.placeholder = tr("筛选条目");
      this.search.setAttribute("aria-label", tr("筛选条目"));
      this.search.oninput = () => {
        this.filters.query = this.search.value;
        this.actions.refresh();
      };
      line2.append(this.search);
      line2.hidden = true;
      const { header, reload } = navigationHeader(
        ctx.doc,
        () => this.hide(),
        actions2.scan,
        () => {
          line2.hidden = !line2.hidden;
          if (!line2.hidden) this.search.focus();
        }
      );
      this.reload = reload;
      this.tools = this.el("div", "tools");
      this.list = new WindowedList(ctx.doc, (row, action2) => actions2.choose(row, action2));
      const { footer, returning } = navigationFooter(ctx.doc, this.list, actions2.back);
      this.returning = returning;
      this.box.append(header, nav, line2, this.tools, this.list.outer, footer);
      this.root.append(style2, this.handle, this.box);
      (ctx.doc.body ?? ctx.doc.documentElement).append(host);
      this.resize = installLayout(ctx, this.box, header, (spot) => {
        this.spot = spot;
        this.claimCorner();
        if (this.open) this.list.draw();
      });
      ctx.win.addEventListener(
        "keydown",
        (event) => {
          if (!this.open || event.key !== "Escape" || event.isComposing) return;
          event.stopPropagation();
          this.hide();
        },
        { signal: ctx.signal }
      );
      ctx.onCleanup(() => {
        host.remove();
        claimCorner(0);
      });
    }
    el(tag, cls) {
      const node = this.doc.createElement(tag);
      if (cls) node.className = cls;
      return node;
    }
    btn(label4, action2) {
      const btn = this.el("button");
      btn.type = "button";
      btn.textContent = label4;
      btn.onclick = action2;
      return btn;
    }
    setVisible(available, back, count) {
      this.handle.hidden = !available && !this.open;
      const ticks = String(Math.min(48, Math.max(2, count)) - 1);
      if (this.dock.style.getPropertyValue("--intervals") !== ticks)
        this.dock.style.setProperty("--intervals", ticks);
      this.returnButton.hidden = !back;
      this.returning.disabled = !back;
      this.claimCorner();
    }
    /** 登记右上角被目录占了多宽。只用已知的尺寸计算，不读页面布局。 */
    claimCorner() {
      const { x, y, w } = this.spot;
      const width = this.doc.defaultView.innerWidth;
      const rail = x + w + 4;
      const left = this.open ? x : rail - (this.returnButton.hidden ? 0 : RETURN_WIDTH);
      const inCorner = !this.handle.hidden && y < CORNER_BOTTOM && rail > width / 2;
      claimCorner(inCorner ? width - left : 0);
    }
    show() {
      this.open = true;
      this.box.hidden = false;
      this.handle.hidden = false;
      this.dock.setAttribute("aria-expanded", "true");
      this.resize();
      this.actions.refresh();
    }
    hide() {
      this.open = false;
      this.box.hidden = true;
      this.handle.hidden = false;
      this.dock.setAttribute("aria-expanded", "false");
      this.claimCorner();
      this.actions.refresh();
    }
    select(section) {
      this.filters.section = section;
      this.filters.query = "";
      this.search.value = "";
      this.list.outer.scrollTop = 0;
      this.actions.refresh();
    }
    update(rows, saved2, scanning) {
      if (!this.open) return;
      const { section } = this.filters;
      for (const [name, tab] of this.tabs) tab.setAttribute("aria-pressed", String(name === section));
      const key2 = JSON.stringify([section, this.filters.all, saved2, scanning]);
      if (this.toolsKey === key2) {
        this.list.set(rows);
        return;
      }
      this.toolsKey = key2;
      const controls2 = [];
      this.reload.title = scanning ? tr("停止载入") : tr("载入完整目录");
      this.reload.setAttribute("aria-label", this.reload.title);
      if (section !== "messages") {
        const scope = this.el("select");
        scope.setAttribute("aria-label", tr("会话范围"));
        for (const [value, text] of [
          ["local", tr("本对话")],
          ["all", tr("全部对话")]
        ]) {
          const opt = this.el("option");
          opt.value = value;
          opt.textContent = text;
          scope.append(opt);
        }
        scope.value = this.filters.all ? "all" : "local";
        scope.onchange = () => {
          this.filters.all = scope.value === "all";
          this.actions.refresh();
        };
        controls2.push(scope);
      }
      if (section === "pins") {
        const pin = this.btn(tr("钉住阅读位置"), this.actions.pin);
        pin.disabled = !saved2;
        controls2.push(pin);
      }
      this.tools.replaceChildren(...controls2);
      this.list.set(rows);
    }
  };

  // features/navigator/pin-layer.ts
  function bindPins(messages, pins) {
    const byId = /* @__PURE__ */ new Map();
    for (const message of messages) {
      for (const id of /* @__PURE__ */ new Set([message.key, ...message.aliases])) {
        const entries2 = byId.get(id) ?? [];
        entries2.push(message);
        byId.set(id, entries2);
      }
    }
    const result = [];
    for (const pin of pins) {
      const hits = byId.get(pin.target.messageId || pin.target.turnId)?.filter((m) => matches(m, pin.target));
      const found = hits?.length === 1 ? hits[0] : void 0;
      if (!found) continue;
      const at = pin.target.quote && locateQuote(found.element.textContent ?? "", pin.target.quote);
      const range = typeof at === "number" ? textRange(found.element, at) : null;
      result.push({ pin, element: found.element, range });
    }
    return result;
  }
  var PinLayer = class {
    root;
    nodes = /* @__PURE__ */ new Map();
    select;
    messages;
    pins;
    bound = [];
    constructor(shadow, select) {
      this.root = shadow.ownerDocument.createElement("div");
      this.select = select;
      shadow.append(this.root);
    }
    update(catalog, pins) {
      const active = /* @__PURE__ */ new Set();
      const doc = this.root.ownerDocument;
      const view = doc.defaultView;
      if (!view) return;
      const occupied = /* @__PURE__ */ new Map();
      if (this.messages !== catalog.mounted || this.pins !== pins) {
        this.messages = catalog.mounted;
        this.pins = pins;
        this.bound = bindPins(catalog.mounted, pins);
      }
      for (const { pin, element: element2, range } of this.bound) {
        const bound = element2.getBoundingClientRect();
        if (!bound.height || bound.bottom < 0 || bound.top > view.innerHeight) continue;
        const exact = range?.getBoundingClientRect();
        const rect = exact && exact.height > 0 ? exact : bound;
        if (rect.top < 0 || rect.top > view.innerHeight - 20) continue;
        const y = Math.round(rect.top / 20);
        const count = occupied.get(y) ?? 0;
        occupied.set(y, count + 1);
        let button2 = this.nodes.get(pin.id);
        if (!button2) {
          button2 = doc.createElement("button");
          button2.type = "button";
          button2.className = "pin";
          button2.textContent = tr("钉");
          this.root.append(button2);
          this.nodes.set(pin.id, button2);
        }
        button2.title = tr("定位图钉，Option 或 Alt 点击可移除");
        button2.setAttribute("aria-label", tr("定位图钉 · {0}", pinTitle(pin)));
        button2.onclick = (event) => this.select(pin, event.altKey);
        button2.style.left = Math.min(view.innerWidth - 26, Math.max(2, bound.left - 29 - count * 24)) + "px";
        button2.style.top = Math.max(1, rect.top) + "px";
        active.add(pin.id);
      }
      for (const [id, button2] of this.nodes) {
        if (!active.has(id)) {
          button2.remove();
          this.nodes.delete(id);
        }
      }
    }
  };

  // features/navigator/rows.ts
  function rowsFor(filters, catalog, pins, conversation, visible, now = Date.now()) {
    const query2 = filters.query.trim().toLocaleLowerCase();
    const has = (words) => !query2 || words.toLocaleLowerCase().includes(query2);
    if (filters.section === "messages")
      return catalog.order.flatMap((id, i) => {
        const item = catalog.items.get(id);
        if (!item || !has(item.label)) return [];
        return [
          {
            id,
            kind: "message",
            title: item.label,
            hint: item.label,
            current: id === visible,
            order: i + 1,
            role: item.role
          }
        ];
      });
    const shown2 = pins.filter(
      (pin) => (filters.all || pin.target.conversation === conversation) && has(pinTitle(pin) + " " + pin.target.title)
    ).sort((a, b) => filters.all && byConversation(a, b) || b.created - a.created);
    const rows = [];
    let group = null;
    for (const pin of shown2) {
      if (filters.all && group !== pin.target.conversation) {
        group = pin.target.conversation;
        const title2 = pin.target.title || tr("已保存对话");
        rows.push({ id: "group-" + group, kind: "heading", title: title2, hint: title2 });
      }
      const title = pinTitle(pin);
      const hint = tr("{0}\n{1} 天后自动清理", title, daysLeft(pin, now));
      rows.push({ id: pin.id, kind: "pin", title, hint });
    }
    return rows;
  }
  function byConversation(a, b) {
    return a.target.title.localeCompare(b.target.title) || a.target.conversation.localeCompare(b.target.conversation);
  }

  // features/navigator/controller.ts
  var PREVIOUS = "navigator.previous";
  var NEXT = "navigator.next";
  var NavigationApp = class {
    ctx;
    catalog;
    motion;
    library;
    marks;
    panel;
    pins;
    route;
    timer = 0;
    frame = 0;
    loadingMark = false;
    selected = "";
    cachedPins = null;
    constructor(ctx) {
      this.ctx = ctx;
      this.route = ctx.doc.location.pathname;
      this.catalog = new Catalog(ctx.doc);
      this.motion = new Motion(ctx, this.catalog, () => this.render());
      this.library = new Library(ctx, () => this.schedule());
      this.marks = new Marks(ctx, this.catalog, this.library, this.motion);
      this.panel = new NavigatorPanel(ctx, {
        refresh: () => {
          if (!this.panel.open) this.motion.cancel();
          this.refresh();
        },
        choose: (row, action2) => this.choose(row, action2),
        scan: () => void this.motion.scanEarlier(),
        back: () => void this.motion.goBack(),
        pin: () => this.marks.atReadingLine()
      });
      this.pins = new PinLayer(this.panel.root, (pin, remove) => {
        if (remove) this.marks.remove(pin.id);
        else this.marks.open(pin);
      });
      this.bind();
      this.render();
      this.schedule();
    }
    open() {
      this.panel.show();
    }
    bind() {
      const { doc, win: win2, signal } = this.ctx;
      const observe = new win2.MutationObserver((changes) => {
        if (this.route !== doc.location.pathname) {
          this.routeChange();
          return;
        }
        if (activeConversation(doc) && !this.panel.open && !this.localPins().length && !this.fragment())
          return;
        if (changes.some(
          (change) => affectsTimeline(change.target, false) || [...change.addedNodes, ...change.removedNodes].some((node) => affectsTimeline(node))
        ))
          this.schedule();
      });
      observe.observe(doc.documentElement, { subtree: true, childList: true, characterData: true });
      const unwatch = watchActiveScope(doc, () => {
        this.motion.reset();
        this.catalog.reset();
        this.library.reset();
        this.render();
        this.schedule();
      });
      win2.addEventListener("popstate", () => this.routeChange(), { signal });
      win2.addEventListener("hashchange", () => this.schedule(), { signal });
      win2.addEventListener(
        "focus",
        () => {
          void this.library.reload();
          this.schedule();
        },
        { signal }
      );
      doc.addEventListener("scroll", () => this.scrolled(), { signal, capture: true, passive: true });
      for (const event of ["wheel", "pointerdown", "touchstart", "keydown", "input"]) {
        doc.addEventListener(
          event,
          (input2) => {
            if (!this.fromToolbox(input2)) this.motion.cancel();
          },
          {
            signal,
            capture: true,
            passive: true
          }
        );
      }
      doc.addEventListener("click", (event) => this.pageClick(event), { signal, capture: true });
      doc.addEventListener("keydown", (event) => this.key(event), { signal });
      this.ctx.onCleanup(() => {
        win2.clearTimeout(this.timer);
        win2.cancelAnimationFrame(this.frame);
        observe.disconnect();
        unwatch();
        this.motion.reset();
        this.library.reset();
      });
    }
    routeChange() {
      const path = this.ctx.doc.location.pathname;
      if (this.route !== path) {
        this.route = path;
        this.motion.reset();
        this.catalog.reset();
        this.selected = "";
        this.pins.update(this.catalog, []);
      }
      this.schedule();
    }
    schedule() {
      if (this.ctx.signal.aborted || this.timer) return;
      this.timer = this.ctx.win.setTimeout(() => {
        this.timer = 0;
        this.refresh();
      }, 120);
    }
    refresh() {
      if (this.ctx.signal.aborted) return;
      if (this.route !== this.ctx.doc.location.pathname) {
        this.routeChange();
        return;
      }
      if (this.panel.open || this.localPins().length || this.fragment()) this.catalog.refresh();
      this.render();
      void this.library.ensure().then(() => this.followFragment());
    }
    localPins() {
      const route = activeConversation(this.ctx.doc);
      const all = this.library.pins;
      if (this.cachedPins?.route === route && this.cachedPins.all === all)
        return this.cachedPins.pins;
      const pins = route ? all.filter((pin) => pin.target.conversation === route) : [];
      this.cachedPins = { route, all, pins };
      return pins;
    }
    render() {
      if (this.ctx.signal.aborted || !this.panel || !this.pins) return;
      const doc = this.ctx.doc;
      const route = activeConversation(doc);
      const available = !!route || hasTimeline(doc);
      this.panel.setVisible(available, this.motion.canReturn, this.catalog.order.length);
      this.pins.update(this.catalog, this.localPins());
      if (!this.panel.open) return;
      this.selected = this.catalog.current()?.key ?? "";
      this.panel.update(
        rowsFor(this.panel.filters, this.catalog, this.library.pins, route, this.selected),
        !!route && this.library.available,
        this.motion.scanning
      );
    }
    scrolled() {
      if (!this.panel.open && !this.localPins().length || this.frame) return;
      this.frame = this.ctx.win.requestAnimationFrame(() => {
        this.frame = 0;
        if (this.panel.open && this.selected !== this.catalog.current()?.key) this.render();
        else this.pins.update(this.catalog, this.localPins());
      });
    }
    pageClick(event) {
      const el = event.target;
      if (!(el instanceof this.ctx.win.Element) || this.fromToolbox(event)) return;
      if (event.button === 0 && isBottomControl(this.ctx.doc, el)) {
        this.motion.remember();
        return;
      }
      if (!event.altKey || event.button !== 0 || event.ctrlKey || event.metaKey || el.closest('a[href], button, input, textarea, [role="button"], [contenteditable="true"]'))
        return;
      const hit = messageAt(this.ctx.doc, el);
      if (!hit) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.marks.pin(hit, event.clientX, event.clientY, true);
    }
    fromToolbox(event) {
      return event.composedPath().some((p) => p instanceof this.ctx.win.Element && p.hasAttribute("data-toolbox-ui"));
    }
    key(event) {
      if (event.repeat || !(event.target instanceof this.ctx.win.Element) || event.target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]'))
        return;
      const previous = matchesShortcut(event, this.ctx.settings.get(PREVIOUS, "Meta+ArrowUp"));
      const next = matchesShortcut(event, this.ctx.settings.get(NEXT, "Meta+ArrowDown"));
      if (!previous && !next) return;
      this.catalog.refresh();
      const current2 = this.catalog.current();
      const index = this.catalog.order.indexOf(current2?.key ?? "");
      const key2 = this.catalog.order[index + (previous ? -1 : 1)];
      const target2 = key2 && this.catalog.items.get(key2);
      if (!target2) return;
      event.preventDefault();
      void this.motion.go(destination(this.ctx.doc, target2));
    }
    choose(row, action2) {
      if (row.kind === "message") {
        const item = this.catalog.items.get(row.id);
        if (item) void this.motion.go(destination(this.ctx.doc, item));
        return;
      }
      const pin = this.library.pins.find((entry) => entry.id === row.id);
      if (!pin) return;
      if (action2 === "remove") this.marks.remove(pin.id);
      else this.marks.open(pin);
    }
    fragment() {
      const hash = this.ctx.doc.location.hash;
      return hash.startsWith("#cgt-mark=") ? new URLSearchParams(hash.slice(1)).get("cgt-mark") : null;
    }
    async followFragment() {
      const id = this.fragment();
      if (!id || this.loadingMark || !this.library.available || this.ctx.signal.aborted) return;
      const record = this.library.pins.find((pin) => pin.id === id);
      if (!record || record.target.conversation !== activeConversation(this.ctx.doc)) return;
      this.loadingMark = true;
      try {
        await this.motion.go(record.target);
        if (this.fragment() === id) {
          const { history: history2, location } = this.ctx.win;
          history2.replaceState(history2.state, "", location.pathname + location.search);
        }
      } finally {
        this.loadingMark = false;
      }
    }
  };

  // features/navigator/index.ts
  var instances = /* @__PURE__ */ new WeakMap();
  var navigator_default = {
    id: "conversation-navigator",
    name: tr("长对话目录与图钉"),
    description: tr(
      "按消息跳转、返回阅读位置。用 Option 或 Alt 点击正文保存图钉，图钉保留 30 天后自动清理。"
    ),
    fields: [
      { key: PREVIOUS, kind: "shortcut", label: tr("上一条消息"), defaultValue: "Meta+ArrowUp" },
      { key: NEXT, kind: "shortcut", label: tr("下一条消息"), defaultValue: "Meta+ArrowDown" }
    ],
    actions: [
      {
        id: "open",
        label: tr("打开对话目录"),
        menu: true,
        run(ctx) {
          instances.get(ctx.doc)?.open();
        }
      }
    ],
    start(ctx) {
      const app = new NavigationApp(ctx);
      instances.set(ctx.doc, app);
      ctx.onCleanup(() => instances.delete(ctx.doc));
    }
  };

  // site/reading-style.ts
  var assistantEmphasis = `
@media (forced-colors:none) {
  ${ASSISTANT_BODY_SELECTOR} strong { color:var(--cgt-key); }
}`;
  var userSelection = `
@media (forced-colors:none) {
  :is(${USER_BUBBLE_SELECTOR}, ${USER_BUBBLE_SELECTOR} *, ${DOT_MESSAGE_SELECTOR}.self, ${DOT_MESSAGE_SELECTOR}.self *)::selection {
    background:var(--cgt-select); color:var(--cgt-on-select); text-shadow:none;
  }
}`;
  var [LIGHT_BUBBLE] = PALETTE.tint;
  var sentColor = `
@media screen and (forced-colors:none) {
  :root:not([data-theme="dark"]) ${USER_BUBBLE_SELECTOR} {
    --color-background-user-message:var(--cgt-tint);
    --color-text-user-message:var(--cgt-on-tint);
    --color-text:var(--cgt-on-tint);
    --user-message-background-luminance:${luminance(LIGHT_BUBBLE).toFixed(4)};
    background-color:var(--cgt-tint);
    color:var(--cgt-on-tint);
  }
  :is(${COMPOSER_SELECTOR}, ${COMPOSER_SELECTOR} [data-composer-body]) {
    --color-background-composer-primary:var(--cgt-action);
    --color-text-composer-primary:var(--cgt-on-action);
  }
}`;
  var hideDisclaimer = `
:is([class*="--thread-composer-disclaimer-visibility"], .w-fit.text-pretty.text-codex-description)[data-markdown-copy="exclude"] {
  display:none !important;
}`;
  var compactComposerInset = `:root{--thread-composer-bottom-inset:16px}`;
  var PROSE = '"OpenAI Sans",var(--font-sans,system-ui),sans-serif';
  var chatFont = `
:is(${ASSISTANT_BODY_SELECTOR},${USER_BUBBLE_SELECTOR},${DOT_BODY_SELECTOR},${EDITOR_SELECTOR}) {
  --font-content:${PROSE};
  font-family:${PROSE};
}`;

  // features/reading/appearance.ts
  function addStyle(ctx, css) {
    const style2 = ctx.doc.createElement("style");
    style2.textContent = css;
    (ctx.doc.head ?? ctx.doc.documentElement).append(style2);
    ctx.onCleanup(() => style2.remove());
  }
  var boldColors = {
    id: "assistant-bold-colors",
    name: tr("回复加粗上色"),
    description: tr("浅色主题使用紫色，深色主题使用绿色。"),
    start(ctx) {
      addStyle(ctx, assistantEmphasis);
    }
  };
  var sentMessageColor = {
    id: "sent-message-color",
    name: tr("我的消息和发送键上色"),
    description: tr(
      "浅色主题里自己的消息用淡粉色。输入框的语音、发送和停止按钮浅色用紫色，深色用绿色。Dot 保留它自己的颜色。"
    ),
    start(ctx) {
      addStyle(ctx, sentColor);
    }
  };
  var selectionContrast = {
    id: "user-selection-contrast",
    name: tr("自己消息的选区换色"),
    description: tr("在自己发送的内容中选中文字时用不透明的浅蓝底，Dot 里也一样。"),
    start(ctx) {
      addStyle(ctx, userSelection);
    }
  };
  var composerDisclaimer = {
    id: "hide-composer-disclaimer",
    name: tr("隐藏“可能会出错”提示"),
    description: tr("收起输入框底部和回复下面的“ChatGPT can make mistakes”，不留空行。"),
    start(ctx) {
      addStyle(ctx, hideDisclaimer);
    }
  };
  var proseFont = {
    id: "chat-prose-font",
    name: tr("对话正文字体"),
    description: tr(
      "和 ChatGPT 对话的消息正文、输入框使用 OpenAI Sans，网站其余界面不变。公式另有开关。"
    ),
    start(ctx) {
      addStyle(ctx, chatFont);
    }
  };

  // site/formula-style.ts
  var OUTSIDE_DOT = `:not(${DOT_MESSAGES} *)`;
  var K = ".katex.katex" + OUTSIDE_DOT;
  var FORMULA_FAMILY = {
    main: "cgt-formula",
    math: "cgt-formula-math",
    blackboard: "cgt-formula-blackboard",
    size1: "cgt-formula-size1",
    size2: "cgt-formula-size2",
    size3: "cgt-formula-size3",
    size4: "cgt-formula-size4"
  };
  var F = FORMULA_FAMILY;
  var fonts = `
${K} { font-family:${F.main},KaTeX_Main,"Times New Roman",serif; }
${K} :is(.textrm,.mathit,.mathbf,.mainrm) { font-family:${F.main},KaTeX_Main; }
${K} :is(.mathnormal,.boldsymbol) { font-family:${F.math},KaTeX_Math; }
${K} :is(.mathbb,.textbb) { font-family:${F.blackboard},KaTeX_AMS; }
${K} :is(.delimsizing.size1,.delimsizing.mult .delim-size1 > span,.op-symbol.small-op) {
  font-family:${F.size1},KaTeX_Size1;
}
${K} :is(.delimsizing.size2,.op-symbol.large-op) { font-family:${F.size2},KaTeX_Size2; }
${K} .delimsizing.size3 { font-family:${F.size3},KaTeX_Size3; }
${K} :is(.delimsizing.size4,.delimsizing.mult .delim-size4 > span) {
  font-family:${F.size4},KaTeX_Size4;
}`;
  var lines = `
${K} :is(.frac-line,.overline-line,.underline-line,.hline) { border-bottom-width:.065em !important; }
${K} .vertical-separator { border-right-width:.06em !important; }
${K} svg path { stroke:currentColor; stroke-width:22px; }`;
  var spacing = `
${K} .mathnormal[style*="margin-right"] { margin-right:0 !important; }
${K} .mathnormal + .msupsub > .vlist-t > .vlist-r > .vlist > span[style*="margin-left:-"] {
  margin-left:0 !important;
}`;
  var room = `
[data-math-display="true"] .katex-display.katex-display${OUTSIDE_DOT} {
  padding-block:.25em; margin-block:-.25em;
}`;
  var handwrittenFormula = fonts + lines + spacing + room;

  // features/reading/formula-fonts/blackboard.woff2
  var blackboard_default = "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";

  // features/reading/formula-fonts/main-bold.woff2
  var main_bold_default = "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";

  // features/reading/formula-fonts/main-regular.woff2
  var main_regular_default = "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";

  // features/reading/formula-fonts/math-bold.woff2
  var math_bold_default = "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";

  // features/reading/formula-fonts/math-regular.woff2
  var math_regular_default = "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";

  // features/reading/formula-fonts/size1.woff2
  var size1_default = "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";

  // features/reading/formula-fonts/size2.woff2
  var size2_default = "d09GMgABAAAAABcwAAoAAAAATdgAABbkAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmAAgQQKoFCYKwE2AiQDYgs0AAQgBfN/B4FkG81IM5IVGWONRAgbBwKBPiGimlRq8F8mmG5HumuFjpTx2BUVFCIUm1BeKK5pRiy6+PLfdoTGPsk9oE1rFl0Wb1gkqsQEokYaI1oiXjHS+kbgkrv7hzsHb3JGvCZCSI30RCUAGMDB5D7/9bv/bKn/z+9yeu3uGQGN2/2GDdhMiTBLtqOAB6gBiS8JO06k6KnnW5UF5wp/zX3a3ewVEI5cSUhg519ewpsj3BLnGPMPaHyB5FV2KhyCI7CAqnXMusLi+NqrIjS//Uh/V9Kir1L/nckkR8BCZfeXyQLpCls/XfKGnYpXASgEBldIT+N5Hp1GTxZfWSu+KfBKtb3+2nINJp1+SI7xw/BsLjGA2qSRFFtgXtle+xmbX0RZlLEEXOADbRyL++d7Uf/97zfLdt/frtZKKRFxxBERUXpmvxWBTFpAXgMqUOCuJQLtzgLNJpA3POwL8ui/TgBdBiKF89b+cL5JAEAGAAGQAQEAAVBgPQCIgQdkQCECYqEFCBgM5AbyA2MCLwQxw7747z+AcIiFZT6CRgWeDULDPn95//eI04yX6PuzP3rfXelmPowFBM5bS2B/EgDAB4AqAqCNAQAAZED9yLtOJCD7utxYXJwwGA8uK0tKzrscrpvPDwiMlHoFF4sJs1lvXGwQ3FU6Lzpr6uat6kxmV2cSuuovOo80LEQT8/6c50LZylfZTDWLHlw62kurJpNlGL2xRecKWngybMOBPUz9rvm4h7Mbd+wkSIdrDNQIw37fxvwSUc5C/iS030jLXKHb7et6LOH1rjnKvoBH7kd1Y28vAX9sDabcLcH8a/uX6FdJxPYEjmCH2AkkjXJn2rHoecets4ZMhPhCNDs8LD8e40LI2vrZ0NkU06yQ9nSiI1FTUQtp9oY96SeIQ7LwvWdCZpKLCQzTgoPhjnDkkUeTiCsX/abCpry0i3m20MlQXwdjJnSTJpvNbp5ifrdGP2G0WiwGB+aqf9qicfApH7LY9mG7W2Xw6WSq6Fmrkwgw88PVn/R4oIsFH3d/sO5XyTrz67U64bkRu130Wd+nvSbERCScMO5A35dJk0k4HmkKdkhPKrdudSqnw6ej9KGTkbOeNl8c+uvwhNGIj0UYw6ZizzQQxELDXNRc2FTIRMSMxIrok7uGlY8/Ma8S1UTItdxT8fs0cXszzpY4MR2mivpZtk2GXs87nbBfm3gg+0L5AlPPbCN1KrcqlVfST8Tu8XtL6zses1tuamxouJh2VLrTe4fGZyx6l8zYZJl2TM7Ojr/l9azNPjc1gU9I3C3WsR3TP+cRLjY/JWzjXofczRlymvyGz8xg6cRPVZZgA830XOyxlqjDHPfmLFtoWBAE5iPI2YEBGm9e9jMoncqHhDYaMgHNaoLjG/TMFYozn7Ta3srJVH6rxN3oVDrrnbPmY25gb/uocAH1SvFSE34tu5TjJ9WbJwepa4VwKBvGJhZGZUGO2rqNC8joIuF2k6gv0W5gmARr3g8E9zCoCz/lfnxcwa1IJiKaIxt91nmt5hLsbf9ZuIMHPmSQHxiRXMFVHP+Y+2lhZkFst7TVb7OPmqPlDtG5QxytgICArAE0h9pbR66WAzaMew47iLHlrMq/cFVkcwThNLuQQR6+qpBbqWbPG2T+z8srtwS/JrNVvN6lyTyE3FjC11PKkCba5n/K//QmZdkB3zhEn7eqeCrrPP04jMhhRHb8h7P0DL00o0BhpBVG2lDFzCUUav/H2a9JPNb0XPFLiWbsBmpIxf+WciMU2Jr3c7++/vLbsOTiUGDSxlrDnqEtdQI2yGCD/MTFGwxEHw+hD2ZXcypsriotM+uGb+6LbFN8Ta9I3BtfY2K/6Jt7I4uprXLZKjirZx+gH0aKFaE1ZrY2NJc1rgk8F+BDW2o/tD5QM84KzdWyzaE1CnEkUJVD9wO09H5lmPWX9EtpPvx7473ivaP76EezKk6FztWuZmbd8KOBxPUWi3rjJL+e6naX7kpTzX4E1PeWMoTu9aT+WyIslHGIhoncanK7O5TRCPXASfOawmpuiT1C3FqG9yxXrkYKSNg+SQJj/Td4nOhUJ0Mci+1uBKjx2I+JTvWT1Ldw7ARtlIYzQiW9HYLqemkGTvmMvhbFaN90QPtOx84wcEzwXX0Hef1mqUdxY05yjO83OEN9HRTDhYHs4Dm06tRvPOr1YTSQ9yRost+PVYu+WW8fG7w+ac7S995zfXrlclfXzZsB/n8rkDmi/qwEAaxOSdrPo3WgScSe1Yk/jYNYI0EVmOavSCXXuO3x2TFVyVCJauzs4zyvSgpFycflHX4SVeRt4UGUkK9DvnjtwfkP7/55q12Pux+ev3Tgym+XJfyob2+aO/9a9Kiw44P2X5Xq4uMXr7FMX/j9ZugQjvq8vv9E0zpnyrXFBzSg/RRSjefmSV87N1facSX67qe3Kefxqqa5c69LR/Gq9/u+r36BfezidG/7r1FAbye97jm8z562FxFvVRdk7Olt6mvSIa8ifc0rmsNLU50fsB7ZW2zbp8H6wSe/Qxw9XJRVnNED7UiBvDBTOtzlBfSPlnmcLrG/Myx5HRFWdnpGD+fL8+XtZATpQYoyitKlw51evgpE7Tm83158Ggkg8N23FY19za8gOnJvY29D+u7+fC6ZQLOgjsmlcAUadTyFKjjK94wfDE81LYJuGjWpyYekKstllQg6Q1VXOW6JGA2UJ0dwsUtku3zv4xkVW8h7r5b3nlLIVs18fO+yTcT7qFUug0GKTB4onltbVxMlqW2z2qpvDFDYP8hjvMRp42b8giby5wAAnxWvrf68efLf4/RDVCUAkIEU2oGNoTS0NCD/OwJ5b5TkFyM/A/Ie5K75Q5FNQEccUP6k5EXhyH3woUFS6msQvuFokhTKKRlQRkuDrO+2S/WG5VQB9FE+hB7KInRXeW14/bN7EuQQTnqIBC4DWWXQ4800DIbOOwFCU7/zRwBHaP4koCNe/mz+t0jgbA54eWy2FUcoDAASyyPq3B+BSDzVnwQcvMOfHfQUX9eIAymy8o1OLJqx+eIpadeRPR4e8LMl4JkG6ca12aLe6/QyXIJnbcnrtXIbiAQ1OlfD9aueJVbk9G3mf8LXtlNFD/pWdERgdzGqmsE1aocK1CNhNQpVmDmtEqqBI60yg08KFwtj9KXAICawKFp51otI/A/ci03gvlfkWuU2reoCbseHbNsM1jX7uBlvPH0D+piBUQBKIDTp0EdXo6uxyyh4Eqs0a+pMCaSpObXOl8Nv/EWNVDtyE4al67yzsGqaUJ0pmmEv3WYEJmGBwv0BZbY2vGdh5aSWmpknGZhxFM0hGYmnmLuvV3MvebmrVPRw+8N0FZWg1Yd5A1BVxuHtLothGivVgjBLvbMzI37Ok2yDUyGD02idnJ9bbtMR9mPVUl71tGkxcm6Q22e2hnE4fXkXX2rv0yvQJuV4bg8LN8nSChR54dcZ0ImJJjSphCPZtyx2e2g9bniLormjMc4JViSnQsS9PMmw3rDPlUYATMkeDxVRevs9YPBtQ6p9OOkhFalWYCjsi83F7lgqRwFr0+wxXFGS2zbhEMCaNYS6saK6iaIbNDfUdd9UT0bhTqANDmcQaF2T4IMWgRfvWIyAhNMtHVuTIaN+EJnpyd+mZVDQHcWprgW1RT30bNJbK/MtVXJH0TFFDEqWuKjEQKhg2V3bjNOkHLoVdBoF6EI9q43eO8fkax9gpzfehbdi69m3oI2gFEJKkVhpCEI8zsJx59M/ZDdJYEpKLx82Ouj0gdubxRXmEBsMJjGzFSp1T1RXMN8ACDQZY3Ko8VRSlFk26UObJyqewmZ2JkEjFSNUn7EbIq49lIjLT42+k+o0TeD3prAwF/dl4y0U6chte86bi49AaStbuOc0w56Ai/sXA21w9G/znleKdkabG+oP8DPn26d6a931y3MhLUYYZtdYyiRuRpufwS99TqxThUkYAnr6UsIfsbY8tBlXb5fR22d0WAnfRd+I6pf4BdhgsQEOiGMf3Faz9pUP4Kaopz7udeynwHxxRtpKDEU10BNUVLThmIh60WDQ099SDSDK91TXDAwhNMpsp0Mrjnn06OJ/4sfdx5oHDjAYwFTCehNX9XVAYoH/LiSjkIbuJo26ch8g3tC+Z5JuKG3mnLekq1+WZqJLBlLhXXnZnLk7UNItZIdZhP4LAAkI+lNWSEOGPLZ843nsGhA1utWsTBsIeSeRYd1fudgLUT9vKU+bAB28HfgK6gdHPagfsLeEHvVrI54OjSt1BlpiEfsapLKNX81rpWBsxwzQmZnxGkhLTIhqpZFqjYw4G3J8XVsKK9bNRNvgSRda6NXr3wESkeuJ83BXMkSvxfUAQG7INCENMURlh9Pug2kJdIbqJoiawlTSpdVgDUyKZLNn1n5TYlJWgFtHPwcee+Scs0lrBuOKfiW6j5NL9mrbQGHay+MoutBX1pBqaDk3SXXaWEIZoCjm3OdC+pu1FuBFk23dib4qWomdFwLrrrmPa1XvsbWI5mS6A5TFo8lZ1BJzIaQQZXp4IZNF8wxKnVWLroPZPasW4oYMbGlZ5bLNdbF6+XwpXAd7IHA/OAj9uc2A0o4JQL11p6oPaNcIJYkWZS+ZQ/iEkOY67ADMzCRJ0ziAdqE+xttl7lDz7Arv5bdhFS+8ZQ5DL+BUGZbuPeEQPruG4xA8Dif8z3xe/g93xgiPdGLippEQMQpFOZTOohMwyiH9lfJ0FA44cqRqf4Tp5AXqrv9GyHOe8qRM+WFXkDYhT44TbvcaR3aYrkbHYcQszJEI8YChn6Ycee5cdDqou0CTgApuSS+lk12MWbojQqCLiWA2jrHTHnmyQk/vlpBJyAgE1N8gU8dXABllB3mAWTaVRthw3coPsW6xXcXFXVLwccA1zk7lZLA+F/ITHrf7cz+Su9/UeVkfSF8dIocROIaaye1iQ3eMINVYl/hbc8agbyBhcUCO+799YMoPFfoIE+uDqgQ3UXFx0RuI0+FoM/y318vVyGF0uP3y3xDv5MPcN8weDw/4eXRusX+CYJBuXBu/1XMwvQyX4Flb8nqt3AYU8BtZl+vXhTdaYkVOq3D/CV9o+E75igYFiwFoELVuWmCX6WoaHnzotN269UhKxCimXZqmC3y/tsWT4PAYrm5cVcaCE8IsLHxx14W0e8h39WxlLNAffK+HE1J8rpRiq6ZBemoGvWByNGZeJ4FWvtK2pOF6e+ZWd7KXpBRRrr5Zy/9jH9kTAFGbJu0DD4FVXDfnLsIQDmaeZEtBUJmz1oh21IS50BZOM8yXmXICtbNFlIl70sTlqIs3/n8NhZ7yhirexlCn321oijEu50KfPpFZTFafBD8LOYlmWhpyyQUcQs0iLM5S3R9IEfW9sG3s+ZJu1MeV3Me6sSHIkwz+0/S8v2qCD0NOMR+S81qk+8sVq+JHMnrIVuGEGrMyEXLl7k/98tPo/sCpjMPbXRZDZXzzMmjfHWkGn+NcFvzs5LLBCGgFvrVO5jIdQeL/PHUsrR3BE89MzsssQadJ2eVEoaxwsVzmFuzVNUt0z9Ss67KsyM5idYSWtF6uVqB+LJjfwVlFK1T7jALRQehcFQ2lebYvPmOYlLwtyT6gFBZ4xiJDWkwL0UwB7YmOuMClUOdn1CGQfdSQR5tq4/UsrsEnVrXIHLv451lRoLTal5niFP8i9O4CWeD6OQ7FNDLCQEhMFSROtk50M9K0A1F6cB0ko+vt2smL87nWgU6twpvXRjapv+9A+wSIIj1FB4fzpHh/JTwodx+KntI0Xyd81usTSEFCfL8Hg2SASzvZScKuFsaKiKRXxMNxrPF2KkFiUy15AiOKQrN03dUAFAXngVhl0tw2nSe28Nocs4MiJmw6TkyWlLICiuULCxm+4xhFY8Arlsxcf00EOsNIp+bQziCGoggaJsJ0JcocVus4ZGzGyJAW86Yb7qz/r/LEUhA51IsGxiliWveKbT2gdBp5MugiHSUEhPW/I/G2bldNlpQGIVt+rxz+nW450V7fCUuNH0ZxkvI11J5X7qfC257Ftzi8X2+ITNW7lqpk6qUIdzytg9xv/QWOsRBJ/7zTjOP/PYlspWlyx+ez/BxC2sKSDAcl/5THAbIDRle9GtHqIEsGyiDXPcyUddy2GoQ7H3hbRrduA+Qh3uQHmKrDPtmFbWL3AMh5dLtqyR+DdnukVW7BgT/JAvMpgRdEq7+NcYT2EXUDj1G1jU6r/mnRe8qjj1rI4HEOn4aw295px4+x0uHcd6AxnqKwsIjsEFB0AxMDGl/ZNKLFrYOOrbTVMCw3rMtE06QpaG531D7wevTPAQ2ZGRUKXTxUMXI4ArFsS1PWKussHCDE8Dsc8wXVPz5LkxXPcLjaP8fdDHYZVJ1lMkW6SoXNoUfm+Xp2BGJVsgU2wwUhIgkIVdFx0bTT7sGdC8U6dI/hUghxG/tleZtWVTHM+DEkcnYWFcZ8Is8WaT3GRgvdJAcVAZW+A2vcUVEiIpgPEAPeNv9aN66QlYkFxL4NdoftmyA6UN1437my1Wi+JKXW+jqtOM5sa3/1PpLtbWG/U1vzaQ3VNwt/zJp+KiArsLm1SQk9dgcABmNRR0rm2f7h5r/cbJCTJHU8nEGdm6yhjD6lrHZcrlnSTSCyor7A7IHQSGLHVfXG1tw2VB88Yx+Yr7bdSN8UqdC4afv4f+4Zf4Z9KCQ6RAoKgRgEtNo99TYBZdfuF6klo8tB/daeZ30+ntb7WdXcTH3NqXUgOrniiU000GNHL82OF0afX+i18313Q8fxYiFTXqqoQsEFrDy5xBl91ldUR08kPuiu5Fk1Onma7QddZEZMjTcf0t2Ymdu8heMbMrVccw9Gp6ds2H6euLx0LGQsTYTufv1MrgNz4+8harNbe/UDqLYMhSQfIk4uDLoUR0nHD9qpNhahVV8TjYWBZk/nkrSotLFOWm8sugoZ0GjPVB6l3fMjkro3qNzPpAC1bRNo1HFCkV6rpmGO2665fNtEFmsNOjy+ySZeb7utbxfY4Hgt2t0cqri6g4Ch9q3hMusyv0sir9ylYvOON+2rtpXGnByinoy92y0tJb2K9lknL/m/G0jvtkCs7WL5KwA30njs9WhKxe4gRkP0VAA/976P9rh2h4K6DY+/hm1DK4OZBmNjU9kiFos095vDtxU79sEEaxq7O+zwfdjW2vxr8f7rpcOTLxKfAqM7zcN64eH2su1bdgoeXTMZ4JoQya31rOWJkFW32H7n6Xdou399AKh53M7FLeyn+yxMb82I+veP8bfJvq2CkKwPYfkq8/8eT2V+n0ZxhG/Daszf0ucP+1w4+t1KXTWXocSjJ3Q8l/f+F6ZH0Sjx47e2ZFcMGEpRvJ6yVNrZxcT381109vqAO9mF59/qE6dYK17qXLylLgqwUkjAU/bHoTXcpWvFxsRQzjLXy+TDFKIIyOp1f5edymW4K6f8G48iwEi1cyslKS15rEQUOCjTTXk+PQ1+M14faybIekLOvbbl0RoRX/4ylMzdlrPfLaOPVPV8F+P7mAXB8DrLcMUVvHF0vGSRRNnFHjD81qRBshfjMOqco1C32L+ujpA1vbgGFiAUVzpfEkJnpr57ivfphdI3p+X1ruZLKQcBOUOJ+4roYynuBnXtCZjROEQbeDHcDJ/yPj2UPojAy6TLawVXNRx/CN7dWDyXU4XhQBRzyAgjpFLgeUdjzhXWmKHAxkeTAitNwxGcnKKYmVJW0sPrP+zDDzDhm6dWKnXm2g8jACv1xPCHck6TKMmKqumGadmO6/n4lvAggBMSEZOUvgLMJ1bStXliLU2bEJneJK61WRuKNRtp2zSYMVLv4khW7FN1iU27AAA=";

  // features/reading/formula-fonts/size3.woff2
  var size3_default = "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";

  // features/reading/formula-fonts/size4.woff2
  var size4_default = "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";

  // features/reading/formula-font.ts
  var FONTS = [
    [FORMULA_FAMILY.main, main_regular_default],
    [FORMULA_FAMILY.main, main_bold_default, { weight: "700" }],
    [FORMULA_FAMILY.math, math_regular_default, { style: "italic" }],
    [FORMULA_FAMILY.math, math_bold_default, { style: "italic", weight: "700" }],
    [FORMULA_FAMILY.blackboard, blackboard_default],
    [FORMULA_FAMILY.size1, size1_default],
    [FORMULA_FAMILY.size2, size2_default],
    [FORMULA_FAMILY.size3, size3_default],
    [FORMULA_FAMILY.size4, size4_default]
  ];
  var bytes = (base64) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  async function apply(ctx) {
    const { win: win2, doc, signal } = ctx;
    const faces = FONTS.map(([name, data, look]) => new win2.FontFace(name, bytes(data), look));
    await Promise.all(faces.map((face) => face.load()));
    if (signal.aborted) return;
    for (const face of faces) doc.fonts.add(face);
    ctx.onCleanup(() => {
      for (const face of faces) doc.fonts.delete(face);
    });
    addStyle(ctx, handwrittenFormula);
  }
  var formulaFont = {
    id: "handwritten-formula",
    name: tr("公式手写体"),
    description: tr(
      "普通对话里的数学公式换成 CuteNote 手写字形，正文、代码和 Dot 不变。少数字体里没有的符号仍用官网字形。"
    ),
    start(ctx) {
      const idle = ctx.win.requestIdleCallback(
        () => {
          apply(ctx).catch((error) => ctx.report(tr("公式手写体"), errorText(error)));
        },
        { timeout: 1e3 }
      );
      ctx.onCleanup(() => ctx.win.cancelIdleCallback(idle));
    }
  };
  var formula_font_default = formulaFont;

  // site/sending/submit-gesture.ts
  var queueing = /* @__PURE__ */ new WeakSet();
  function clickSubmit(doc, byQueue, click) {
    if (byQueue) queueing.add(doc);
    try {
      return click();
    } finally {
      queueing.delete(doc);
    }
  }
  function onComposerSubmit(doc, signal, owner, submitted) {
    const win2 = doc.defaultView;
    onComposerKey(doc, owner, signal, (event) => {
      if (event.key === "Enter" && !event.repeat) submitted(false);
    });
    win2.addEventListener(
      "click",
      (event) => {
        if (!(event.target instanceof win2.Element)) return;
        const button2 = event.target.closest("button");
        if (button2 && (composer(doc)?.contains(button2) || button2.closest("[data-composer-body]")))
          submitted(queueing.has(doc));
      },
      { capture: true, signal }
    );
  }

  // features/reading/quote.ts
  var SIDE = 36;
  function walker(root) {
    return root.ownerDocument.createTreeWalker(
      root,
      root.ownerDocument.defaultView.NodeFilter.SHOW_TEXT
    );
  }
  function rememberQuote(root, point) {
    const scan = walker(root);
    let priorChars = 0;
    let tail = "";
    let current2;
    while (current2 = scan.nextNode()) {
      const text = current2;
      if (text === point.text) {
        const offset = Math.min(Math.max(0, point.offset), text.length);
        const before = (tail + text.data.slice(Math.max(0, offset - SIDE), offset)).slice(-SIDE);
        let after = text.data.slice(offset, offset + SIDE);
        while (after.length < SIDE && (current2 = scan.nextNode())) {
          after += current2.data.slice(0, SIDE - after.length);
        }
        return { before, after, at: priorChars + offset };
      }
      priorChars += text.length;
      if (text.length) tail = (tail + text.data.slice(-SIDE)).slice(-SIDE);
    }
    return null;
  }
  function nearestIndex(haystack, before, after, at) {
    const needle = before + after;
    if (!needle) return -1;
    let best = -1;
    let distance = Infinity;
    for (let from = 0; from <= haystack.length - needle.length; ) {
      const start3 = haystack.indexOf(needle, from);
      if (start3 < 0) break;
      const index = start3 + before.length;
      const delta = Math.abs(index - at);
      if (delta < distance) {
        best = index;
        distance = delta;
      }
      if (index >= at) break;
      from = start3 + 1;
    }
    return best;
  }
  function recoverQuote(root, quote) {
    const scan = walker(root);
    const texts = [];
    const pieces = [];
    let current2;
    while (current2 = scan.nextNode()) {
      const text = current2;
      if (text.length) {
        texts.push(text);
        pieces.push(text.data);
      }
    }
    const full = pieces.join("");
    let at = nearestIndex(full, quote.before, quote.after, quote.at);
    if (at < 0 && quote.before.length + quote.after.length >= 16) {
      at = nearestIndex(full, quote.before.slice(-8), quote.after.slice(0, 8), quote.at);
    }
    if (at < 0) return null;
    for (const text of texts) {
      if (at < text.length) return { text, offset: at };
      at -= text.length;
    }
    const last = texts.at(-1);
    return last ? { text: last, offset: last.length - 1 } : null;
  }

  // features/reading/anchor.ts
  function lineAt(point) {
    if (!point.text.length) return null;
    const offset = Math.min(point.offset, point.text.length - 1);
    const range = point.text.ownerDocument.createRange();
    range.setStart(point.text, offset);
    range.setEnd(point.text, offset + 1);
    const before = point.text.data.slice(Math.max(0, offset - 8), offset);
    const after = point.text.data.slice(offset, offset + 8);
    return { point: { text: point.text, offset }, range, before, after };
  }
  function currentRect(line2) {
    const { text, offset } = line2.point;
    if (!text.isConnected || !text.data.startsWith(line2.before + line2.after, offset - line2.before.length))
      return null;
    if (line2.range.startContainer !== text || line2.range.startOffset !== offset || line2.range.collapsed) {
      line2.range.setStart(text, offset);
      line2.range.setEnd(text, offset + 1);
    }
    const rect = line2.range.getBoundingClientRect();
    return rect.height > 0 ? rect : null;
  }
  function findVisibleLine(surface) {
    const doc = surface.host.ownerDocument;
    const bounds = viewportOf(surface.host);
    const height = bounds.bottom - bounds.top;
    let fallback = null;
    for (const inset of [Math.min(64, height * 0.14), Math.min(130, height * 0.31), height * 0.48]) {
      const y = bounds.top + inset;
      for (const fraction of [0.5, 0.38, 0.68]) {
        const x = bounds.left + (bounds.right - bounds.left) * fraction;
        const turn = turnAt(surface, doc.elementFromPoint(x, y));
        if (!turn) continue;
        fallback ??= turn;
        const caret = caretAtPoint(doc, x, y);
        if (!caret || caret.node.nodeType !== 3 || !turn.contains(caret.node)) continue;
        const line2 = lineAt({ text: caret.node, offset: caret.offset });
        const rect = line2 && currentRect(line2);
        if (rect && line2 && y >= rect.top - 8 && y <= rect.bottom + 8) {
          return { turn, line: line2, lineY: rect.top - bounds.top };
        }
      }
    }
    return { turn: fallback, line: null, lineY: 0 };
  }
  function captureAnchor(surface) {
    const { turn, line: line2, lineY } = findVisibleLine(surface);
    const part = line2 && turn ? readingPart(turn, line2.point.text) : null;
    return {
      turn,
      key: turn && readingUnitKey(turn),
      turnY: turn ? turn.getBoundingClientRect().top - viewportOf(surface.host).top : 0,
      line: line2,
      lineY,
      quote: part && line2 ? rememberQuote(part.root, line2.point) : null,
      speaker: part?.speaker ?? "turn",
      partIndex: part?.index ?? 0,
      partRoot: part?.root ?? null,
      scrollTop: surface.host.scrollTop,
      missingSince: null,
      nextLookup: 0
    };
  }
  function moveTo(host, requested) {
    if (Math.abs(requested - host.scrollTop) < 0.75) return;
    const maximum = Math.max(0, host.scrollHeight - host.clientHeight);
    const top = Math.min(maximum, Math.max(0, requested));
    if (Math.abs(top - host.scrollTop) >= 0.75) host.scrollTo({ top, behavior: "instant" });
  }
  function pointInTurn(anchor, turn, canLookUp) {
    if (anchor.line && anchor.partRoot && turn.contains(anchor.partRoot) && anchor.partRoot.contains(anchor.line.point.text)) {
      const rect = currentRect(anchor.line);
      if (rect) return rect;
    }
    if (canLookUp && anchor.quote) {
      for (const root of remountedParts(turn, anchor.speaker, anchor.partIndex)) {
        const point = recoverQuote(root, anchor.quote);
        if (point) {
          anchor.partRoot = root;
          anchor.line = lineAt(point);
          return anchor.line ? currentRect(anchor.line) : null;
        }
      }
    }
    return null;
  }
  function holdAnchor(surface, anchor, now) {
    const { host } = surface;
    const canLookUp = now >= anchor.nextLookup;
    if (anchor.turn && (!surface.host.contains(anchor.turn) || !surface.page.contains(anchor.turn) || readingUnitKey(anchor.turn) !== anchor.key))
      anchor.turn = null;
    if (!anchor.turn && anchor.key && canLookUp) anchor.turn = remountedTurn(surface, anchor.key);
    const top = viewportOf(host).top;
    const turn = anchor.turn;
    const rect = turn && anchor.quote ? pointInTurn(anchor, turn, canLookUp) : null;
    if (rect || turn && !anchor.quote) {
      const delta = rect ? rect.top - top - anchor.lineY : turn.getBoundingClientRect().top - top - anchor.turnY;
      moveTo(host, host.scrollTop + delta);
      anchor.scrollTop = host.scrollTop;
      anchor.missingSince = null;
      return "held";
    }
    if (turn) moveTo(host, host.scrollTop + turn.getBoundingClientRect().top - top - anchor.turnY);
    else moveTo(host, anchor.scrollTop);
    if (!anchor.key && !anchor.quote) return "held";
    anchor.missingSince ??= now;
    if (canLookUp) anchor.nextLookup = now + 300;
    return now - anchor.missingSince >= 1800 ? "recapture" : "waiting";
  }

  // site/scroll-calls.ts
  function watchScrollTo(host, moved) {
    const own = Object.getOwnPropertyDescriptor(host, "scrollTo");
    const native = host.scrollTo;
    function scrollTo(...args) {
      Reflect.apply(native, this, args);
      const top = typeof args[0] === "object" ? args[0].top : args[1];
      if (typeof top === "number") moved(top);
    }
    Object.defineProperty(host, "scrollTo", {
      configurable: true,
      writable: true,
      value: scrollTo
    });
    return () => {
      if (host.scrollTo !== scrollTo) return;
      if (own) Object.defineProperty(host, "scrollTo", own);
      else Reflect.deleteProperty(host, "scrollTo");
    };
  }

  // features/reading/before-paint.ts
  var BeforePaint = class {
    win;
    displaced;
    correct;
    host = null;
    unwatch = null;
    busy = false;
    /** displaced 回答官网滚到 top 后需不需要扶正。每次滚动都会问，不要在里面量尺寸。 */
    constructor(win2, displaced, correct) {
      this.win = win2;
      this.displaced = displaced;
      this.correct = correct;
    }
    bind(host) {
      if (host === this.host) return;
      this.unwatch?.();
      this.host = host;
      this.unwatch = host && watchScrollTo(host, this.moved);
    }
    /** 锁自己扶正时也用 scrollTo，包在这里就不会被当成官网的滚动。 */
    own(move) {
      this.busy = true;
      try {
        return move();
      } finally {
        this.busy = false;
      }
    }
    moved = (top) => {
      if (this.busy || !this.displaced(top)) return;
      this.busy = true;
      this.win.queueMicrotask(() => {
        this.busy = false;
        if (this.host) this.correct();
      });
    };
  };

  // features/reading/draft-size.ts
  var DraftSize = class {
    doc;
    observer;
    input = null;
    height = null;
    constructor(doc, changed) {
      this.doc = doc;
      this.observer = new doc.defaultView.ResizeObserver((entries2) => {
        const height = entries2.at(-1).contentRect.height;
        const before = this.height;
        this.height = height;
        if (before !== null && Math.abs(height - before) >= 1) changed(height < before);
      });
    }
    /** 每次检查都会调用。输入框还是原来那个就什么也不查。 */
    follow(page) {
      if (this.input?.isConnected && page.contains(this.input)) return;
      this.observer.disconnect();
      this.height = null;
      this.input = inputSurface(this.doc);
      if (this.input) this.observer.observe(this.input);
    }
    stop() {
      this.observer.disconnect();
      this.input = null;
    }
  };

  // features/reading/follow-send.ts
  var EXPIRES = 3e4;
  var TOP = 64;
  var SendFollower = class {
    doc;
    pending = null;
    moving = false;
    constructor(doc) {
      this.doc = doc;
    }
    submitted(byQueue, now) {
      this.pending = byQueue || !isDots(this.doc) ? null : { own: latestOwnMessage(this.doc)?.key ?? null, at: now };
    }
    cancel() {
      this.pending = null;
      this.moving = false;
    }
    /** 正在让位时返回 true，等页面下一次变化再看。false 表示可以照常锁定。 */
    yielding(surface, now) {
      const own = this.pending || this.moving ? latestOwnMessage(this.doc) : null;
      if (this.pending && now - this.pending.at > EXPIRES) this.pending = null;
      if (this.pending && own && own.key !== this.pending.own) {
        this.pending = null;
        this.moving = true;
      }
      if (this.moving) this.moving = this.keepInView(surface, own?.element ?? null);
      return this.moving;
    }
    /** Dot 的回复接在下面，官网一直跟到底。自己那条快被推出屏幕时停住，前后都还看得到。 */
    keepInView(surface, own) {
      if (!own) return false;
      const view = viewportOf(surface.host);
      const box = own.getBoundingClientRect();
      const limit = Math.min(TOP, (view.bottom - view.top) * 0.4 - box.height);
      const over = limit - (box.top - view.top);
      if (over < 1) return true;
      surface.host.scrollTo({ top: surface.host.scrollTop - over, behavior: "instant" });
      return false;
    }
  };

  // site/youtube-wheel.ts
  var CHATGPT = "https://chatgpt.com";
  var UP = "cgt:youtube-wheel:up";
  var DOWN = "cgt:youtube-wheel:down";
  var installed = /* @__PURE__ */ Symbol.for("chatgpt-toolbox.youtube-wheel");
  function youtubeOrigin(origin) {
    return origin === "https://www.youtube.com" || origin === "https://www.youtube-nocookie.com";
  }
  function absoluteUrl(raw) {
    try {
      return new URL(raw);
    } catch {
      return null;
    }
  }
  function youtubeEmbed(raw) {
    const url = absoluteUrl(raw);
    return !!url && youtubeOrigin(url.origin) && !url.username && !url.password && url.pathname.startsWith("/embed/");
  }
  function wheelDirection(data) {
    return data === UP ? -1 : data === DOWN ? 1 : 0;
  }
  function consumesWheel(win2, event) {
    for (const node of event.composedPath()) {
      if (!(node instanceof win2.Element)) continue;
      const maximum = node.scrollHeight - node.clientHeight;
      if (maximum <= 0) continue;
      const style2 = win2.getComputedStyle(node);
      const root = node === win2.document.scrollingElement;
      if (!/^(?:auto|scroll|overlay)$/.test(style2.overflowY) && !(root && !/^(?:hidden|clip)$/.test(style2.overflowY)))
        continue;
      if ((event.deltaY < 0 ? node.scrollTop > 0 : node.scrollTop < maximum - 0.5) || /^(?:contain|none)$/.test(style2.overscrollBehaviorY))
        return true;
    }
    return false;
  }
  function startYouTubeWheel(win2) {
    if (win2 === win2.parent || win2.parent !== win2.top || !youtubeEmbed(win2.location.href)) return;
    const parentOrigin = win2.location.ancestorOrigins?.[0] ?? absoluteUrl(win2.document.referrer)?.origin;
    if (parentOrigin !== CHATGPT) return;
    const frame = win2;
    if (frame[installed]) return;
    frame[installed] = true;
    win2.addEventListener(
      "wheel",
      (event) => {
        if (!event.isTrusted || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !Number.isFinite(event.deltaY) || !(Math.abs(event.deltaY) > Math.max(Math.abs(event.deltaX), Math.abs(event.deltaZ))) || win2.document.fullscreenElement || consumesWheel(win2, event))
          return;
        const direction = event.deltaY < 0 ? UP : DOWN;
        win2.setTimeout(() => {
          if (!event.defaultPrevented && !win2.document.fullscreenElement)
            win2.parent.postMessage(direction, CHATGPT);
        }, 0);
      },
      { passive: true }
    );
  }

  // features/reading/player-scroll.ts
  var MESSAGE_GRACE_MS = 100;
  var NATIVE_SCROLL_MS = 1e3;
  function inTimeline(surface, frame) {
    return !frame.ownerDocument.fullscreenElement && surface.page.getAttribute(readingPageAttribute) !== "false" && surface.page.contains(frame) && !!frame.closest(TURN_SELECTOR) && readingGestureTarget(surface, frame, "scroll") === "timeline" && youtubeEmbed(frame.src);
  }
  function inView(frame, view, delta) {
    const r = frame.getBoundingClientRect();
    if (!r.width || !r.height || r.right <= view.left || r.left >= view.right) return false;
    return r.bottom > view.top && r.top < view.bottom || r.bottom + delta > view.top && r.top + delta < view.bottom;
  }
  var PlayerScroll = class {
    surface = null;
    top = 0;
    frames = null;
    lastSource = null;
    wheel = null;
    motion = null;
    bind(surface) {
      if (surface === this.surface) return;
      this.surface = surface;
      this.top = surface?.host.scrollTop ?? 0;
      this.frames = surface?.host.getElementsByTagName("iframe") ?? null;
      this.lastSource = null;
      this.clear();
    }
    clear() {
      this.wheel = null;
      this.motion = null;
    }
    message(event, getSurface, now) {
      const direction = wheelDirection(event.data);
      if (!direction || !youtubeOrigin(event.origin) || !event.source) return false;
      const surface = getSurface();
      if (!surface || surface !== this.surface || !this.frames) return false;
      const cached = this.lastSource?.deref();
      const frame = cached?.contentWindow === event.source ? cached : Array.from(this.frames).find((f) => f.contentWindow === event.source);
      if (!frame || !inTimeline(surface, frame) || new URL(frame.src).origin !== event.origin)
        return false;
      const source = this.lastSource && cached === frame ? this.lastSource : new WeakRef(frame);
      this.lastSource = source;
      const motion = this.motion;
      const view = viewportOf(surface.host);
      if (motion && now - motion.last <= MESSAGE_GRACE_MS && Math.sign(motion.delta) === direction && inView(frame, view, motion.delta))
        return true;
      if (inView(frame, view, 0))
        this.wheel = { frame: source, direction, until: now + NATIVE_SCROLL_MS };
      return false;
    }
    moved(surface, now, alreadyFree) {
      if (surface !== this.surface) return false;
      const top = surface.host.scrollTop;
      const delta = top - this.top;
      const direction = Math.sign(delta);
      this.top = top;
      if (!direction || !this.frames?.length) return false;
      const wheel = this.wheel;
      this.wheel = null;
      const source = wheel?.frame.deref();
      if (wheel && now <= wheel.until && wheel.direction === direction && source && inTimeline(surface, source))
        return true;
      if (alreadyFree) return false;
      const prev = this.motion;
      if (!prev || now - prev.last > MESSAGE_GRACE_MS) {
        const view = viewportOf(surface.host);
        if (!Array.from(this.frames).some((f) => inTimeline(surface, f) && inView(f, view, delta))) {
          this.motion = null;
          return false;
        }
        this.motion = { delta, last: now, until: now + MESSAGE_GRACE_MS };
      } else {
        prev.delta = delta;
        prev.last = now;
      }
      return false;
    }
    correctionDelay(now) {
      return Math.max(0, (this.motion?.until ?? 0) - now);
    }
  };

  // features/reading/gestures.ts
  var SCROLL_KEYS = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);
  var ScrollGestures = class {
    ctx;
    hooks;
    player = new PlayerScroll();
    pointer = null;
    freeUntil = 0;
    coastUntil = 0;
    composerWheel = null;
    constructor(ctx, signal, hooks) {
      this.ctx = ctx;
      this.hooks = hooks;
      const { doc, win: win2 } = ctx;
      const capture = { capture: true, passive: true, signal };
      doc.addEventListener("scroll", this.onScroll, capture);
      doc.addEventListener("wheel", this.onWheel, capture);
      doc.addEventListener("keydown", this.onKey, capture);
      doc.addEventListener("pointerdown", this.onPointerDown, capture);
      win2.addEventListener("pointerup", this.onPointerUp, capture);
      win2.addEventListener("pointercancel", this.onPointerUp, capture);
      doc.addEventListener("click", this.onClick, capture);
      win2.addEventListener(
        "message",
        (event) => {
          if (this.player.message(event, this.hooks.surface, win2.performance.now()))
            this.yieldToUser(180, 960);
        },
        { signal }
      );
      doc.addEventListener("cgt:navigate-reading", () => this.yieldToUser(260, 1800), { signal });
      win2.addEventListener("blur", this.releasePointer, { signal });
    }
    get active() {
      return this.pointer !== null || this.ctx.win.performance.now() < this.freeUntil;
    }
    bind(surface) {
      this.player.bind(surface);
    }
    get correctionDelay() {
      return this.player.correctionDelay(this.ctx.win.performance.now());
    }
    reset() {
      this.pointer = null;
      this.freeUntil = 0;
      this.coastUntil = 0;
      this.composerWheel = null;
      this.player.clear();
    }
    /** 读者的草稿改变了输入框高度。让官网把正文挪好，停稳后再从新位置接着锁。 */
    draftResized() {
      this.yieldToUser(250, 700, false);
    }
    yieldToUser(delay, coast, deliberate = true) {
      this.composerWheel = null;
      this.player.clear();
      const now = this.ctx.win.performance.now();
      this.freeUntil = now + delay;
      this.coastUntil = now + coast;
      this.hooks.yieldFor(delay, deliberate);
    }
    applies(target2, gesture) {
      const surface = this.hooks.surface();
      return !!surface && readingGestureTarget(surface, target2, gesture) === "timeline";
    }
    confirmedComposerScroll(surface, target2) {
      const wheel = this.composerWheel;
      if (!wheel) return false;
      const { doc, win: win2 } = this.ctx;
      if (win2.performance.now() > wheel.until || wheel.event.defaultPrevented || surface.host !== wheel.surface.host || surface.page !== wheel.surface.page || surface.route !== wheel.surface.route || surface.page.getAttribute(readingPageAttribute) === "false" || !surface.host.contains(wheel.form)) {
        this.composerWheel = null;
        return false;
      }
      if (target2 !== surface.host && !(target2 === doc && surface.host === doc.scrollingElement)) {
        if (target2 instanceof win2.Element && wheel.form.contains(target2) && surface.host.scrollTop === wheel.top)
          this.composerWheel = null;
        return false;
      }
      this.composerWheel = null;
      return Math.sign(surface.host.scrollTop - wheel.top) === Math.sign(wheel.event.deltaY);
    }
    onScroll = (event) => {
      const { doc, win: win2 } = this.ctx;
      const surface = this.hooks.surface();
      if (!surface) return;
      const hostScroll = event.target === surface.host || event.target === doc && surface.host === doc.scrollingElement;
      const now = win2.performance.now();
      if (hostScroll && this.player.moved(surface, now, this.active)) {
        this.yieldToUser(180, 960);
        return;
      }
      if (this.pointer !== null) return;
      if (this.confirmedComposerScroll(surface, event.target)) {
        this.yieldToUser(180, 960);
        return;
      }
      if (event.target !== surface.host && event.target !== doc) return;
      if (now < this.freeUntil && now < this.coastUntil) {
        this.freeUntil = Math.max(this.freeUntil, Math.min(this.coastUntil, now + 130));
        this.hooks.yieldFor(this.freeUntil - now, false);
      } else {
        this.hooks.scrolled();
      }
    };
    onWheel = (event) => {
      this.player.clear();
      this.composerWheel = null;
      if (event.ctrlKey || event.deltaY === 0) return;
      const surface = this.hooks.surface();
      if (!surface) return;
      const target2 = readingGestureTarget(surface, event.target, "scroll");
      if (target2 === "timeline") this.yieldToUser(180, 960);
      else if (target2 && !event.defaultPrevented && !event.shiftKey) {
        this.composerWheel = {
          surface,
          form: target2,
          event,
          top: surface.host.scrollTop,
          until: this.ctx.win.performance.now() + 80
        };
      }
    };
    onKey = (event) => {
      this.player.clear();
      if (!event.defaultPrevented && SCROLL_KEYS.has(event.key) && this.applies(event.target, "focus")) {
        this.yieldToUser(210, 1e3);
      }
    };
    onPointerDown = (event) => {
      this.player.clear();
      const gesture = event.pointerType === "touch" || event.pointerType === "pen" ? "scroll" : "focus";
      if (!this.applies(event.target, gesture)) return;
      this.pointer = event.pointerId;
      this.yieldToUser(200, 1300);
    };
    onPointerUp = (event) => {
      if (this.pointer === event.pointerId) this.releasePointer();
    };
    releasePointer = () => {
      if (this.pointer === null) return;
      this.pointer = null;
      this.yieldToUser(170, 1200, false);
    };
    onClick = (event) => {
      if (isReadingJump(this.ctx.doc, event.target)) this.yieldToUser(260, 1800);
    };
  };

  // features/reading/join-stream.ts
  var STEP = 120;
  var QUIET = 900;
  var GROWTHS = 3;
  var CATCHING_UP = 120;
  var LONGEST = 3e3;
  var StreamJoin = class {
    doc;
    seen = null;
    quiet = 0;
    growths = 0;
    spent = 0;
    constructor(doc) {
      this.doc = doc;
    }
    reset() {
      this.seen = null;
      this.restart();
      this.spent = 0;
    }
    restart() {
      this.quiet = 0;
      this.growths = 0;
    }
    /** 返回多少毫秒后再看一次，Infinity 表示等页面下一次变化。null 表示可以锁了。 */
    waiting({ host }, now) {
      const seen = this.seen;
      if (seen && now - seen.at < STEP) return STEP - (now - seen.at);
      const { key: key2, state } = timelineTail(this.doc);
      if (!key2 || state !== "in_progress") {
        this.reset();
        return Infinity;
      }
      const top = host.scrollTop;
      const height = host.scrollHeight;
      if (seen && seen.key !== key2) this.reset();
      const before = this.seen;
      this.seen = { key: key2, top, height, at: now };
      if (!before) return STEP;
      const grown = height - before.height;
      const moved = top - before.top;
      const nearEnd = (at) => at.height - at.top - host.clientHeight < CATCHING_UP;
      const following = Math.abs(moved) < 2 || Math.abs(moved - grown) < 2 || moved > 0 && nearEnd(before) && nearEnd(this.seen);
      if (!following || grown < 0 || grown >= host.clientHeight) {
        this.restart();
        this.spent = 0;
        return STEP;
      }
      const step = Math.min(now - before.at, STEP * 2);
      if (grown > 0) {
        this.growths++;
        this.spent += step;
        if (this.spent >= LONGEST) return null;
      }
      if (grown >= CATCHING_UP) {
        this.restart();
        return STEP;
      }
      this.quiet += step;
      if (this.quiet < QUIET) return STEP;
      return this.growths >= GROWTHS ? null : Infinity;
    }
  };

  // features/reading/hold.ts
  var SENDING = 4e3;
  var PositionHold = class {
    ctx;
    lifetime;
    size;
    tree;
    gestures;
    follower;
    join;
    draft;
    paint;
    route;
    awaitingReader;
    firstMessage = null;
    surface = null;
    content = null;
    anchor = null;
    frame = 0;
    timer = 0;
    lastDiagnostic = "";
    sentAt = -Infinity;
    noSurfaceSince = null;
    constructor(ctx, chosenHere) {
      this.ctx = ctx;
      const { doc, win: win2 } = ctx;
      this.route = readingRoute(doc);
      this.awaitingReader = !chosenHere && siteRestoresPosition(doc);
      this.lifetime = new win2.AbortController();
      const { signal } = this.lifetime;
      this.size = new win2.ResizeObserver(this.schedule);
      this.tree = new win2.MutationObserver(this.onChanges);
      this.tree.observe(doc, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [readingPageAttribute]
      });
      this.gestures = new ScrollGestures(ctx, signal, {
        surface: () => this.route === readingRoute(doc) ? this.surface : null,
        yieldFor: (delay, deliberate) => {
          this.syncRoute();
          if (deliberate) {
            this.awaitingReader = false;
            this.follower.cancel();
          }
          this.anchor = null;
          this.later(delay);
        },
        scrolled: () => {
          if (!this.awaitingReader || this.firstMessage) this.schedule();
        }
      });
      this.follower = new SendFollower(doc);
      this.join = new StreamJoin(doc);
      this.draft = new DraftSize(doc, this.onDraftResized);
      this.paint = new BeforePaint(win2, this.displaced, this.correctNow);
      onComposerSubmit(doc, signal, "reading", this.onSubmitted);
      doc.addEventListener("visibilitychange", this.schedule, { signal });
      doc.addEventListener("load", this.onContentLoad, { capture: true, signal });
      win2.addEventListener("resize", this.schedule, { signal });
      win2.addEventListener(
        "popstate",
        () => {
          if (activeConversation(doc)) this.awaitHistory();
          this.schedule();
        },
        { signal }
      );
      win2.addEventListener("hashchange", this.schedule, { signal });
      const capture = { capture: true, signal };
      win2.addEventListener("click", this.onHistoryEntry, capture);
      win2.addEventListener("keydown", this.onHistoryEntry, capture);
      doc.addEventListener(
        "submit",
        (e) => {
          if (userMessageEditForm(doc, e.target)) this.awaitHistory();
          else if (e.target === composer(doc)) this.onSend();
        },
        capture
      );
      observeTurnRequests(
        win2,
        signal,
        (event) => {
          if (event.phase !== "dispatch" || event.kind !== "send" || event.internalContinuation)
            return;
          const current2 = activeConversation(doc);
          if (current2 && event.conversationId && current2 !== event.conversationId) return;
          if (event.origin === "message-edit") {
            if (!this.gestures.active) this.awaitHistory();
            return;
          }
          this.syncRoute();
          if (!current2 && doc.location.pathname === "/") this.firstMessage = event.messageId;
          this.onSend();
        },
        (message) => ctx.report(tr("阅读锁"), message),
        { streams: false }
      );
      this.schedule();
    }
    /** 正在让位时没有锚，官网怎么滚都不管。 */
    displaced = (top) => !!this.anchor && Math.abs(top - this.anchor.scrollTop) >= 1;
    correctNow = () => {
      this.ctx.win.cancelAnimationFrame(this.frame);
      this.tick();
    };
    onSubmitted = (byQueue) => {
      const now = this.ctx.win.performance.now();
      this.follower.submitted(byQueue, now);
      if (isDots(this.ctx.doc)) return;
      this.sentAt = now;
      this.gestures.reset();
      this.schedule();
    };
    onDraftResized = (shrank) => {
      if (shrank && this.ctx.win.performance.now() - this.sentAt < SENDING) {
        this.anchor = null;
        this.schedule();
      } else this.gestures.draftResized();
    };
    onChanges = (changes) => {
      const surface = this.surface;
      if (!surface || readingRoute(this.ctx.doc) !== this.route || !surface.host.isConnected || !surface.page.isConnected || changes.some((change) => affectsReadingLayout(surface.page, change))) {
        this.schedule();
      }
    };
    onContentLoad = (event) => {
      if (event.target instanceof this.ctx.win.Element && this.surface?.host.contains(event.target))
        this.schedule();
    };
    schedule = () => {
      if (!this.frame && !this.ctx.doc.hidden && !this.lifetime.signal.aborted) {
        this.frame = this.ctx.win.requestAnimationFrame(this.tick);
      }
    };
    diagnostic(ok, detail) {
      if (detail === this.lastDiagnostic) return;
      this.lastDiagnostic = detail;
      this.ctx.diagnose("reading.position", ok, detail);
    }
    later(delay) {
      this.ctx.win.clearTimeout(this.timer);
      this.timer = this.ctx.win.setTimeout(this.schedule, Math.max(1, Math.ceil(delay)));
    }
    onHistoryEntry = (event) => {
      if (opensHistoryEntry(this.ctx.doc, event)) this.awaitHistory();
    };
    awaitHistory() {
      this.firstMessage = null;
      this.releasePosition(true);
    }
    releasePosition(awaitingReader) {
      this.anchor = null;
      this.follower.cancel();
      this.join.reset();
      this.gestures.reset();
      this.noSurfaceSince = null;
      this.awaitingReader = awaitingReader;
    }
    syncRoute() {
      const route = readingRoute(this.ctx.doc);
      if (route === this.route) return;
      this.releasePosition(route === "/" || siteRestoresPosition(this.ctx.doc));
      if (this.route !== "/") this.firstMessage = null;
      this.route = route;
    }
    onSend() {
      this.syncRoute();
      if (!this.awaitingReader) return;
      this.awaitingReader = false;
      this.bind(findReadingSurface(this.ctx.doc, this.surface));
      if (this.surface && !this.gestures.active) this.anchor = captureAnchor(this.surface);
      this.schedule();
    }
    bind(next) {
      const content = next?.host.firstElementChild ?? null;
      if (next === this.surface && content === this.content) return;
      this.size.disconnect();
      this.paint.bind(next?.host ?? null);
      this.surface = next;
      this.gestures.bind(next);
      this.content = content;
      if (next) {
        this.size.observe(next.host);
        if (content) this.size.observe(content);
      }
    }
    tick = () => {
      this.frame = 0;
      if (this.lifetime.signal.aborted || this.ctx.doc.hidden) return;
      this.syncRoute();
      this.bind(findReadingSurface(this.ctx.doc, this.surface));
      if (!this.surface) {
        if (this.anchor) {
          const now = this.ctx.win.performance.now();
          this.noSurfaceSince ??= now;
          if (now - this.noSurfaceSince >= 2e3) this.anchor = null;
          else this.later(2e3 - (now - this.noSurfaceSince));
        }
        this.diagnostic(null, tr("进入有消息的对话后检查阅读滚动区"));
        return;
      }
      this.noSurfaceSince = null;
      this.draft.follow(this.surface.page);
      if (this.follower.yielding(this.surface, this.ctx.win.performance.now())) {
        this.anchor = null;
        this.awaitingReader = false;
        this.diagnostic(true, tr("刚在 Dot 发出新消息，等自己那条到位后再锁定"));
        return;
      }
      if (this.awaitingReader) {
        const user = this.firstMessage && timelineTail(this.ctx.doc).userId;
        this.awaitingReader = !user || user !== this.firstMessage;
        if (user) this.firstMessage = null;
        if (this.awaitingReader) {
          const left = this.join.waiting(this.surface, this.ctx.win.performance.now());
          if (left !== null) {
            if (left !== Infinity) this.later(left);
            this.diagnostic(
              null,
              tr("已交给官网恢复阅读位置，手动滚动、发送，或回复正在生成且位置已稳定时开始锁定")
            );
            return;
          }
          this.awaitingReader = false;
          this.firstMessage = null;
        }
      }
      if (this.gestures.active) return;
      const delay = this.gestures.correctionDelay;
      if (delay > 0) {
        this.later(delay);
        return;
      }
      this.anchor ??= captureAnchor(this.surface);
      if (!this.anchor.turn && !this.anchor.key && this.surface.host.scrollHeight <= this.surface.host.clientHeight + 1) {
        this.anchor = null;
        this.diagnostic(null, tr("阅读区尚未出现可锁定的内容"));
        return;
      }
      const { surface, anchor } = this;
      const state = this.paint.own(() => holdAnchor(surface, anchor, this.ctx.win.performance.now()));
      if (state === "waiting") {
        this.later(310);
      } else if (state === "recapture") {
        this.anchor = captureAnchor(this.surface);
        this.diagnostic(false, tr("原文字未重新挂载，已在当前可见内容重新定位"));
      } else {
        this.diagnostic(true, tr("当前滚动区可跟踪，手动滚动后会重新记录阅读位置"));
      }
    };
    stop = () => {
      this.lifetime.abort();
      this.tree.disconnect();
      this.size.disconnect();
      this.draft.stop();
      this.paint.bind(null);
      this.ctx.win.cancelAnimationFrame(this.frame);
      this.ctx.win.clearTimeout(this.timer);
      this.anchor = null;
      this.surface = null;
      this.content = null;
    };
  };
  function startHolding(ctx, chosenHere) {
    return new PositionHold(ctx, chosenHere).stop;
  }

  // features/reading/lock-button.css
  var lock_button_default = ":host {\n  display: block;\n  flex: none;\n  pointer-events: auto;\n}\n:host([data-tight]) {\n  /* 官网把所有元素的外边距重置为 0，外层样式又优先于 :host，只有 !important 能盖过它。 */\n  margin-inline-end: -8px !important;\n}\nbutton {\n  display: grid;\n  place-items: center;\n  width: 36px;\n  height: 36px;\n  padding: 0;\n  border: 0;\n  border-radius: 9px;\n  background: transparent;\n  color: var(--text-secondary, GrayText);\n  cursor: pointer;\n}\nbutton:hover {\n  background: color-mix(in srgb, currentColor 10%, transparent);\n}\nbutton:focus-visible {\n  outline: 2px solid Highlight;\n  outline-offset: -2px;\n}\nbutton[aria-pressed='true'] {\n  color: var(--cgt-accent);\n}\nsvg {\n  width: 18px;\n  height: 18px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 1.8;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\nbutton[aria-pressed='true'] .unlocked,\nbutton[aria-pressed='false'] .locked {\n  display: none;\n}\n";

  // features/reading/lock-button.ts
  var BODY = " M12 14.25v2.5 M7.5 10h9a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17.5v-5A2.5 2.5 0 0 1 7.5 10Z";
  var SHACKLES = [
    ["unlocked", "M7 10V7.6a5 5 0 0 1 9.4-2.35"],
    ["locked", "M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10"]
  ];
  function mountLockButton(ctx, toggle) {
    const { doc } = ctx;
    const host = doc.createElement("div");
    host.dataset.toolboxUi = "reading-lock";
    const root = host.attachShadow({ mode: "open" });
    const style2 = doc.createElement("style");
    style2.textContent = lock_button_default;
    const button2 = doc.createElement("button");
    button2.type = "button";
    for (const [name, shackle] of SHACKLES) {
      const svg = icon(doc, shackle + BODY);
      svg.setAttribute("class", name);
      button2.append(svg);
    }
    button2.addEventListener("click", toggle, { signal: ctx.signal });
    root.append(style2, button2);
    keepInConversationHeader(doc, host, ctx.signal);
    return (locked) => {
      button2.setAttribute("aria-pressed", String(locked));
      button2.title = locked ? tr("阅读锁已开启：回复生成时停在你正在读的位置") : tr("阅读锁已关闭：点击后停在当前位置");
      button2.setAttribute("aria-label", button2.title);
    };
  }

  // features/reading/lock.ts
  var CHOICES = {
    chat: "reading.position-locked",
    dots: "reading.position-locked.dots"
  };
  var placeOf = (doc) => isDots(doc) ? "dots" : "chat";
  function choice(ctx, place) {
    const saved2 = ctx.settings.get(CHOICES[place], null);
    return typeof saved2 === "boolean" ? saved2 : true;
  }
  var readingLock = {
    id: "reading-lock",
    name: tr("阅读锁"),
    description: tr(
      "生成时停在正在读的文字。可以手动滚动、跳转或点击「到底部」，再锁住新的位置。Dot 和普通对话分别记住开关。"
    ),
    start(ctx) {
      const { doc, win: win2, signal } = ctx;
      let place = placeOf(doc);
      let locked;
      let stop = null;
      const show = mountLockButton(ctx, () => {
        const next = !locked;
        apply2(next, true);
        ctx.settings.set(CHOICES[place], next);
      });
      function apply2(value, chosenHere = false) {
        if (value === locked) return;
        locked = value;
        stop?.();
        stop = value ? startHolding(ctx, chosenHere) : null;
        show(value);
        if (!value) ctx.diagnose("reading.position", null, tr("阅读锁已关闭，使用网站的滚动行为"));
      }
      for (const key2 of ["chat", "dots"])
        ctx.onCleanup(
          ctx.settings.watch(CHOICES[key2], (value) => {
            if (key2 === place && typeof value === "boolean") apply2(value);
          })
        );
      onRouteChange(win2, signal, () => {
        const next = placeOf(doc);
        if (next === place) return;
        place = next;
        apply2(choice(ctx, next));
      });
      ctx.onCleanup(() => stop?.());
      apply2(choice(ctx, place));
    }
  };
  var lock_default = readingLock;

  // site/reading.ts
  var STATUS = '[role="status"],[aria-live],[aria-label],button,[role="progressbar"],progress';
  var HIDDEN = '[hidden],[aria-hidden="true"],[inert]';
  var REPLY_ATTRIBUTES = [
    TURN_STATE_ATTRIBUTE,
    ACTIVE_PAGE_ATTRIBUTE,
    "aria-valuenow",
    "aria-label",
    "src"
  ];
  var THINKING = /^(?:thinking|reasoning|正在思考|思考中|推理中)(?:\s+(?:for\s+)?\d+[\d.:\s]*(?:s|sec|seconds|秒))?\s*[.…·]*$/iu;
  var PERCENT = /^(\d{1,3})\s*%$/u;
  var MAKING_IMAGE = /(?:creating|generating|rendering) (?:an? |the )?image|image generation progress|正在(?:生成|创建|绘制)(?:图片|图像)|(?:图片|图像)生成(?:中|进度)/iu;
  function shown(node) {
    return !node.closest(HIDDEN) && node.checkVisibility();
  }
  function statusLabel(node) {
    const name = node.getAttribute("aria-label");
    if (name) return name.trim();
    if (node.children.length > 4 || node.querySelector(ASSISTANT_BODY_SELECTOR)) return "";
    return (node.textContent ?? "").slice(0, 100).trim();
  }
  function percentOf(node) {
    const raw = node.getAttribute("aria-valuenow") ?? node.getAttribute("value");
    if (raw === null || raw.trim() === "") return null;
    const value = Number(raw);
    const max = Number(
      node.getAttribute("aria-valuemax") ?? node.getAttribute("max") ?? (node.tagName === "PROGRESS" ? 1 : 100)
    );
    const min = Number(node.getAttribute("aria-valuemin") ?? 0);
    if (!Number.isFinite(value) || !Number.isFinite(max) || !Number.isFinite(min) || max <= min)
      return null;
    return Math.max(0, Math.min(100, (value - min) * 100 / (max - min)));
  }
  function hasOutput(turn) {
    for (const body of turn.querySelectorAll(ASSISTANT_BODY_SELECTOR)) {
      if (!shown(body)) continue;
      const walker2 = turn.ownerDocument.createTreeWalker(
        body,
        4
        /* NodeFilter.SHOW_TEXT */
      );
      for (let item = walker2.nextNode(); item; item = walker2.nextNode()) {
        if (/\S/u.test(item.nodeValue ?? "") && item.parentElement && !item.parentElement.closest(HIDDEN))
          return true;
      }
    }
    return false;
  }
  function labelledActivity(turn, result) {
    const skip = `${ASSISTANT_BODY_SELECTOR},${USER_BUBBLE_SELECTOR},[data-conversation-role="user"],${HIDDEN},pre,code,script,style`;
    const walker2 = turn.ownerDocument.createTreeWalker(turn, 5, {
      acceptNode(node) {
        if (node.nodeType === 1) return node.matches(skip) ? 2 : 3;
        const value = node.nodeValue;
        if (!value || value.length > 100) return 3;
        const text = value.trim();
        return THINKING.test(text) || MAKING_IMAGE.test(text) || text.endsWith("%") ? 1 : 3;
      }
    });
    for (let node = walker2.nextNode(); node; node = walker2.nextNode()) {
      if (!node.parentElement || !shown(node.parentElement)) continue;
      const text = (node.nodeValue ?? "").trim();
      if (THINKING.test(text)) result.thinking = true;
      if (MAKING_IMAGE.test(text)) result.imagePending = true;
      const percent = PERCENT.exec((node.parentElement.textContent ?? "").trim());
      if (!percent) continue;
      result.imagePending = true;
      result.imagePercent = Math.min(100, Number(percent[1]));
    }
  }
  function phases(turn, outputAlreadySeen, knownImageReady) {
    const result = {
      thinking: false,
      output: false,
      imagePending: false,
      imageReady: false,
      imagePercent: null
    };
    if (!turn) return result;
    result.output = outputAlreadySeen || hasOutput(turn);
    result.imageReady = knownImageReady || loadedGeneratedImage(turn) !== null;
    for (const node of turn.querySelectorAll(STATUS)) {
      if (!shown(node) || node.closest(`${USER_BUBBLE_SELECTOR},${ASSISTANT_BODY_SELECTOR}`))
        continue;
      const text = statusLabel(node);
      if (THINKING.test(text)) result.thinking = true;
      if (MAKING_IMAGE.test(text)) {
        result.imagePending = true;
        const meter = node.matches('progress,[role="progressbar"]') ? node : node.querySelector('progress,[role="progressbar"]');
        if (meter) result.imagePercent = percentOf(meter);
      }
    }
    labelledActivity(turn, result);
    return result;
  }
  function readReadingFrame(doc, previouslyOutput = null) {
    const tail = timelineTail(doc);
    const state = readSendState(doc, { tail });
    const turn = tail.element ?? null;
    const phase = phases(turn, !!turn && turn === previouslyOutput, state.imageReady);
    phase.output ||= tail.output;
    phase.thinking ||= tail.thinking;
    if (state.complete && !state.busy) {
      phase.thinking = false;
      phase.imagePending = false;
    }
    return { ...state, ...phase, conversation: activeConversation(doc), turn };
  }
  function changedWithinTurn(records2, turn) {
    if (!turn) return false;
    return records2.some((record) => {
      const node = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      if (!node || !turn.contains(node)) return false;
      if (record.type === "attributes") return record.attributeName === TURN_STATE_ATTRIBUTE;
      return !!node.closest(ASSISTANT_BODY_SELECTOR) || !!node.closest('[role="status"],[aria-live]');
    });
  }

  // site/dot-replies.ts
  var OWN = DOT_MESSAGE_SELECTOR + ".self";
  var DOT = DOT_MESSAGE_SELECTOR + "[data-dot-message]";
  var EMOJI = '.message-reaction[data-emoji]:not([aria-pressed="true"])';
  function dotEmojis(own) {
    return [...own.querySelectorAll(EMOJI)].map((button2) => button2.dataset.emoji);
  }
  function dotRepliesTo(own) {
    const found = [];
    for (let item = own.nextElementSibling; item && !item.matches(OWN); item = item.nextElementSibling)
      if (item.matches(DOT)) found.push(item);
    return found;
  }
  function dotBubble(message) {
    return message.querySelector(".message-surface");
  }

  // features/reading/dot-time.css
  var dot_time_default = "/* 写在气泡外侧的右下角，贴着底边：不盖住正文，也不改变气泡大小。悬停时官网的按钮在它上方。 */\n[data-cgt-dot-time]::after {\n  content: attr(data-cgt-dot-time);\n  position: absolute;\n  bottom: 0;\n  left: calc(100% + 8px);\n  color: var(--cgt-accent);\n  font:\n    550 11px/12px system-ui,\n    sans-serif;\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n  pointer-events: none;\n}\n/* 自己的气泡靠右，表情的用时写在左下角。 */\n.self [data-cgt-dot-time]::after {\n  left: auto;\n  right: calc(100% + 8px);\n}\n";

  // features/reading/timer.css
  var timer_default = "/* 和队列细条共用输入框下方的留白：队列靠左，计时靠右，都不占布局高度。\n * 留白由 site/reading-style.ts 收窄。 */\n:host {\n  position: relative;\n  display: block;\n  flex: none;\n  height: 0;\n  container-type: inline-size;\n  color-scheme: inherit;\n  color: var(--text-secondary, GrayText);\n  font:\n    11px/14px system-ui,\n    sans-serif;\n  font-variant-numeric: tabular-nums;\n}\n[hidden] {\n  display: none !important;\n}\noutput {\n  position: absolute;\n  inset: 0 14px auto auto;\n  display: flex;\n  gap: 9px;\n  white-space: nowrap;\n  cursor: default;\n}\n.name {\n  margin-inline-end: 3px;\n  opacity: 0.75;\n}\n.total b {\n  color: var(--cgt-accent);\n}\nb {\n  font-weight: 550;\n}\n.waiting {\n  color: light-dark(#975309, #f7bc76);\n}\n/* 窗口很窄时只留总计，完整读数在悬停提示里。 */\n@container (max-width: 440px) {\n  .phase {\n    display: none;\n  }\n}\n";

  // features/reading/timer-state.ts
  function startTiming(sentAt, submittedAt) {
    return {
      sentAt,
      submittedAt: submittedAt !== null && submittedAt <= sentAt ? submittedAt : null,
      thinkingAt: null,
      outputAt: null,
      image: null,
      lastActivityAt: sentAt,
      waiting: null,
      ended: null
    };
  }
  function noteActivity(timing, at) {
    if (timing.ended) return;
    timing.lastActivityAt = Math.max(timing.lastActivityAt, at);
    timing.waiting = null;
  }
  function observeVisiblePhase(timing, phase, at) {
    if (timing.ended) return;
    if (phase.thinking) timing.thinkingAt ??= at;
    if (phase.output || phase.imageReady) timing.outputAt ??= at;
    timing.image = phase.imagePending ? { percent: phase.imagePercent } : null;
  }
  function pauseTiming(timing, at, reason) {
    if (timing.ended) return;
    timing.waiting ??= { since: at, reason };
    timing.waiting.reason = reason;
  }
  function endTiming(timing, at, reason) {
    if (timing.ended) return;
    timing.waiting = null;
    timing.image = null;
    timing.ended = { at: Math.max(timing.sentAt, at), reason };
  }
  function elapsed(timing, at) {
    return Math.max(
      0,
      (timing.ended?.at ?? timing.waiting?.since ?? at) - (timing.submittedAt ?? timing.sentAt)
    );
  }
  function imageProgress({ image }) {
    if (!image) return null;
    return image.percent === null ? tr("生图中") : tr("生图 {0}%", image.percent);
  }

  // features/reading/timer-view.ts
  function duration(ms) {
    if (ms === null) return "—";
    const value = Math.max(0, ms);
    if (value < 1e3) return Math.round(value) + "ms";
    if (value < 6e4) return (value / 1e3).toFixed(1) + "s";
    return Math.floor(value / 6e4) + "m " + Math.floor(value % 6e4 / 1e3) + "s";
  }
  var PHASES = [tr("准备"), tr("思考"), tr("输出")];
  function makeTimerView(doc) {
    const host = doc.createElement("div");
    host.dataset.cgtReadingTools = "";
    host.dataset.toolboxUi = "timer";
    const root = host.attachShadow({ mode: "open" });
    const style2 = doc.createElement("style");
    style2.textContent = timer_default;
    const line2 = doc.createElement("output");
    line2.setAttribute("aria-label", tr("本轮响应计时"));
    line2.setAttribute("aria-live", "off");
    root.append(style2, line2);
    function cell(className, name = "") {
      const span = doc.createElement("span");
      span.className = className;
      const label4 = doc.createElement("span");
      label4.className = "name";
      label4.textContent = name;
      const value = doc.createElement("b");
      span.append(label4, value);
      line2.append(span);
      return (text) => {
        span.hidden = text === null;
        if (text !== null && value.textContent !== text) value.textContent = text;
      };
    }
    const waiting = cell("waiting");
    const image = cell("image");
    const phases2 = PHASES.map((name) => cell("phase", name));
    const total = cell("total", tr("总计"));
    function attach() {
      const column = composer(doc)?.parentElement;
      if (!column) host.remove();
      else if (host.parentElement !== column) column.append(host);
    }
    function update(reply, now) {
      if (!reply) {
        host.remove();
        return;
      }
      attach();
      const t = reply.timing;
      const origin = t.submittedAt ?? t.sentAt;
      const since = (at) => duration(at === null ? null : at - origin);
      const stage = t.ended ? { complete: tr("已完成"), stopped: tr("已停止"), rejected: tr("发送未成功") }[t.ended.reason] : t.waiting?.reason ?? reply.stage;
      const values = [since(t.submittedAt && t.sentAt), since(t.thinkingAt), since(t.outputAt)];
      waiting(!t.ended && t.waiting ? t.waiting.reason : null);
      image(imageProgress(t));
      values.forEach((value, i) => phases2[i](value));
      total(duration(elapsed(t, now)));
      const title = tr(
        "{0}\n从按下发送算起：发出请求 {1}，开始思考 {2}，开始输出 {3}",
        stage,
        values[0],
        values[1],
        values[2]
      );
      if (line2.title !== title) line2.title = title;
    }
    return { host, update };
  }

  // features/reading/dot-timer.ts
  var LABEL = "data-cgt-dot-time";
  var EXPIRES2 = 3e4;
  var LATEST = 36e5;
  var DotTimer = class {
    doc;
    pending = null;
    round = null;
    constructor(ctx) {
      this.doc = ctx.doc;
      addStyle(ctx, dot_time_default);
      ctx.onCleanup(() => {
        for (const bubble of ctx.doc.querySelectorAll(`[${LABEL}]`)) bubble.removeAttribute(LABEL);
      });
    }
    submitted(at) {
      this.pending = { at, last: latestOwnMessage(this.doc) };
    }
    /** 页面有变化时调用。没有要等的回复时立刻返回。 */
    scan(now = Date.now()) {
      if (this.pending) this.begin(this.pending, now);
      const { round } = this;
      if (!round) return;
      if (!round.own.isConnected || now - round.at > LATEST) {
        this.round = null;
        return;
      }
      const time = (key2) => {
        const known = round.times.get(key2) ?? duration(now - round.at);
        round.times.set(key2, known);
        return known;
      };
      const emojis = dotEmojis(round.own).map((emoji) => emoji + " " + time(emoji));
      if (emojis.length) label2(round.own, emojis.join("  "));
      for (const reply of dotRepliesTo(round.own)) label2(reply, time(reply.dataset.messageId));
    }
    begin({ at, last }, now) {
      const own = latestOwnMessage(this.doc);
      const sent = own && own.element !== last?.element && own.key !== last?.key;
      if (sent) this.round = { at, own: own.element, times: /* @__PURE__ */ new Map() };
      if (sent || now - at > EXPIRES2) this.pending = null;
    }
  };
  function label2(message, text) {
    const bubble = dotBubble(message);
    if (bubble && bubble.getAttribute(LABEL) !== text) bubble.setAttribute(LABEL, text);
  }

  // site/sending/completion.ts
  function isTurnCompleteEvidence(expectedTurn, view, stream) {
    return !!expectedTurn && expectedTurn === view.turnKey && view.complete && !view.busy && !view.failed && stream.ended && !stream.failed && !stream.stopped && (stream.terminal || stream.cleanStream === true && (view.imageReady === true || stream.finalAssistant === true));
  }

  // features/reading/reply-ledger.ts
  var LIMIT2 = 32;
  var SUBMIT_WINDOW = 6e4;
  var ReplyLedger = class {
    replies = [];
    requests = /* @__PURE__ */ new Map();
    submittedAt = null;
    get hasReplies() {
      return this.replies.length > 0;
    }
    current(view) {
      return this.replies.findLast((r) => {
        if (r.conversation && view.conversation) return r.conversation === view.conversation;
        if (r.turnKey && r.turnKey === view.turnKey) return true;
        if (r.messageId && r.messageId === view.userId) return true;
        return !view.conversation && !r.originConversation && !r.turnKey && !r.timing.ended;
      }) ?? null;
    }
    /** 用户或队列触发了输入框的发送。之后的请求从这一刻算起，准备时间也能如实显示。 */
    submitted(at) {
      this.submittedAt = at;
    }
    observeRequest(event, view) {
      if (event.kind === "prepare") return;
      if (event.kind === "send" && event.phase === "dispatch") {
        this.start(event, view);
        return;
      }
      let reply = this.requests.get(event.requestId);
      if (!reply && event.phase === "dispatch" && event.kind !== "send") {
        reply = this.related(event, view);
        if (reply) {
          this.requests.set(event.requestId, reply);
          if (event.kind === "resume") this.useStream(reply, event.requestId);
        }
      }
      if (!reply || reply.timing.ended) return;
      if (reply.conversation && event.conversationId && reply.conversation !== event.conversationId)
        return;
      reply.conversation ??= event.conversationId;
      this.advanceTransport(reply, event);
    }
    start(event, view) {
      if (this.requests.has(event.requestId)) return;
      const duplicate = this.replies.findLast(
        (r) => !!event.messageId && event.messageId === r.messageId && !r.timing.ended && (!event.conversationId || r.conversation === event.conversationId)
      );
      if (duplicate) {
        this.requests.set(event.requestId, duplicate);
        if (duplicate.stream.failed || duplicate.stream.ended)
          this.useStream(duplicate, event.requestId);
        return;
      }
      const submittedAt = this.submittedAt !== null && event.dispatchedAt - this.submittedAt < SUBMIT_WINDOW ? this.submittedAt : null;
      this.submittedAt = null;
      const reply = {
        requestId: event.requestId,
        messageId: event.messageId,
        conversation: event.conversationId ?? view.conversation,
        previousTurn: view.turnKey,
        originConversation: view.conversation,
        turnKey: null,
        timing: startTiming(event.dispatchedAt, submittedAt),
        stage: tr("等待"),
        fingerprint: "",
        streamSource: event.requestId,
        stream: { ended: false, failed: false, stopped: false, terminal: false }
      };
      this.replies.push(reply);
      this.requests.set(event.requestId, reply);
      if (this.replies.length > LIMIT2) {
        const oldest = this.replies.shift();
        for (const [key2, run] of this.requests) if (run === oldest) this.requests.delete(key2);
      }
    }
    related(event, view) {
      const id = event.conversationId ?? view.conversation;
      return this.replies.findLast(
        (r) => !r.timing.ended && (id && r.conversation ? r.conversation === id : !!event.messageId && r.messageId === event.messageId || !!view.turnKey && r.turnKey === view.turnKey)
      );
    }
    useStream(reply, id) {
      reply.streamSource = id;
      reply.stream = { stopped: reply.stream.stopped, failed: false, ended: false, terminal: false };
    }
    advanceTransport(reply, event) {
      const rejected = event.phase === "response" && (event.httpStatus ?? 0) >= 400;
      if (event.kind === "stop") {
        if (event.phase === "response" && event.httpStatus !== null && !rejected)
          reply.stream.stopped = true;
        return;
      }
      if (event.kind !== "send" && event.kind !== "resume") return;
      if (event.requestId !== reply.streamSource) return;
      if (rejected && event.kind === "send") {
        endTiming(reply.timing, event.at, "rejected");
        return;
      }
      if (event.phase === "network-error" || event.phase === "stream-error" || rejected) {
        reply.stream.failed = true;
        reply.stream.ended = false;
        reply.stream.terminal = false;
        pauseTiming(reply.timing, event.at, tr("连接中断，等待本轮继续"));
      }
      if (event.phase === "stream-end") {
        reply.stream = {
          stopped: reply.stream.stopped,
          failed: false,
          ended: true,
          terminal: event.terminal,
          cleanStream: event.cleanStream === true,
          finalAssistant: event.finalAssistant === true
        };
      }
    }
    observePage(view, at, bodyChanged) {
      const reply = this.current(view);
      if (!reply || reply.timing.ended || !view.turnKey) return reply;
      if (reply.turnKey === null) {
        const sameMessage = !!reply.messageId && reply.messageId === view.userId;
        if (reply.messageId && view.userId && !sameMessage) return reply;
        if (!sameMessage && view.turnKey === reply.previousTurn) return reply;
        reply.turnKey = view.turnKey;
        reply.conversation ??= view.conversation;
      }
      if (view.turnKey !== reply.turnKey) return reply;
      const fingerprint = [
        view.busy,
        view.complete,
        view.failed,
        view.thinking,
        view.output,
        view.imagePending,
        view.imageReady,
        view.imagePercent
      ].join("/");
      if (fingerprint !== reply.fingerprint || bodyChanged) {
        noteActivity(reply.timing, at);
        reply.fingerprint = fingerprint;
      }
      observeVisiblePhase(reply.timing, view, at);
      if (view.imagePending && !view.imageReady) reply.stage = tr("生成图片");
      else if (view.thinking)
        reply.stage = reply.timing.outputAt === null ? tr("思考中") : tr("继续思考");
      else if (view.output || view.imageReady) reply.stage = tr("输出中");
      if (reply.stream.stopped && !view.busy && (view.complete || view.failed)) {
        endTiming(reply.timing, at, "stopped");
      } else if (view.failed && !view.busy) {
        pauseTiming(reply.timing, at, tr("官网报告本轮中断"));
      } else if (isTurnCompleteEvidence(reply.turnKey, view, reply.stream)) {
        endTiming(reply.timing, at, "complete");
      }
      return reply;
    }
  };

  // features/reading/timer.ts
  var ResponseTimer = class {
    ctx;
    ledger = new ReplyLedger();
    view;
    dots;
    current = null;
    last = null;
    path = "";
    ticker = 0;
    pending = 0;
    immediate = false;
    changed = false;
    constructor(ctx) {
      this.ctx = ctx;
      this.view = makeTimerView(ctx.doc);
      this.dots = new DotTimer(ctx);
    }
    start() {
      const ctx = this.ctx;
      ctx.onCleanup(() => this.view.host.remove());
      onComposerSubmit(
        ctx.doc,
        ctx.signal,
        "clock",
        () => (isDots(ctx.doc) ? this.dots : this.ledger).submitted(Date.now())
      );
      const observer = new ctx.win.MutationObserver((records2) => this.onMutation(records2));
      observer.observe(ctx.doc.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: REPLY_ATTRIBUTES
      });
      ctx.doc.addEventListener(
        "load",
        (e) => {
          if (e.target?.tagName === "IMG") this.schedule();
        },
        { capture: true, signal: ctx.signal }
      );
      ctx.doc.addEventListener(
        "visibilitychange",
        () => {
          this.scan();
          this.display();
        },
        { signal: ctx.signal }
      );
      ctx.win.addEventListener("popstate", () => this.schedule(), { signal: ctx.signal });
      ctx.win.addEventListener(
        "offline",
        () => {
          if (this.current)
            pauseTiming(this.current.timing, Date.now(), tr("网络离线，等待本轮继续"));
          this.display();
        },
        { signal: ctx.signal }
      );
      const stopObserving = observeTurnRequests(
        ctx.win,
        ctx.signal,
        (event) => {
          const frame = this.frame();
          this.ledger.observeRequest(event, frame);
          this.record(frame, event.at, false);
        },
        (message) => ctx.report("reading.response", message)
      );
      ctx.onCleanup(() => {
        stopObserving();
        observer.disconnect();
        ctx.win.clearInterval(this.ticker);
        ctx.win.clearTimeout(this.pending);
      });
      ctx.diagnose("reading.response", null, tr("尚未观察到启用本功能后发起的回复。"));
    }
    frame() {
      const r = this.current;
      const already = r && r.timing.outputAt !== null && r.turnKey === this.last?.turnKey ? this.last.turn : null;
      return readReadingFrame(this.ctx.doc, already);
    }
    onMutation(records2) {
      if (isDots(this.ctx.doc)) this.dots.scan();
      if (!this.ledger.hasReplies) return;
      if (this.current?.timing.ended && this.view.host.isConnected && this.path === this.ctx.doc.location.pathname && !records2.some((r) => r.attributeName === ACTIVE_PAGE_ATTRIBUTE))
        return;
      this.changed ||= changedWithinTurn(records2, this.last?.turn ?? null);
      this.schedule(
        records2.some((r) => r.type === "attributes" && r.attributeName === TURN_STATE_ATTRIBUTE)
      );
    }
    schedule(urgent = false) {
      if (!this.ledger.hasReplies || this.pending || this.immediate) return;
      if (!urgent && this.current?.timing.outputAt != null) {
        this.pending = this.ctx.win.setTimeout(() => this.scan(), 90);
      } else {
        this.immediate = true;
        this.ctx.win.queueMicrotask(() => this.scan());
      }
    }
    scan() {
      this.ctx.win.clearTimeout(this.pending);
      this.pending = 0;
      this.immediate = false;
      if (this.ctx.signal.aborted || !this.ledger.hasReplies) return;
      this.record(this.frame(), Date.now(), this.changed);
      this.changed = false;
    }
    record(frame, at, mutated) {
      this.current = this.ledger.observePage(frame, at, mutated && frame.turn === this.last?.turn);
      this.last = frame;
      this.path = this.ctx.doc.location.pathname;
      if (this.current?.timing.ended?.reason === "complete")
        this.ctx.diagnose("reading.response", true, tr("本轮的完成标记与页面最终状态一致。"));
      this.display();
    }
    display() {
      const { ctx, current: current2 } = this;
      const now = Date.now();
      if (!ctx.doc.hidden && current2 && !current2.timing.ended && !current2.timing.waiting && now - current2.timing.lastActivityAt >= 9e4 && (current2.stream.ended || !this.last?.busy)) {
        pauseTiming(current2.timing, now, tr("等待本轮的新进展"));
        ctx.diagnose(
          "reading.response",
          null,
          tr("暂时无法核实整轮结束。页面有新进展后会恢复原来的计时。")
        );
      }
      const animate = !!current2 && !ctx.doc.hidden && !current2.timing.waiting && !current2.timing.ended;
      if (animate && !this.ticker) this.ticker = ctx.win.setInterval(() => this.display(), 250);
      else if (!animate && this.ticker) {
        ctx.win.clearInterval(this.ticker);
        this.ticker = 0;
      }
      if (!ctx.doc.hidden) this.view.update(current2, now);
    }
  };
  var timer = {
    id: "response-timer",
    name: tr("响应计时与生图进度"),
    description: tr(
      "记录本轮首次思考、首次输出和整轮耗时。生成图片时显示官网给出的进度。Dot 的每条回复旁边写上从点发送起用了多久。"
    ),
    start(ctx) {
      addStyle(ctx, compactComposerInset);
      new ResponseTimer(ctx).start();
    }
  };
  var timer_default2 = timer;

  // features/reading/index.ts
  var reading = [
    lock_default,
    timer_default2,
    sentMessageColor,
    boldColors,
    selectionContrast,
    proseFont,
    formula_font_default,
    composerDisclaimer
  ];
  var reading_default = reading;

  // site/sending/draft.ts
  function line(node) {
    if (node.nodeType === 3) return node.textContent ?? "";
    if (node.nodeType !== 1) return "";
    const el = node;
    if (el.tagName === "BR") return el.classList.contains("ProseMirror-trailingBreak") ? "" : "\n";
    if (el.tagName !== "P" && el.tagName !== "DIV" && !el.matches("span[data-prompt-literal-paste]"))
      return null;
    if (el.childNodes.length === 1 && el.firstElementChild?.tagName === "BR") return "";
    const parts = Array.from(el.childNodes, line);
    return parts.some((part) => part === null) ? null : parts.join("");
  }
  function plainDraft(doc) {
    const field = editor(doc);
    if (!field || hasAttachments(doc)) return null;
    const lines2 = [];
    let previousBlock = false;
    for (const child of field.childNodes) {
      const value = line(child);
      if (value === null) return null;
      const block = child.nodeType === 1 && /^(?:P|DIV)$/u.test(child.tagName);
      if (lines2.length && (block || previousBlock)) lines2.push("\n");
      lines2.push(value);
      previousBlock = block;
    }
    return lines2.join("");
  }
  function replaceDraft(doc, expected, replacement) {
    const field = editor(doc);
    const win2 = doc.defaultView;
    if (!field || !win2 || plainDraft(doc) !== expected) return false;
    field.focus({ preventScroll: true });
    if (editor(doc) !== field || plainDraft(doc) !== expected) return false;
    const selection = doc.getSelection();
    if (!selection) return false;
    const range = doc.createRange();
    range.selectNodeContents(field);
    selection.removeAllRanges();
    selection.addRange(range);
    if (replacement.length > 0) {
      const clipboard = new win2.DataTransfer();
      clipboard.setData("text/plain", replacement);
      const unhandled = field.dispatchEvent(
        new win2.ClipboardEvent("paste", {
          bubbles: true,
          cancelable: true,
          clipboardData: clipboard
        })
      );
      if (unhandled && plainDraft(doc) === expected)
        doc.execCommand("insertText", false, replacement);
    } else {
      doc.execCommand("delete", false);
    }
    return editor(doc) === field && plainDraft(doc) === replacement;
  }

  // features/sending/keys.ts
  var ADD = "sending.queueShortcut";
  var IMMEDIATE = "sending.steerShortcut";
  function usesSendShortcut(ctx, event) {
    return (event.metaKey || event.ctrlKey) && matchesShortcut(event, ctx.settings.get(ADD, "Meta+Enter"));
  }

  // features/sending/confirmation.css
  var confirmation_default = "dialog[data-cgt-pro-confirm] {\n  color-scheme: inherit;\n  box-sizing: border-box;\n  width: min(560px, calc(100vw - 32px));\n  max-height: calc(100dvh - 36px);\n  overflow: auto;\n  margin: auto;\n  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);\n  border-radius: 20px;\n  background: var(--bg-primary, Canvas);\n  color: var(--text-primary, CanvasText);\n  padding: 26px;\n  box-shadow: 0 18px 64px #0003;\n  font:\n    15px/1.5 system-ui,\n    sans-serif;\n}\ndialog[data-cgt-pro-confirm]::backdrop {\n  background: #0006;\n}\ndialog[data-cgt-pro-confirm] h2 {\n  margin: 0 0 12px;\n  font-size: 20px;\n  line-height: 1.4;\n  font-weight: 700;\n}\ndialog[data-cgt-pro-confirm] p {\n  margin: 0 0 11px;\n}\ndialog[data-cgt-pro-confirm] .note {\n  color: var(--text-secondary, GrayText);\n  font-size: 13px;\n}\ndialog[data-cgt-pro-confirm] footer {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  justify-content: flex-end;\n  flex-wrap: wrap;\n  margin-top: 18px;\n}\ndialog[data-cgt-pro-confirm] button {\n  cursor: pointer;\n  background: var(--bg-primary, Canvas);\n  color: inherit;\n  font: inherit;\n  min-height: 44px;\n  padding: 9px 18px;\n  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);\n  border-radius: 10px;\n}\ndialog[data-cgt-pro-confirm] button[data-confirm] {\n  background: var(--cgt-accent);\n  color: var(--cgt-on-action);\n  border-color: var(--cgt-accent);\n}\ndialog[data-cgt-pro-confirm] button[data-final] {\n  background: #b91c1c;\n  color: white;\n  border-color: #b91c1c;\n}\n";

  // features/sending/confirmation.ts
  function needsProApproval(model, effort) {
    return isProLevel(model, effort) && (effort === "ultra" || !/5[.\s_-]?6/iu.test(model ?? ""));
  }
  function requiresApproval(action2, selected, running) {
    if (action2 === "stop") {
      if (running) return isProLevel(running.model, running.effort);
      return !selected || selected.pro;
    }
    if (action2 === "steer" && running) return needsProApproval(running.model, running.effort);
    return !selected || needsProApproval(selected.model, selected.effort);
  }
  function modelSignature(selected) {
    return selected && selected.model + "/" + (selected.effort ?? "");
  }
  function approvalTarget(action2, selected, running) {
    if ((action2 === "stop" || action2 === "steer") && running) {
      const same = modelSignature(selected) === modelSignature(running);
      return {
        label: same && selected ? selected.label : running.model,
        signature: modelSignature(running)
      };
    }
    return { label: selected?.label ?? null, signature: modelSignature(selected) };
  }
  function approvalActionButton(doc, action2) {
    return action2 === "background" ? backgroundButton(doc) : actionButton(doc, action2);
  }
  function acceptReplaySubmit(doc, event, replay2, replaying) {
    if (!replay2 || replay2.form !== event.target || replay2.kind === "stop" || replay2.submitted)
      return false;
    if (!replaying) {
      const follows = Date.now() - replay2.at < 1e3 && replay2.draft === (editor(doc)?.textContent ?? "") && (event.submitter === replay2.button || !event.submitter && replay2.button === approvalActionButton(doc, replay2.kind));
      if (!follows) return false;
    }
    replay2.submitted = true;
    return true;
  }
  function permitOwner(doc, form, recording) {
    const owner = captureActiveIdentity(doc);
    if (!recording) return owner ?? void 0;
    return () => {
      const current2 = dictationControls(form);
      return composer(doc) === form && (!current2 || current2 === recording) && (!owner || owner());
    };
  }
  function approvalButton(doc, button2, action2, recording) {
    const form = composer(doc), field = editor(doc), route = doc.location.pathname;
    const draft = field?.textContent ?? "";
    const owner = captureActiveIdentity(doc);
    const current2 = () => {
      if (doc.location.pathname !== route || owner && !owner() || composer(doc) !== form || !inTextChat(doc))
        return null;
      if (recording) return usable(button2) && isDictationSend(doc, button2, recording) ? button2 : null;
      if (editor(doc) !== field || (field?.textContent ?? "") !== draft) return null;
      return approvalActionButton(doc, action2);
    };
    const waiting = (replay2) => replay2?.form === form && replay2.kind === action2 && replay2.recording === recording && (!!recording || replay2.draft === draft) && Date.now() - replay2.at < 15e3;
    return { current: current2, waiting };
  }
  function blockConfirmKeys(dialog) {
    dialog.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true
    );
  }
  function choiceButton(doc, text, act) {
    const button2 = doc.createElement("button");
    button2.type = "button";
    button2.textContent = text;
    button2.addEventListener("click", (event) => {
      if (event.detail < 2) act();
    });
    return button2;
  }
  function askApproval(doc, signal, action2, modelLabel) {
    if (signal.aborted || !doc.body) return Promise.resolve("cancel");
    return new Promise((resolve) => {
      const dlg = doc.createElement("dialog");
      dlg.dataset.cgtProConfirm = "";
      const style2 = doc.createElement("style");
      style2.textContent = confirmation_default;
      const title = doc.createElement("h2");
      const prose = doc.createElement("p");
      const controls2 = doc.createElement("footer");
      const stop = action2 === "stop";
      const verb = stop ? tr("停止") : action2 === "steer" ? tr("插话") : tr("发送");
      title.textContent = stop ? tr("确定停止这次 Pro 回复吗？") : modelLabel ? tr("确定用 {0} {1}吗？", modelLabel, verb) : tr("确认这次模型选择后再{0}吗？", verb);
      dlg.setAttribute("aria-label", title.textContent);
      prose.textContent = stop ? tr("停止后将中断当前回复。") : modelLabel ? tr("这一档会消耗 Pro 用量，每次都需要单独确认。") : tr("当前模型档位无法核实，请检查后再确认。");
      const help = doc.createElement("p");
      help.className = "note";
      help.textContent = stop ? tr("Esc 可取消。") : tr("继续使用当前模型需要点击两次。Esc 可取消。");
      blockConfirmKeys(dlg);
      let resolved = false;
      function finish(choice2) {
        if (resolved) return;
        resolved = true;
        signal.removeEventListener("abort", cancel);
        dlg.remove();
        resolve(choice2);
      }
      function cancel() {
        finish("cancel");
      }
      const cancelButton2 = choiceButton(doc, tr("取消"), cancel);
      controls2.append(cancelButton2);
      const first = choiceButton(doc, stop ? tr("确认停止") : tr("继续{0}", verb), () => {
        if (stop) {
          finish("approve");
          return;
        }
        const final = choiceButton(doc, tr("确认{0}", verb), () => finish("approve"));
        final.dataset.final = "";
        first.remove();
        controls2.insertBefore(final, cancelButton2);
        prose.textContent = tr("确认后将使用当前档位{0}一次。", verb);
        cancelButton2.focus();
      });
      first.dataset.confirm = "";
      controls2.append(first);
      dlg.append(style2, title, prose, help, controls2);
      dlg.addEventListener("cancel", cancel);
      dlg.addEventListener("close", cancel);
      signal.addEventListener("abort", cancel, { once: true });
      doc.body.append(dlg);
      dlg.showModal();
      cancelButton2.focus();
    });
  }

  // features/sending/permit.ts
  var SendPermit = class {
    grant = null;
    issue(action2, path, model, now, account) {
      this.grant = {
        action: action2 === "background" ? "send" : action2,
        path,
        model,
        expires: now + 15e3,
        account
      };
    }
    allows(action2, path, model, now) {
      const grant = this.grant;
      return !!grant && grant.expires >= now && grant.action === action2 && grant.path === path && grant.model === model && (!grant.account || grant.account());
    }
    dispatched(action2) {
      if (this.grant?.action === action2) this.grant = null;
    }
    revoke() {
      this.grant = null;
    }
  };

  // features/sending/guard.ts
  function consume(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  var ProGuard = class {
    interruptPreparation;
    onDictationSend;
    replay = null;
    replaying = false;
    pendingRecording = null;
    dialog = false;
    permit = new SendPermit();
    nextApproved = null;
    recentDraft = null;
    ctx;
    running;
    onStop;
    constructor(ctx, running, onStop) {
      this.ctx = ctx;
      this.running = running;
      this.onStop = onStop;
      const options = { capture: true, signal: ctx.signal };
      ctx.win.addEventListener("click", this.click, options);
      ctx.win.addEventListener("submit", this.submit, options);
      onComposerKey(ctx.doc, "confirm", ctx.signal, this.keydown);
      ctx.win.addEventListener(
        "beforeinput",
        (event) => {
          if (event.isTrusted && event.inputType.startsWith("insert") && !this.replaying && event.target instanceof ctx.win.Node && editor(ctx.doc)?.contains(event.target))
            this.permit.revoke();
        },
        options
      );
      guardTurnRequests(ctx.win, ctx.signal, (event) => this.enforceNetwork(event));
    }
    get confirming() {
      return this.dialog;
    }
    mustAsk(action2) {
      const { doc, settings } = this.ctx;
      return settings.get("sending.confirmPro", true) && inTextChat(doc) && requiresApproval(action2, readSelectedModel(doc), this.running());
    }
    modelForAction(action2) {
      return approvalTarget(action2, readSelectedModel(this.ctx.doc), this.running());
    }
    async approve(action2, stillCurrent) {
      this.nextApproved = null;
      if (!this.mustAsk(action2)) return stillCurrent();
      if (this.dialog) return false;
      this.dialog = true;
      try {
        const { doc, signal } = this.ctx;
        const original = this.modelForAction(action2);
        const choice2 = await askApproval(doc, signal, action2, original.label);
        if (signal.aborted || choice2 === "cancel" || !stillCurrent()) return false;
        if (this.modelForAction(action2).signature !== original.signature) return false;
        this.nextApproved = action2;
        return true;
      } finally {
        this.dialog = false;
      }
    }
    /** 只有经过最终现场复核的原生控件才能点。普通编程 click 也仍须经过窗口的确认监听。 */
    replayButton(button2, action2, recording = null) {
      const { doc } = this.ctx;
      const form = composer(doc);
      if (!form || !usable(button2)) return false;
      if (!form.contains(button2) && button2.form !== form && backgroundButton(doc) !== button2)
        return false;
      if (this.nextApproved === action2) {
        this.permit.issue(
          action2,
          this.ctx.win.location.pathname,
          this.modelForAction(action2).signature,
          Date.now(),
          permitOwner(doc, form, recording)
        );
      }
      this.nextApproved = null;
      const draft = this.draft();
      this.replay = {
        form,
        button: button2,
        kind: action2,
        recording,
        draft,
        at: Date.now(),
        submitted: false
      };
      this.replaying = true;
      try {
        if (recording) this.onDictationSend?.();
        button2.click();
      } finally {
        this.replaying = false;
      }
      if (action2 === "stop") this.onStop();
      return true;
    }
    /** 请求结束或被本地核验拦下，下一次手势重新核对许可、草稿和轮次。 */
    settled(kind, blocked = false, requestId) {
      if (requestId && this.replay?.requestId !== requestId) return;
      if (blocked) this.permit.revoke();
      if (kind === this.replay?.kind || kind === "send" && this.replay?.kind === "background")
        this.replay = null;
    }
    dispatched(kind, requestId) {
      const replay2 = this.replay;
      if (replay2 && (replay2.kind === kind || kind === "send" && replay2.kind === "background"))
        replay2.requestId ??= requestId;
      this.permit.dispatched(kind);
      if (kind !== "stop") this.recentDraft = null;
    }
    rememberDraft() {
      const { doc, win: win2 } = this.ctx;
      const field = editor(doc);
      if (!field) return;
      const content = plainDraft(doc);
      this.recentDraft = content ? { path: win2.location.pathname, field, text: content, at: Date.now() } : null;
    }
    enforceNetwork(event) {
      const { doc, win: win2, settings } = this.ctx;
      if (event.kind !== "send" && event.kind !== "steer" && event.kind !== "stop") return null;
      if (event.internalContinuation || !settings.get("sending.confirmPro", true) || event.mode === "live" || !inTextChat(doc))
        return null;
      const usesPro = needsProApproval(event.model, event.effort);
      if (event.origin === "message-edit" && event.model && !usesPro) return null;
      if (!usesPro && !this.mustAsk(event.kind)) return null;
      if (this.permit.allows(
        event.kind,
        win2.location.pathname,
        this.modelForAction(event.kind).signature,
        Date.now()
      ))
        return null;
      const message = tr("这次 Pro 操作尚未确认，请使用输入框的原生按钮重新确认。");
      this.ctx.notify(message);
      const draft = this.recentDraft;
      if (event.kind !== "stop" && draft && Date.now() - draft.at < 5e3) {
        win2.setTimeout(() => {
          if (!this.ctx.signal.aborted && draft.path === win2.location.pathname && editor(doc) === draft.field && plainDraft(doc) === "")
            replaceDraft(doc, "", draft.text);
        }, 0);
      }
      return message;
    }
    draft() {
      return editor(this.ctx.doc)?.textContent ?? "";
    }
    protect(event, button2, action2, recording = null) {
      if (!recording && this.interruptPreparation?.(event, action2)) return;
      if (!this.mustAsk(action2)) {
        if (action2 === "stop") this.onStop();
        if (recording) this.onDictationSend?.();
        return;
      }
      consume(event);
      if (this.dialog) return;
      if (action2 !== "stop" && !recording) this.rememberDraft();
      const { doc } = this.ctx;
      const target2 = approvalButton(doc, button2, action2, recording);
      if (target2.waiting(this.replay)) {
        this.ctx.notify(tr("正在等待上一次操作的官网回执。"));
        return;
      }
      this.pendingRecording = recording;
      const current2 = () => !recording || recording === this.pendingRecording ? target2.current() : null;
      void this.approve(action2, () => !!current2()).then((ok) => {
        const confirmed = ok && current2();
        this.pendingRecording = null;
        if (confirmed) this.replayButton(confirmed, action2, recording);
      }).catch((error) => this.ctx.report(tr("Pro 确认"), String(error)));
    }
    click = (event) => {
      const { doc, win: win2 } = this.ctx;
      if (event.button !== 0 || !(event.target instanceof win2.Element)) return;
      const button2 = event.target.closest("button");
      if (!button2) return;
      const recording = button2.closest(DICTATION_CONTROLS);
      if (recording && !isDictationSend(doc, button2, recording)) {
        if (isDictationEnd(button2)) {
          if (this.pendingRecording === recording) this.pendingRecording = null;
          if (this.replay?.recording === recording) this.settled("send", true);
        }
        return;
      }
      const action2 = recording ? "send" : actionOfButton(doc, button2) ?? (backgroundButton(doc) === button2 ? "background" : null);
      if (!action2 || this.replaying && this.replay?.button === button2 || !usable(button2)) return;
      this.protect(event, button2, action2, recording);
    };
    submit = (event) => {
      const form = composer(this.ctx.doc);
      if (!form || event.target !== form) return;
      if (acceptReplaySubmit(this.ctx.doc, event, this.replay, this.replaying)) return;
      const button2 = submitButtonForEvent(this.ctx.doc, event);
      if (button2) this.protect(event, button2, actionOfButton(this.ctx.doc, button2) ?? "send");
    };
    keydown = (event) => {
      const { doc, win: win2 } = this.ctx;
      if (event.isComposing || event.defaultPrevented || !(event.target instanceof win2.Node) || !editor(doc)?.contains(event.target))
        return;
      let chord2 = composerKeyAction(doc, event);
      if (chord2 === "unknown" && event.key === "Enter" && this.mustAsk("send")) {
        this.rememberDraft();
        if (usesSendShortcut(this.ctx, event)) chord2 = "send";
      }
      if (chord2 !== "send" && chord2 !== "background") return;
      const button2 = chord2 === "send" ? actionButton(doc, "steer") ?? actionButton(doc, "send") : backgroundButton(doc);
      if (!button2) return;
      this.protect(
        event,
        button2,
        chord2 === "background" ? chord2 : actionOfButton(doc, button2) ?? "send"
      );
    };
  };

  // features/sending/queue-input.ts
  function editingOutsideComposer(doc) {
    const focus = doc.activeElement;
    return !!focus?.matches('input,textarea,[contenteditable="true"]') && !editor(doc)?.contains(focus);
  }
  function canSubmitFilledHead(doc, kind, turn, user) {
    const mode = nativeSubmissionMode(doc);
    if (mode?.submitBlocked || mode?.busy && !mode.steer && kind === "send" || !actionButton(doc, kind, mode))
      return false;
    const state = readSendState(doc);
    return state.turnKey === turn && (!user || !state.userId || state.userId === user);
  }
  function onQueueInput(ctx, handle) {
    const { doc, win: win2, signal, settings } = ctx;
    onComposerKey(doc, "queue", signal, (event) => {
      if (event.isComposing || event.keyCode === 229 || plainEnter(event)) return;
      if (!(event.target instanceof win2.Node) || !editor(doc)?.contains(event.target)) return;
      if (matchesShortcut(event, settings.get(IMMEDIATE, "Shift+Meta+Enter"))) handle(event, "steer");
      else if (matchesShortcut(event, settings.get(ADD, "Meta+Enter"))) handle(event, "submit");
    });
    win2.addEventListener(
      "click",
      (event) => {
        if (!event.isTrusted || event.button !== 0 || !(event.target instanceof win2.Element)) return;
        const button2 = event.target.closest("button");
        if (button2 && isComposerSendButton(doc, button2)) handle(event, "submit");
      },
      { signal, capture: true }
    );
  }

  // features/sending/delivery.ts
  function delivery(ctx, { queue, run }, state, confirming) {
    const wait = (status) => ({ status, action: "wait" });
    if (queue.attempt) return wait(queue.pendingStatus());
    if (queue.editing) return wait(tr("编辑中，已暂缓发送"));
    if (!ctx.settings.get("sending.queueEnabled", true)) return wait(tr("排队功能已关闭"));
    if (state.failed || run.stopped) queue.pause(tr("回复已停止，请核对后发送"));
    if (state.busy) return wait(queue.paused || tr("回复后发送"));
    const { doc } = ctx;
    if (plainDraft(doc) !== "") return wait(queue.paused || tr("等待输入框清空"));
    if (editingOutsideComposer(doc) || confirming || doc.querySelector('dialog[open],[aria-modal="true"]'))
      return wait(queue.paused || tr("等待操作完成"));
    if (queue.anchor && state.turnKey && queue.anchor !== state.turnKey)
      return wait(tr("等待回到原来的对话分支"));
    if (queue.paused)
      return run.canRelease(queue.anchor, state) ? wait(queue.paused) : { status: queue.paused, action: "review" };
    if (!run.canRelease(queue.anchor, state)) {
      if (run.failed) return { status: tr("连接中断，等待续传"), action: "review" };
      if (state.complete && (!run.requestId || run.ended))
        return { status: tr("请核对上条回复"), action: "review" };
      return wait(tr("回复后发送"));
    }
    ctx.diagnose(
      tr("回复完成"),
      true,
      run.requestId ? tr("本轮原生状态与传输终点一致。") : tr("官网已提交同一末轮的最终答复，输入框已空闲。")
    );
    return { status: tr("准备发送"), action: "ready" };
  }

  // features/sending/queue-list.ts
  var ICONS2 = {
    up: "m6 15 6-6 6 6",
    down: "m6 9 6 6 6-6",
    pause: "M8 5v14m8-14v14",
    resume: "M6 4v16l13-8Z",
    edit: "m15 5 4 4M4 20l5-1L20 8a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z",
    remove: "M6 6l12 12M6 18 18 6"
  };
  function editRow(row, queue, draft, button2, actions2) {
    const input2 = row.ownerDocument.createElement("textarea");
    input2.setAttribute("aria-label", tr("编辑待发消息"));
    input2.value = draft.text;
    input2.rows = Math.min(7, Math.max(2, draft.text.split("\n").length));
    const finish = (save2) => {
      if (!actions2.current() || queue.editing !== draft) return;
      queue.finishEdit(save2);
      if (!queue.editing) actions2.edited();
      actions2.changed();
    };
    const save = button2(tr("保存"), () => finish(true));
    save.disabled = !input2.value.trim();
    input2.addEventListener("input", () => {
      draft.text = input2.value;
      save.disabled = !draft.text.trim();
    });
    input2.addEventListener("keydown", (event) => {
      if (event.isComposing || event.keyCode === 229) return;
      const commit = event.key === "Enter" && (event.metaKey || event.ctrlKey);
      if (!commit && event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      finish(commit);
    });
    row.className = "editing";
    row.append(
      input2,
      save,
      button2(tr("取消"), () => finish(false))
    );
  }
  function queueRow(doc, queue, item, button2, actions2) {
    const row = doc.createElement("li");
    if (queue.editing?.id === item.id) {
      editRow(row, queue, queue.editing, button2, actions2);
      return row;
    }
    const label4 = doc.createElement("span");
    label4.textContent = label4.title = item.text;
    label4.dir = "auto";
    row.append(label4);
    if (queue.attempt?.item === item || queue.editing) return row;
    if (queue.items.length > 1) {
      const index = queue.items.indexOf(item);
      for (const step of [-1, 1]) {
        const up = step < 0;
        const move = button2(
          up ? tr("上移") : tr("下移"),
          () => {
            if (!queue.move(item.id, step)) return;
            const sibling = up ? row.previousElementSibling : row.nextElementSibling;
            if (sibling)
              row.parentElement.scrollTop += step * sibling.getBoundingClientRect().height;
          },
          up ? "up" : "down"
        );
        move.disabled = up ? index <= (queue.attempt ? 1 : 0) : index === queue.items.length - 1;
        row.append(move);
      }
    }
    if (!queue.attempt) row.append(button2(tr("编辑"), () => actions2.edit(item), "edit"));
    row.append(button2(tr("移除"), () => actions2.remove(item), "remove"));
    return row;
  }

  // features/sending/queue.css
  var queue_default = "/* 高度为 0，完全不参与官网布局。细条画在输入框下方官网自带的留白里。 */\n:host {\n  position: relative;\n  display: block;\n  flex: none;\n  height: 0;\n  color-scheme: inherit;\n  color: var(--text-secondary, color-mix(in srgb, CanvasText 65%, transparent));\n  font:\n    12px/1 system-ui,\n    sans-serif;\n  --line: color-mix(in srgb, currentColor 18%, transparent);\n}\n[hidden] {\n  display: none !important;\n}\nheader {\n  position: absolute;\n  inset: 0 auto auto 12px;\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  /* 右端留给响应计时的一行读数。 */\n  max-width: max(11rem, calc(100% - 21rem));\n  /* 和响应计时同高，两边的字才在一条线上。开着计时的时候，这条留白只有 16px。 */\n  height: 14px;\n  font-size: 11px;\n}\nheader button {\n  height: 14px;\n}\nbutton {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  height: 20px;\n  min-width: 20px;\n  padding: 0 6px;\n  border: 0;\n  border-radius: 6px;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  white-space: nowrap;\n  cursor: pointer;\n}\nbutton:hover:enabled {\n  background: color-mix(in srgb, currentColor 12%, transparent);\n  color: var(--text-primary, CanvasText);\n}\nbutton:disabled {\n  cursor: default;\n}\nbutton:focus-visible,\ntextarea:focus-visible {\n  outline: 2px solid var(--text-primary, CanvasText);\n  outline-offset: -2px;\n}\nsvg {\n  flex: none;\n  width: 13px;\n  height: 13px;\n  fill: none;\n  stroke: currentColor;\n  stroke-width: 2;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n.toggle {\n  flex: 0 1 auto;\n  min-width: 0;\n  padding-inline: 3px 6px;\n}\nstrong {\n  color: var(--text-primary, CanvasText);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n.toggle span {\n  overflow: hidden;\n  line-height: 1.5;\n  text-overflow: ellipsis;\n}\n.toggle span:first-of-type {\n  flex: 0 1 auto;\n  min-width: 2em;\n}\n.toggle span:empty {\n  display: none;\n}\n[role='status'] {\n  flex: 0 2 auto;\n}\n[role='status']:not(:empty)::before {\n  content: '· ';\n}\n.attention {\n  color: light-dark(#975309, #f7bc76);\n}\n\n/* 只有用户点开才出现的列表。 */\nsection {\n  position: absolute;\n  inset: auto 0 calc(var(--composer-height, 52px) + 8px);\n  /* 高于官网同一区域里的“回到底部”按钮。 */\n  z-index: 50;\n  box-sizing: border-box;\n  padding: 4px;\n  border: 1px solid var(--line);\n  border-radius: 18px;\n  background: var(--bg-elevated-primary, var(--bg-primary, Canvas));\n  box-shadow: 0 8px 28px rgb(0 0 0 / 14%);\n  color: var(--text-primary, CanvasText);\n  font-size: 13px;\n}\n/* 每行高 30px。放不下时停在半行处，最后一行只露一半，一看就知道下面还有。 */\nol {\n  max-height: calc(round(down, min(50dvh, 24rem), 30px) - 15px);\n  margin: 0;\n  padding: 0;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  counter-reset: row;\n}\nli {\n  display: flex;\n  align-items: flex-start;\n  gap: 2px;\n  padding: 2px 6px 2px 2px;\n  border-radius: 12px;\n  counter-increment: row;\n}\nli:hover {\n  background: color-mix(in srgb, currentColor 5%, transparent);\n}\nli::before {\n  content: counter(row);\n  flex: none;\n  width: 26px;\n  color: var(--text-secondary, GrayText);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  line-height: 26px;\n  text-align: center;\n}\nli > span {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  line-height: 26px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\nsection button {\n  height: 26px;\n  min-width: 26px;\n  border-radius: 8px;\n  color: var(--text-secondary, GrayText);\n}\nsection button:disabled {\n  opacity: 0.35;\n}\nsection svg {\n  width: 15px;\n  height: 15px;\n}\nli button[aria-label='移除']:hover {\n  color: light-dark(#ab3025, #ff998e);\n}\nli.editing {\n  flex-wrap: wrap;\n  justify-content: flex-end;\n}\ntextarea {\n  flex: 1 1 80%;\n  box-sizing: border-box;\n  min-width: 0;\n  min-height: 4.5em;\n  max-height: 24dvh;\n  padding: 6px 10px;\n  border: 1px solid var(--line);\n  border-radius: 10px;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  line-height: 1.5;\n  resize: vertical;\n  field-sizing: content;\n}\nfooter {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 4px;\n  padding: 2px 6px;\n  color: var(--text-secondary, GrayText);\n  font-size: 12px;\n}\n";

  // features/sending/queue-panel.ts
  var QueuePanel = class {
    doc;
    win;
    controls;
    host;
    strip;
    card;
    formSize;
    shown = null;
    expanded = false;
    last = "";
    /** 上次画出的条数，用来认出刚加进来的一条。 */
    drawn = 0;
    undoTimer = 0;
    removed = [];
    constructor(ctx, controls2) {
      this.doc = ctx.doc;
      this.win = ctx.win;
      this.controls = controls2;
      this.host = this.doc.createElement("aside");
      this.host.setAttribute("aria-label", tr("消息队列"));
      this.host.dataset.cgtQueue = "";
      this.host.dataset.toolboxUi = "";
      const style2 = this.doc.createElement("style");
      style2.textContent = queue_default;
      this.strip = this.doc.createElement("header");
      this.card = this.doc.createElement("section");
      this.card.hidden = true;
      this.host.attachShadow({ mode: "open" }).append(style2, this.card, this.strip);
      this.formSize = new this.win.ResizeObserver(([entry]) => {
        const height = entry?.target.getBoundingClientRect().height ?? 0;
        this.host.style.setProperty("--composer-height", height + "px");
      });
      const options = { capture: true, signal: ctx.signal };
      this.win.addEventListener("pointerdown", (event) => this.dismiss(event), options);
      this.win.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "Escape" && !event.isComposing && this.dismiss(event))
            event.stopImmediatePropagation();
        },
        options
      );
      ctx.onCleanup(() => this.hide());
    }
    hasUndo(queue) {
      return this.shown === queue && this.removed.length > 0;
    }
    hide() {
      this.win.clearTimeout(this.undoTimer);
      this.formSize.disconnect();
      this.removed = [];
      this.host.remove();
      this.shown = null;
      this.last = "";
    }
    /** 编辑中的内容不能因为误点别处而丢，此时只能用保存或取消结束。 */
    dismiss(event) {
      if (!this.expanded || this.shown?.editing) return false;
      if (event.type === "pointerdown") {
        const path = event.composedPath();
        const form = composer(this.doc);
        if (path.includes(this.host) || form && path.includes(form)) return false;
      }
      this.expanded = false;
      this.controls.changed();
      return true;
    }
    remove(queue, item) {
      const index = queue.items.indexOf(item);
      const { anchor, paused } = queue;
      if (!queue.remove(item.id)) return;
      this.removed.push({ item, index, anchor, paused });
      this.win.clearTimeout(this.undoTimer);
      this.undoTimer = this.win.setTimeout(() => {
        this.removed = [];
        this.controls.changed();
      }, 8e3);
    }
    undo(queue) {
      const record = this.removed.pop();
      if (!record) return;
      if (!queue.items.length) {
        queue.anchor = record.anchor;
        queue.paused = record.paused || tr("已恢复，已暂停");
      }
      queue.items.splice(Math.max(queue.attempt ? 1 : 0, record.index), 0, record.item);
    }
    /** offer 表示正在回复且输入框有草稿，可以提供一个鼠标入队的入口。 */
    show(queue, next, offer = false) {
      const form = composer(this.doc);
      const { items } = queue;
      if (!form || !items.length && !offer && !this.hasUndo(queue)) return this.hide();
      if (this.shown !== queue) {
        this.hide();
        this.expanded = false;
        this.shown = queue;
      }
      if (form.nextSibling !== this.host) form.after(this.host);
      if (!items.length) this.expanded = false;
      const open = this.expanded || !!queue.editing;
      const signature = JSON.stringify([
        open,
        offer,
        queue.editing ? 0 : this.removed.length,
        next,
        queue.paused,
        queue.attempt?.item.id,
        queue.attempt?.problem,
        queue.editing?.id,
        items
      ]);
      if (signature === this.last) return;
      this.last = signature;
      this.strip.replaceChildren(...this.stripParts(queue, next, open, offer));
      this.drawList(queue, open);
      this.card.hidden = !open;
      this.formSize.disconnect();
      if (open) this.formSize.observe(form);
    }
    stripParts(queue, next, open, offer) {
      const parts = [];
      const { attempt, items } = queue;
      if (items.length) parts.push(this.toggle(queue, next, open));
      if (attempt?.problem) {
        parts.push(
          this.button(tr("已经发出"), () => queue.resolveUncertain(true)),
          this.button(tr("仍待发送"), () => queue.resolveUncertain(false))
        );
        return parts;
      }
      if (items.length && next.action === "review")
        parts.push(this.button(tr("发送队首"), this.controls.send));
      else if (items.length && !queue.editing) {
        const paused = !!queue.paused;
        parts.push(
          this.button(
            paused ? tr("继续") : tr("暂停"),
            () => {
              queue.paused = paused ? "" : tr("已暂停");
            },
            paused ? "resume" : "pause"
          )
        );
      }
      if (this.removed.length && !queue.editing && (!items.length || !open))
        parts.push(this.button(tr("撤销移除"), () => this.undo(queue)));
      if (offer)
        parts.push(
          this.button(items.length ? tr("加到队尾") : tr("加入队列"), this.controls.enqueue)
        );
      return parts;
    }
    toggle(queue, next, open) {
      const button2 = this.button(open ? tr("收起队列") : tr("展开队列"), () => {
        this.expanded = !open;
      });
      button2.textContent = "";
      button2.className = "toggle";
      button2.setAttribute("aria-label", open ? tr("收起队列") : tr("展开队列"));
      button2.setAttribute("aria-expanded", String(open));
      button2.disabled = !!queue.editing;
      const count = this.doc.createElement("strong");
      count.textContent = tr("待发 {0}", queue.items.length);
      const preview = this.doc.createElement("span");
      const many = queue.items.length > 1;
      const first = open ? "" : queue.items[0].text;
      preview.textContent = many && !open ? tr("下一条：{0}", first) : first;
      const status = this.doc.createElement("span");
      status.setAttribute("role", "status");
      status.textContent = next.status;
      button2.title = next.status;
      if (queue.paused || next.action === "review") status.className = "attention";
      button2.append(icon(this.doc, ICONS2[open ? "down" : "up"]), count, preview, status);
      return button2;
    }
    drawList(queue, open) {
      const scroll = this.card.querySelector("ol")?.scrollTop ?? 0;
      const added = queue.items.length > this.drawn;
      this.drawn = open ? queue.items.length : Infinity;
      this.card.replaceChildren();
      if (!open) return;
      const list = this.doc.createElement("ol");
      const button2 = (label4, action2, name) => this.button(label4, action2, name);
      const actions2 = {
        current: () => this.controls.current(queue),
        changed: () => this.controls.changed(),
        remove: (item) => this.remove(queue, item),
        edit: (item) => {
          queue.startEdit(item.id);
          this.show(queue, { status: tr("编辑中，已暂缓发送"), action: "wait" });
        },
        edited: () => editor(this.doc)?.focus({ preventScroll: true })
      };
      for (const item of queue.items) list.append(queueRow(this.doc, queue, item, button2, actions2));
      this.card.append(list);
      if (this.removed.length && !queue.editing) {
        const footer = this.doc.createElement("footer");
        footer.append(
          tr("已移除 {0} 条", this.removed.length),
          this.button(tr("撤销"), () => this.undo(queue))
        );
        this.card.append(footer);
      }
      this.card.hidden = false;
      list.scrollTop = added ? list.scrollHeight : scroll;
      const input2 = list.querySelector("textarea");
      input2?.focus({ preventScroll: true });
      input2?.parentElement?.scrollIntoView?.({ block: "nearest" });
    }
    button(label4, action2, name) {
      const queue = this.shown;
      const button2 = this.doc.createElement("button");
      button2.type = "button";
      if (name) {
        button2.title = label4;
        button2.setAttribute("aria-label", label4);
        button2.append(icon(this.doc, ICONS2[name]));
      } else button2.textContent = label4;
      button2.addEventListener("click", (event) => {
        if (!queue || !button2.isConnected || !this.controls.current(queue)) return;
        action2(event);
        this.controls.changed();
      });
      return button2;
    }
  };

  // features/sending/await-button.ts
  function awaitButton(ctx, kind, valid) {
    return new Promise((resolve) => {
      const scope = composer(ctx.doc);
      if (!scope || ctx.signal.aborted) {
        resolve(null);
        return;
      }
      const watch = new ctx.win.MutationObserver(() => check(false));
      const timer2 = ctx.win.setTimeout(() => check(true), 2500);
      function stop(value) {
        ctx.win.clearTimeout(timer2);
        watch.disconnect();
        ctx.signal.removeEventListener("abort", abort);
        resolve(value);
      }
      function abort() {
        stop(null);
      }
      function check(end) {
        if (!valid()) {
          stop(null);
          return;
        }
        const button2 = actionButton(ctx.doc, kind);
        if (button2 || end) stop(button2);
      }
      watch.observe(scope, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled", "aria-disabled", "aria-label", "type"]
      });
      ctx.signal.addEventListener("abort", abort, { once: true });
      check(false);
    });
  }

  // features/sending/queue-state.ts
  function composerSubmission(event) {
    return !event.internalContinuation && (!event.origin || event.origin === "composer") && (event.kind === "steer" || event.kind === "send" && (!event.operation || event.operation === "next"));
  }
  var ConversationQueue = class {
    items = [];
    anchor = null;
    pauseReason = "";
    editing = null;
    attempt = null;
    nextId = 1;
    // 当前请求存疑和暂停后续消息互相独立。迟到的成功回执不能撤销用户的暂停。
    get paused() {
      return this.attempt?.problem || this.pauseReason;
    }
    set paused(reason) {
      this.pauseReason = reason;
    }
    pause(reason) {
      this.pauseReason ||= reason;
    }
    pendingStatus() {
      if (this.paused || !this.attempt) return this.paused;
      if (!this.attempt.clicked) return tr("准备发送");
      return this.attempt.requestId ? tr("等待发送回执") : tr("队首已填入，可用官网发送按钮或快捷键提交");
    }
    add(text, anchor) {
      if (!this.items.length) {
        this.anchor = anchor;
        this.paused = "";
      }
      this.items.push({ id: this.nextId++, text });
    }
    startEdit(id) {
      const item = this.items.find((row) => row.id === id);
      if (!item || this.attempt || this.editing) return;
      this.editing = { id, text: item.text };
    }
    finishEdit(save) {
      const edit = this.editing;
      if (!edit || save && !edit.text.trim()) return;
      const item = this.items.find((row) => row.id === edit.id);
      if (item && save) item.text = edit.text;
      this.editing = null;
    }
    move(id, step) {
      const index = this.items.findIndex((item2) => item2.id === id);
      const target2 = index + step;
      const first = this.attempt ? 1 : 0;
      if (this.editing || index < first || target2 < first || target2 >= this.items.length)
        return false;
      const item = this.items[index];
      this.items[index] = this.items[target2];
      this.items[target2] = item;
      return true;
    }
    remove(id) {
      const index = this.items.findIndex((item) => item.id === id);
      if (index < 0 || this.attempt?.item.id === id || this.editing?.id === id) return false;
      this.items.splice(index, 1);
      if (!this.items.length) this.paused = "";
      return true;
    }
    begin(kind, previousTurn, previousUser = null) {
      const item = this.items[0];
      if (!item || this.attempt || this.editing || this.paused) return null;
      this.attempt = {
        item,
        originalKind: kind,
        kind,
        previousTurn,
        previousUser,
        clicked: false,
        detached: false,
        requestId: null,
        messageId: null,
        accepted: false,
        problem: ""
      };
      return item;
    }
    cancelPreparation(reason) {
      if (this.attempt?.clicked) return;
      this.attempt = null;
      if (!this.paused) this.paused = reason;
    }
    /** 收到本地核验明确拒绝时才撤销已点击状态。已经派发的请求仍等官网回执。 */
    canClaim(event) {
      const attempt = this.attempt;
      return !!attempt?.clicked && !attempt.detached && !attempt.requestId && (event.kind === attempt.kind || event.kind === attempt.originalKind) && composerSubmission(event) && (event.messageId ? event.messageId !== attempt.previousUser && event.messageId !== attempt.previousTurn : event.origin === "composer" || event.kind === "steer");
    }
    blocked(event, reason) {
      if (!this.canClaim(event)) return;
      this.attempt = null;
      this.paused = reason;
    }
    observe(event) {
      const attempt = this.attempt;
      if (!attempt?.clicked) return;
      if (event.phase === "dispatch" && this.canClaim(event)) {
        attempt.kind = event.kind === "steer" ? "steer" : "send";
        attempt.requestId = event.requestId;
        attempt.messageId = event.messageId;
      }
      if (event.requestId !== attempt.requestId) return;
      if (event.messageId) attempt.messageId = event.messageId;
      if (event.phase === "response") {
        const status = event.httpStatus ?? 0;
        if (status >= 200 && status < 300) attempt.accepted = true;
        else attempt.problem = tr("官网未接受这条消息，请核对。");
      }
      if (event.phase === "network-error" || event.phase === "stream-error") {
        attempt.problem = tr("连接中断，请核对是否已发出。");
      }
    }
    /** 内容相同的连续消息也可入队。只有新出现的轮次或这次 Steer 的明确回执才能消费队首。 */
    acknowledge(state) {
      const attempt = this.attempt;
      if (!attempt?.accepted || !attempt.requestId || !attempt.clicked) return false;
      const idMatch = !!attempt.messageId && (attempt.messageId === state.userId || attempt.messageId === state.turnKey);
      const freshText = !!state.turnKey && state.turnKey !== attempt.previousTurn && state.userText?.replace(/\r\n/gu, "\n") === attempt.item.text.replace(/\r\n/gu, "\n");
      if (attempt.kind === "steer") {
        if (!attempt.messageId || !idMatch && state.turnKey !== attempt.previousTurn) return false;
      } else if (!state.turnKey || state.turnKey === attempt.previousTurn || !(idMatch || freshText) || attempt.messageId && state.userId && !idMatch)
        return false;
      if (this.items[0] !== attempt.item) return false;
      this.items.shift();
      this.attempt = null;
      this.anchor = state.turnKey;
      if (!this.items.length) this.paused = "";
      return true;
    }
    /** 用户看过原生对话后显式解锁。选择“仍待发送”只恢复编辑，不产生新的网络请求。 */
    resolveUncertain(delivered) {
      if (!this.attempt?.clicked) return;
      if (delivered && this.items[0] === this.attempt.item) {
        this.items.shift();
        this.anchor = null;
      }
      this.attempt = null;
      this.paused = this.items.length ? tr("已核对，请手动继续。") : "";
    }
  };

  // features/sending/runner.ts
  var QueueRunner = class {
    ctx;
    current;
    update;
    guard;
    staged = null;
    manual = null;
    constructor(ctx, current2, update, guard) {
      this.ctx = ctx;
      this.current = current2;
      this.update = update;
      this.guard = guard;
      guard.interruptPreparation = (event, action2) => action2 !== "stop" && this.interruptSubmit(event, action2);
      guard.onDictationSend = this.differentDraft;
      guardTurnRequests(ctx.win, ctx.signal, (event) => this.duplicate(event));
      const opts = { capture: true, signal: ctx.signal };
      for (const name of ["beforeinput", "paste", "drop", "compositionstart"]) {
        ctx.win.addEventListener(name, this.intervene, opts);
      }
      ctx.win.addEventListener(
        "keydown",
        (event) => {
          const staged = this.staged;
          if (staged && event.key === "Enter" && !event.isComposing && event.target instanceof ctx.win.Node && staged.editor.contains(event.target))
            this.interruptSubmit(event);
        },
        opts
      );
    }
    /** 用户接手回填的同一队首时，两次官网操作最终也只允许派发一条新用户请求。 */
    duplicate(event) {
      const manual = this.manual;
      if (!manual || !manual.attempt.requestId || manual.session.queue.paused || event.mode !== "chat" || !composerSubmission(event) || event.messageId && (event.messageId === manual.attempt.previousUser || event.messageId === manual.attempt.previousTurn) || event.conversationId && event.conversationId !== activeConversation(this.ctx.doc) || manual.session !== this.current())
        return null;
      const pending = manual.session.queue.attempt;
      if (pending !== manual.attempt && (pending || !manual.attempt.accepted || Date.now() - manual.at > 15e3))
        return null;
      const draft = plainDraft(this.ctx.doc);
      if (draft !== "" && draft !== manual.attempt.item.text) {
        this.manual = null;
        return null;
      }
      return tr("这条队首的请求已经发出，请等待官网回执。");
    }
    /** 普通发送键遇到自己回填的原文，应操作眼前的原生控件，不能再把相同文字加回队列。 */
    pendingKey(event, session, force) {
      const attempt = session.queue.attempt;
      if (!attempt?.clicked) return false;
      const { doc } = this.ctx;
      const draft = plainDraft(doc);
      if (draft === null && !force && actionButton(doc, "send")) {
        this.differentDraft(session);
        return true;
      }
      if (attempt.detached || draft !== attempt.item.text) return false;
      const button2 = actionButton(doc, force ? "steer" : "send");
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat && button2 && !attempt.requestId) button2.click();
      return true;
    }
    differentDraft = (session = this.current()) => {
      this.manual = null;
      const attempt = session.queue.attempt;
      if (!attempt?.clicked || attempt.requestId) return;
      attempt.detached = true;
      attempt.problem = tr("草稿已变化，请核对先前的队首。");
    };
    handOff(event, session, attempt, action2) {
      const { doc } = this.ctx;
      if (attempt.requestId || attempt.detached || action2 !== "send" && action2 !== "steer")
        return false;
      if (!canSubmitFilledHead(doc, action2, attempt.previousTurn, attempt.previousUser)) return false;
      const last = this.manual;
      if (last?.attempt === attempt && Date.now() - last.at < 1e3) {
        if (event.type !== "submit" || last.submitted) return false;
        last.submitted = true;
        return true;
      }
      if (event.type !== "click" && event.type !== "submit") return false;
      this.guard.settled(attempt.kind, true);
      attempt.kind = action2;
      this.manual = { attempt, session, at: Date.now(), submitted: event.type === "submit" };
      return true;
    }
    interruptSubmit(event, action2) {
      const { ctx } = this;
      const staged = this.staged;
      const session = staged?.session ?? this.current();
      const attempt = session.queue.attempt;
      if (!attempt) {
        this.manual = null;
        return false;
      }
      if (attempt.clicked) {
        const draft = plainDraft(ctx.doc);
        if (draft !== attempt.item.text) {
          if (draft !== "") this.differentDraft(session);
          return false;
        }
        if (this.handOff(event, session, attempt, action2)) return false;
      }
      if (!staged && !attempt.clicked) return false;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (staged) this.cancel(session, tr("检测到手动提交，已撤回准备中的队首。"));
      else
        ctx.notify(
          attempt.requestId ? tr("队首请求已发出，正在等待官网回执。") : tr("请核对当前轮次和官网发送按钮。")
        );
      return true;
    }
    intervene = (event) => {
      if (this.manual && event.isTrusted && event.target instanceof this.ctx.win.Node && editor(this.ctx.doc)?.contains(event.target))
        this.manual = null;
      const staged = this.staged;
      if (!event.isTrusted || !staged || staged.session.queue.attempt?.clicked || !(event.target instanceof this.ctx.win.Node) || !staged.editor.contains(event.target))
        return;
      this.cancel(staged.session, tr("检测到新的输入，队列已暂停。"));
    };
    cancel(session, reason) {
      const staged = this.staged;
      this.staged = null;
      if (staged?.session === session && !session.queue.attempt?.clicked && editor(this.ctx.doc) === staged.editor && plainDraft(this.ctx.doc) === staged.text) {
        replaceDraft(this.ctx.doc, staged.text, "");
      }
      session.queue.cancelPreparation(reason);
      this.update();
    }
    async send(session, kind, byQueue = false) {
      const { ctx } = this;
      const { doc } = ctx;
      const { queue } = session;
      const original = readSendState(doc);
      const field = editor(doc);
      if (session !== this.current() || !field || !this.allowedContext(kind, original.busy) || plainDraft(doc) !== "")
        return;
      const head = queue.begin(kind, original.turnKey, original.userId);
      const attempt = queue.attempt;
      if (!head || !attempt) return;
      const route = ctx.win.location.pathname;
      const baseValid = () => !ctx.signal.aborted && ctx.settings.get("sending.queueEnabled", true) && queue.attempt === attempt && !queue.paused && this.current() === session && ctx.win.location.pathname === route && editor(doc) === field && inTextChat(doc);
      const stageValid = () => {
        const state = readSendState(doc);
        return baseValid() && state.turnKey === original.turnKey && this.allowedContext(kind, state.busy);
      };
      try {
        if (!await this.guard.approve(kind, () => stageValid() && plainDraft(doc) === "")) {
          this.cancel(session, tr("本次发送已取消，队首已保留。"));
          return;
        }
        const model = modelSignature(readSelectedModel(doc));
        if (!stageValid() || !replaceDraft(doc, "", head.text)) {
          this.cancel(session, tr("输入框、档位或轮次已变化，请核对草稿和队首。"));
          return;
        }
        this.staged = { session, text: head.text, editor: field };
        const ready = () => stageValid() && plainDraft(doc) === head.text && modelSignature(readSelectedModel(doc)) === model;
        const button2 = await awaitButton(ctx, kind, ready);
        if (!button2 || !ready()) {
          this.missingButton(session, kind);
          return;
        }
        this.staged = null;
        attempt.clicked = true;
        ctx.diagnose(tr("官网发送控件"), true, tr("已识别活动输入框的原生控件。"));
        if (!clickSubmit(doc, byQueue, () => this.guard.replayButton(button2, kind))) {
          attempt.clicked = false;
          this.staged = { session, editor: field, text: head.text };
          this.cancel(session, tr("提交前官网按钮已失效，队首已保留。"));
        }
      } catch (error) {
        ctx.report(tr("队列发送"), String(error));
        if (attempt.clicked) attempt.problem = tr("提交结果不明，请核对官网。");
        else this.cancel(session, tr("未能完成准备，请核对草稿。"));
      } finally {
        this.update();
      }
    }
    missingButton(session, kind) {
      const steer = kind === "steer";
      const reason = steer ? tr("当前模型没有明确的原生插话入口。") : tr("未能确认发送按钮或草稿已变化，队首已保留。");
      const file = steer ? "site/sending/native-mode.ts" : "site/sending.ts";
      this.ctx.diagnose(
        tr("官网发送控件"),
        steer ? null : false,
        tr("{0}维护位置为 {1}。", reason, file)
      );
      this.cancel(session, reason);
    }
    allowedContext(kind, busy) {
      return kind === "steer" ? busy : !busy;
    }
  };

  // features/sending/generation.ts
  var Generation = class {
    requestId = null;
    conversation = null;
    message = null;
    turn = null;
    /** 这一轮请求实际使用的模型和强度，未经本页发起时为 null。 */
    running = null;
    finished = false;
    ended = false;
    cleanStream = false;
    finalAssistant = false;
    stopped = false;
    failed = false;
    before = null;
    resumeId = null;
    waitingForNativeTurn = false;
    observe(event, state) {
      if (event.kind === "send" && event.phase === "dispatch" && !event.internalContinuation) {
        this.requestId = event.requestId;
        this.conversation = event.conversationId;
        this.message = event.messageId;
        this.running = event.model ? { model: event.model, effort: event.effort } : null;
        this.turn = null;
        this.before = state?.turnKey ?? null;
        this.waitingForNativeTurn = false;
        this.resumeId = null;
        this.finished = false;
        this.ended = false;
        this.cleanStream = false;
        this.finalAssistant = false;
        this.stopped = false;
        this.failed = false;
      }
      if (event.kind === "stop" && event.phase === "dispatch") {
        this.stopped = true;
        return;
      }
      if (!this.requestId) return;
      if (event.kind === "resume" && event.phase === "dispatch") {
        const matches2 = this.conversation && this.conversation === event.conversationId || this.message && this.message === event.messageId;
        if (matches2) {
          this.resumeId = event.requestId;
          this.failed = false;
          this.ended = false;
          this.finished = false;
          this.cleanStream = false;
          this.finalAssistant = false;
        }
      }
      if (event.requestId !== (this.resumeId ?? this.requestId)) return;
      if (event.conversationId) this.conversation = event.conversationId;
      if (event.messageId && !this.message) this.message = event.messageId;
      if (event.phase === "network-error" || event.phase === "stream-error" || event.phase === "response" && (event.httpStatus ?? 500) >= 400) {
        this.failed = true;
        this.finished = false;
      }
      if (event.phase === "stream-end") {
        this.ended = true;
        this.finished = event.terminal;
        this.cleanStream = event.cleanStream === true;
        this.finalAssistant = event.finalAssistant === true;
        this.failed = false;
      }
      if (state) this.sample(state);
    }
    /** 用户能在生成中途打开对话或启用队列。没有原请求时先认领官网正在回答的末轮；
     * 新提问还在提交、旧答案仍挂在屏上时，记下旧键，只接受随后出现的新轮次。 */
    anchorForQueue(state) {
      if (this.requestId) return this.ended ? state.turnKey : this.turn;
      this.waitingForNativeTurn = true;
      this.before = state.turnKey;
      this.turn = null;
      this.sample(state);
      return this.turn;
    }
    sample(state) {
      if (this.turn || !state.turnKey) return;
      if (!this.requestId) {
        if (this.waitingForNativeTurn && (state.nativeReply === "responding" || state.nativeReply === "complete" && state.turnKey !== this.before))
          this.turn = state.turnKey;
        return;
      }
      const idMatch = this.message === state.userId || this.message === state.turnKey;
      if (this.message && state.userId && !idMatch) return;
      if (this.message && idMatch || state.turnKey !== this.before && state.busy)
        this.turn = state.turnKey;
    }
    canRelease(anchor, state) {
      if (!anchor || anchor !== this.turn) return false;
      if (!this.requestId) {
        return this.waitingForNativeTurn && anchor === state.turnKey && state.nativeReply === "complete" && state.complete && !state.busy && !state.failed && !this.failed && !this.stopped;
      }
      return isTurnCompleteEvidence(anchor, state, {
        ended: this.ended,
        terminal: this.finished,
        cleanStream: this.cleanStream,
        finalAssistant: this.finalAssistant || state.nativeReply === "complete",
        failed: this.failed,
        stopped: this.stopped
      });
    }
    /** 生成图可能没有普通文字和明显的初段气泡。明确完成的当前末轮优先，残留的流不会吞下一次发送键。 */
    activeForInput(state) {
      if (state.busy) return true;
      if (!this.requestId || this.stopped || this.failed || this.ended) return false;
      return !(state.complete && state.turnKey && state.turnKey === this.turn);
    }
  };

  // features/sending/sessions.ts
  var books = /* @__PURE__ */ new WeakMap();
  var SWITCHED = tr("已切换会话。回来后请核对并点继续。");
  function sessionsFor(doc) {
    let sessions = books.get(doc);
    if (!sessions) {
      sessions = new Sessions(doc);
      books.set(doc, sessions);
    }
    return sessions;
  }
  var Sessions = class {
    entries = /* @__PURE__ */ new Map();
    requests = /* @__PURE__ */ new Map();
    doc;
    currentKey = "";
    currentOwner = 0;
    currentHome = false;
    pendingHome = null;
    serial = 0;
    guest = 0;
    owners = /* @__PURE__ */ new Map();
    constructor(doc) {
      this.doc = doc;
    }
    get awaitingQueue() {
      return !!this.pendingHome?.session.queue.items.length;
    }
    /** SPA 可在同一个首页地址切换账户。只比较官网身份，队列中的文字和官网账号都不写到磁盘。 */
    owner() {
      for (const [key2, valid2] of this.owners) {
        if (valid2()) return key2;
      }
      const valid = captureActiveIdentity(this.doc);
      if (valid) {
        const key2 = ++this.serial;
        this.owners.set(key2, valid);
        return key2;
      }
      if (!this.guest || this.owners.has(this.currentOwner)) this.guest = ++this.serial;
      return this.guest;
    }
    suspend() {
      this.pendingHome = null;
      this.requests.clear();
      for (const session of this.entries.values()) {
        session.run.stopped = true;
        if (!session.queue.items.length) continue;
        session.queue.paused = tr("功能已停用过，请核对队列后继续。");
      }
    }
    session(key2) {
      const known = this.entries.get(key2);
      if (known) return known;
      if (this.entries.size >= 32) {
        for (const [oldKey, old] of this.entries) {
          if (oldKey !== this.currentKey && !old.queue.items.length) {
            this.entries.delete(oldKey);
            break;
          }
        }
      }
      const created = { run: new Generation(), queue: new ConversationQueue() };
      this.entries.set(key2, created);
      return created;
    }
    /** 首页派发后，地址可能早于用户消息出现。只在紧接着的同账户新地址等这条消息，
     * 期间的网络回执仍写入原会话。再次换页、提交新请求或停止后不再接管。 */
    claimHome(key2, id, view) {
      const pending = this.pendingHome;
      if (!pending) return;
      const { session } = pending;
      const { run, queue } = session;
      const target2 = this.entries.get(key2);
      if (run.conversation && run.conversation !== id || target2?.run.requestId || target2?.run.stopped || target2?.queue.attempt) {
        this.pendingHome = null;
        return;
      }
      if (queue.items.length && target2?.queue.editing) return;
      const tail = view ?? readSendState(this.doc);
      if (!run.message || run.message !== (tail.userId ?? tail.turnKey)) return;
      if (queue.anchor && queue.anchor !== tail.turnKey || target2?.queue.anchor && target2.queue.anchor !== tail.turnKey)
        return;
      this.pendingHome = null;
      if (pending.resume && queue.paused === SWITCHED) queue.paused = "";
      if (target2?.queue.items.length) {
        if (!queue.items.length) session.queue = target2.queue;
        else {
          for (const item of target2.queue.items) queue.add(item.text, queue.anchor);
          queue.paused ||= target2.queue.paused;
        }
      }
      this.entries.set(key2, session);
      this.entries.delete(pending.key);
    }
    current(view) {
      const id = activeConversation(this.doc);
      const owner = this.owner();
      const key2 = `${owner}#${id ?? `home:${this.doc.location.pathname}`}`;
      const previous = this.entries.get(this.currentKey);
      if (key2 !== this.currentKey) this.pendingHome = null;
      if (key2 !== this.currentKey && previous) {
        const canMigrate = this.currentHome && owner === this.currentOwner && id && !this.entries.has(key2);
        if (canMigrate && previous.run.conversation === id) {
          this.entries.set(key2, previous);
          this.entries.delete(this.currentKey);
        } else {
          if (canMigrate && !previous.run.conversation && previous.run.message) {
            this.pendingHome = {
              key: this.currentKey,
              session: previous,
              resume: !previous.queue.paused
            };
          }
          if (previous.queue.items.length) previous.queue.pause(SWITCHED);
          else if (this.currentHome || !previous.run.requestId) this.entries.delete(this.currentKey);
        }
      }
      if (id) this.claimHome(key2, id, view);
      this.currentKey = key2;
      this.currentOwner = owner;
      this.currentHome = !id;
      const session = this.session(key2);
      const { run, queue } = session;
      if (id && run.conversation && run.conversation !== id && queue.items.length)
        queue.pause(SWITCHED);
      if (!queue.items.length && view?.nativeReply === "responding" && view.turnKey && run.turn && view.turnKey !== run.turn && (run.ended || run.failed || run.stopped))
        session.run = new Generation();
      return session;
    }
    observe(event, view) {
      if (event.kind === "prepare" || event.mode === "live") return;
      const current2 = this.current(view);
      const id = activeConversation(this.doc);
      let session = this.requests.get(event.requestId);
      if (event.phase === "dispatch") {
        const target2 = event.conversationId && id && event.conversationId !== id ? `${this.currentOwner}#${event.conversationId}` : null;
        session = target2 ? event.kind === "send" ? this.session(target2) : this.entries.get(target2) : current2;
        if (!session) return;
        this.requests.set(event.requestId, session);
        if (this.requests.size > 64) {
          const first = this.requests.keys().next().value;
          if (first) this.requests.delete(first);
        }
      }
      if (!session) return;
      session.run.observe(event, session === current2 ? view : void 0);
      session.queue.observe(event);
      if (event.kind === "stop" && event.phase === "dispatch" && session.queue.items.length) {
        session.queue.paused = tr("已请求停止，队列暂缓。");
      }
      if (event.phase === "stream-end" || event.phase === "stream-error" || event.phase === "network-error") {
        this.requests.delete(event.requestId);
      }
    }
  };

  // features/sending/controller.ts
  var SendingController = class {
    ctx;
    sessions;
    guard;
    runner;
    panel;
    timer = null;
    checking = false;
    recheck = null;
    lastPath = "";
    pendingAt = /* @__PURE__ */ new WeakMap();
    constructor(ctx) {
      this.ctx = ctx;
      this.sessions = sessionsFor(ctx.doc);
      onQueueInput(ctx, this.handleInput);
      this.guard = new ProGuard(
        ctx,
        () => this.sessions.current().run.running,
        () => {
          const session = this.sessions.current();
          session.run.stopped = true;
          if (session.queue.items.length) session.queue.paused = tr("已请求停止，请核对后继续。");
          this.schedule();
        }
      );
      this.runner = new QueueRunner(ctx, () => this.sessions.current(), this.schedule, this.guard);
      this.panel = new QueuePanel(ctx, {
        current: (queue) => !ctx.signal.aborted && inTextChat(ctx.doc) && this.sessions.current().queue === queue,
        changed: this.schedule,
        send: () => this.manual(),
        enqueue: (event) => this.handleInput(event, "enqueue")
      });
      this.listen();
      ctx.onCleanup(ctx.settings.watch("sending.queueEnabled", () => this.schedule()));
      ctx.onCleanup(() => this.sessions.suspend());
      ctx.diagnose(
        tr("回复完成"),
        null,
        tr("发出一条消息并等它回复完后可检验 · site/sending/completion.ts")
      );
      this.schedule();
    }
    listen() {
      const { ctx } = this;
      const options = { signal: ctx.signal };
      const wake = () => {
        if (this.checking || this.lastPath !== ctx.win.location.pathname) this.schedule();
      };
      const observer = new ctx.win.MutationObserver(wake);
      observer.observe(ctx.doc, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: [
          "data-talvt-turn-state",
          "data-turn-key",
          "data-app-shell-active-page",
          "disabled",
          "aria-label",
          "src"
        ]
      });
      for (const name of ["popstate", "hashchange", "pageshow", "online"])
        ctx.win.addEventListener(name, this.schedule, options);
      for (const name of ["input", "paste", "drop", "compositionend"])
        ctx.doc.addEventListener(name, this.schedule, { ...options, capture: true });
      for (const name of ["focusin", "focusout", "visibilitychange", "load"])
        ctx.doc.addEventListener(name, wake, { ...options, capture: true });
      observeTurnRequests(
        ctx.win,
        ctx.signal,
        (event) => {
          if (event.kind === "prepare" || event.internalContinuation) return;
          const state = readSendState(ctx.doc);
          this.sessions.observe(event, state);
          if (event.origin === "message-edit") {
            this.schedule();
            return;
          }
          if (event.phase === "dispatch" && (event.kind === "send" || event.kind === "steer" || event.kind === "stop")) {
            this.guard.dispatched(event.kind, event.requestId);
          }
          if (["send", "steer", "stop"].includes(event.kind) && (event.phase === "response" || event.phase === "network-error")) {
            this.guard.settled(event.kind, false, event.requestId);
          }
          this.checking = true;
          this.schedule();
        },
        (error) => ctx.report(tr("官网发送状态"), error),
        {
          blocked: (event, reason) => {
            if (event.origin === "message-edit" || event.internalContinuation) return;
            if (event.kind !== "send" && event.kind !== "steer" && event.kind !== "stop") return;
            if (event.conversationId && event.conversationId !== activeConversation(ctx.doc)) return;
            this.guard.settled(event.kind, true);
            this.sessions.current().queue.blocked(event, reason);
            this.schedule();
          }
        }
      );
      ctx.onCleanup(() => {
        observer.disconnect();
        if (this.timer !== null) ctx.win.clearTimeout(this.timer);
        if (this.recheck !== null) ctx.win.clearTimeout(this.recheck);
      });
    }
    schedule = () => {
      if (this.timer !== null || this.ctx.signal.aborted) return;
      this.timer = this.ctx.win.setTimeout(() => {
        this.timer = null;
        try {
          this.refresh();
        } catch (error) {
          this.ctx.report(tr("消息队列"), String(error));
        }
      }, 32);
    };
    refresh() {
      const { doc } = this.ctx;
      if (this.recheck !== null) this.ctx.win.clearTimeout(this.recheck);
      this.recheck = null;
      this.lastPath = this.ctx.win.location.pathname;
      if (!inTextChat(doc)) {
        this.panel.hide();
        this.checking = false;
        return;
      }
      const state = readSendState(doc);
      const session = this.sessions.current(state);
      const { queue, run } = session;
      run.sample(state);
      if (queue.items.length && !queue.anchor && run.turn && state.turnKey === run.turn)
        queue.anchor = run.turn;
      if (queue.attempt?.clicked) this.trackReceipt(session);
      this.checking = this.sessions.awaitingQueue || this.panel.hasUndo(queue) || !!queue.items.length || !!run.requestId && !run.turn && !run.stopped && !run.failed && !run.ended;
      if (this.sessions.awaitingQueue || queue.items.length && !queue.paused && !queue.editing)
        this.recheck = this.ctx.win.setTimeout(this.schedule, 1e3);
      const offer = this.ctx.settings.get("sending.queueEnabled", true) && !queue.attempt && !queue.editing && (!!queue.items.length || run.activeForInput(state)) && !!plainDraft(doc)?.trim();
      if (!queue.items.length) {
        this.panel.show(queue, { status: tr("本轮回复后发送"), action: "wait" }, offer);
        this.checking ||= offer;
        return;
      }
      const next = delivery(this.ctx, session, state, this.guard.confirming);
      this.panel.show(queue, next, offer);
      if (next.action === "ready") void this.runner.send(session, "send", true);
    }
    trackReceipt(session) {
      const { queue } = session;
      const attempt = queue.attempt;
      if (!attempt) return;
      if (attempt.accepted && queue.acknowledge(readSendState(this.ctx.doc, { includeUserText: true })))
        return;
      if (!this.pendingAt.has(attempt)) {
        this.pendingAt.set(attempt, Date.now());
        const timer2 = this.ctx.win.setTimeout(() => {
          this.ctx.signal.removeEventListener("abort", cleanup);
          this.schedule();
        }, 16e3);
        const cleanup = () => this.ctx.win.clearTimeout(timer2);
        this.ctx.signal.addEventListener("abort", cleanup, { once: true });
      } else if (Date.now() - (this.pendingAt.get(attempt) ?? Date.now()) > 15e3 && !attempt.problem) {
        attempt.problem = tr("请核对消息是否已发出");
      }
    }
    manual() {
      const { doc } = this.ctx;
      const state = readSendState(doc);
      const session = this.sessions.current(state);
      const { queue } = session;
      if (!queue.items.length) return;
      const next = delivery(this.ctx, session, state, this.guard.confirming);
      if (next.action === "wait") {
        this.ctx.notify(next.status);
        return;
      }
      queue.paused = "";
      queue.anchor = state.turnKey;
      void this.runner.send(session, "send");
      this.schedule();
    }
    handleInput = (event, intent) => {
      const { ctx } = this;
      if (event.defaultPrevented || !ctx.settings.get("sending.queueEnabled", true) || !inTextChat(ctx.doc))
        return;
      const state = readSendState(ctx.doc);
      const session = this.sessions.current(state);
      session.run.sample(state);
      const busy = session.run.activeForInput(state);
      const queued = session.queue.items.length > 0;
      if (intent === "enqueue" || "key" in event && busy && intent === "submit") {
        if (!busy && !queued) return;
        if (!("key" in event) && session.queue.attempt) return;
        const draft2 = plainDraft(ctx.doc);
        if (intent === "enqueue" && !draft2?.trim()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if ("repeat" in event && event.repeat) return;
        if (draft2?.trim()) this.enqueue(session, state, draft2);
        else if (draft2 === null) ctx.notify(tr("队列只接收纯文本，这份草稿和附件保留在输入框。"));
        this.schedule();
        return;
      }
      const force = intent === "steer";
      if ("key" in event && this.runner.pendingKey(event, session, force)) return;
      if (event.type === "click" && busy && (!queued || session.queue.paused) && !session.queue.attempt && availableComposerSubmission(ctx.doc))
        return;
      if (!busy && (!queued || session.queue.paused)) return;
      if (force && !busy) return;
      const draft = plainDraft(ctx.doc);
      if (event.type === "click" && (session.queue.attempt || !draft?.trim())) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if ("repeat" in event && event.repeat) return;
      if (force) this.steer(session, draft);
      else if (draft?.trim()) this.enqueue(session, state, draft);
      else if (draft === null) ctx.notify(tr("队列只接收纯文本，这份草稿和附件保留在输入框。"));
      else if (!busy && queued) this.manual();
      this.schedule();
    };
    enqueue(session, state, draft) {
      const { doc } = this.ctx;
      const queue = session.queue;
      if (queue.attempt?.item.text === draft) {
        this.ctx.notify(tr("官网尚未确认这条队首，请先核对队列。"));
        return;
      }
      const clean = replaceDraft(doc, draft, "");
      if (!clean && plainDraft(doc) === draft) {
        this.ctx.notify(tr("官网未清空草稿，本次尚未入队。"));
        return;
      }
      queue.add(draft, queue.items.length ? queue.anchor : session.run.anchorForQueue(state));
      if (!clean) queue.paused = tr("原始文字已留在队列，请核对输入框后继续。");
    }
    steer(session, draft) {
      const { ctx } = this;
      if (draft?.trim() || draft === null) {
        const button2 = actionButton(ctx.doc, "steer");
        if (button2) button2.click();
        else ctx.notify(tr("官网当前没有明确的插话入口，草稿已保留。"));
      } else if (session.queue.items.length && !session.queue.attempt && !session.queue.editing) {
        session.queue.paused = "";
        void this.runner.send(session, "steer");
      } else ctx.notify(tr("输入草稿或先加入一条待发消息。"));
    }
  };

  // features/sending/index.ts
  var sending = {
    id: "sending",
    name: tr("消息队列与 Pro 确认"),
    description: tr(
      "回复时按 ⌘Enter 排队，回复完成后依次发送。高档位发送、停止前核对，取消时保留草稿。"
    ),
    fields: [
      { kind: "boolean", key: "sending.confirmPro", label: tr("Pro 操作确认"), defaultValue: true },
      { kind: "boolean", key: "sending.queueEnabled", label: tr("启用消息队列"), defaultValue: true },
      { kind: "shortcut", key: ADD, label: tr("发送或忙时排队"), defaultValue: "Meta+Enter" },
      { kind: "shortcut", key: IMMEDIATE, label: tr("立即插话"), defaultValue: "Shift+Meta+Enter" }
    ],
    start(ctx) {
      ctx.onCleanup(
        watchKeyboardAccount(
          ctx.doc,
          {
            capture: captureActiveIdentity,
            read: readActiveScope,
            watch: watchActiveScope
          },
          {
            changed() {
            },
            error: (error) => ctx.report(tr("快捷键账户"), String(error))
          }
        )
      );
      new SendingController(ctx);
    }
  };
  var sending_default = sending;

  // site/tools/messages.ts
  var MESSAGE_BODY = [ASSISTANT_BODY_SELECTOR, USER_BUBBLE_SELECTOR, DOT_BODY_SELECTOR].join(
    ","
  );
  var LINKS = "a[href]";
  var POPUP = '[role="tooltip"],[role="menu"],[role="dialog"],[data-radix-popper-content-wrapper],[data-floating-ui-portal]';
  var MENU = '[role="menu"][data-radix-menu-content]';
  var CODE_OR_EDITOR = 'pre,code,textarea,input,[contenteditable="true"]';
  var MORE = /^(?:More actions|更多操作)$/iu;
  var COPY = /^(?:Copy(?: message| response)?|复制(?:消息|回复)?)$/iu;
  function elementOf(node) {
    if (!node || !("nodeType" in node)) return null;
    return node.nodeType === 1 ? node : node.parentElement;
  }
  function messageLink(el) {
    return el.localName === "a" && !!el.closest(MESSAGE_BODY) && !el.closest(CODE_OR_EDITOR);
  }
  function readingLink(el) {
    if (el.localName !== "a" || el.closest(CODE_OR_EDITOR)) return false;
    const anchor = el;
    return messageLink(anchor) || /^https?:$/u.test(anchor.protocol) && anchor.origin !== el.ownerDocument.location.origin;
  }
  function ownerTurn(el) {
    return el.closest(TURN_SELECTOR);
  }
  function wholeMessageCopy(target2) {
    const button2 = elementOf(target2)?.closest("button");
    if (!button2 || !ownerTurn(button2) || button2.closest(CODE_OR_EDITOR) || button2.closest(MESSAGE_BODY))
      return false;
    return COPY.test(button2.getAttribute("aria-label") ?? "");
  }
  function popupCopyLink(target2, recentHref) {
    const element2 = elementOf(target2);
    if (!element2 || element2.closest(CODE_OR_EDITOR + "," + COMPOSER_SELECTOR)) return null;
    const button2 = element2.closest(
      'button,[role="button"],[role="menuitem"],[tabindex][aria-label],[tabindex][aria-describedby]'
    );
    if (!button2) {
      return recentHref && !ownerTurn(element2) && !element2.closest("nav,header,footer,[data-toolbox-ui]") ? { expectedHref: recentHref } : null;
    }
    const popup = button2.closest(POPUP);
    const hints = [
      button2.getAttribute("aria-label"),
      button2.getAttribute("title"),
      button2.textContent
    ];
    for (const id of (button2.getAttribute("aria-describedby") ?? "").split(/\s+/u))
      if (id) hints.push(button2.ownerDocument.getElementById(id)?.textContent ?? null);
    const names = hints.map((s) => s?.trim() ?? "").filter(Boolean);
    if (names.some(
      (s) => /^(?:Copy (?:the )?(?:link|URL)(?: address)?|复制(?:链接|网址|链接地址))$/iu.test(s)
    ))
      return {};
    const generic = names.some((s) => /^(?:Copy(?: to clipboard)?|复制(?:到剪贴板)?)$/iu.test(s));
    if (names.length && !generic) return null;
    for (let row = button2.parentElement, level = 0; row && level < 5; row = row.parentElement, level++) {
      if (row.matches("body,html,main,nav,form," + TURN_SELECTOR + "," + MESSAGE_BODY) || row.querySelector("pre,main,nav,form," + TURN_SELECTOR))
        break;
      const links = new Set(
        [...row.querySelectorAll(LINKS)].filter(
          (a) => /^https?:$/u.test(a.protocol) && a.origin !== a.ownerDocument.location.origin
        ).map((a) => a.href)
      );
      if (links.size === 1) return { expectedHref: [...links][0] };
      if (links.size > 1 || row === popup || row.matches('[role="main"],[role="region"]')) break;
    }
    return (generic || !names.length) && recentHref && !ownerTurn(button2) ? { expectedHref: recentHref } : null;
  }
  function replyMenuTurn(menu) {
    if (!menu.matches(MENU)) return null;
    const id = menu.getAttribute("aria-labelledby");
    const trigger = id ? menu.ownerDocument.getElementById(id) : null;
    return trigger && MORE.test(trigger.getAttribute("aria-label") ?? "") ? ownerTurn(trigger) : null;
  }
  function moreReplyButtons(turn) {
    return [...turn.querySelectorAll('button[aria-haspopup="menu"]')].filter(
      (button2) => ownerTurn(button2) === turn && MORE.test(button2.getAttribute("aria-label") ?? "") && !button2.closest(MESSAGE_BODY + "," + CODE_OR_EDITOR)
    );
  }
  function menuReplyId(menu, turn) {
    const id = menu.getAttribute("aria-labelledby");
    const button2 = id ? menu.ownerDocument.getElementById(id) : null;
    if (!button2 || ownerTurn(button2) !== turn) return null;
    return replyIdAtButton(button2);
  }
  function replyIdAtButton(button2) {
    for (const props of committedProps(button2)) {
      if (Object.hasOwn(props, "data-turn-key")) break;
      const messageId = machineId(object(props.assistantItem)?.messageId);
      if (messageId) return messageId;
    }
    return null;
  }

  // features/site-tools/tracking-parameters.ts
  var AMPERSAND = /&(?:amp;)*(?:amp;|#0*38;|#x0*26;)/giu;
  var ASCII_ESCAPE = /%([0-7][\da-f])/giu;
  var ascii = (value) => String.fromCharCode(parseInt(value.slice(1), 16));
  var absolute = /^(?:https?:)?\/\//iu;
  var relative = /^(?:\/|\.{1,2}\/|\?|#|(?![a-z][\w+.-]*:)[\w./%~-]+[?#])/iu;
  var destination2 = /^(?:url|u|uri|link|href|target|dest(?:ination)?|redirect(?:_?(?:to|url|uri))?|return_?(?:to|url)|continue|next|uddg|adurl|imgurl)$/iu;
  var redirectPath = /\/(?:url|redirect|out|away|link)\/?$/iu;
  var isDestination = (key2, path) => destination2.test(key2) || key2 === "q" && redirectPath.test(path);
  function slice(view, start3, end) {
    return { text: view.text.slice(start3, end), offset: (i) => view.offset(start3 + i) };
  }
  function decode(view, pattern, unit) {
    const parts = [];
    const offsets = [];
    let next = 0;
    const keep = (end) => {
      parts.push(view.text.slice(next, end));
      for (let i = next; i < end; i++) offsets.push(view.offset(i));
    };
    for (const match of view.text.matchAll(pattern)) {
      keep(match.index);
      parts.push(unit(match[0]));
      offsets.push(view.offset(match.index));
      next = match.index + match[0].length;
    }
    if (!next) return view;
    keep(view.text.length);
    offsets.push(view.offset(view.text.length));
    return { text: parts.join(""), offset: (i) => offsets[i] };
  }
  function keyName(raw) {
    let key2 = raw;
    for (let i = 0; i < 4 && key2.includes("%"); i++) {
      const next = key2.replace(ASCII_ESCAPE, ascii);
      if (next === key2) break;
      key2 = next;
    }
    return key2;
  }
  function target(value, cuts, depth) {
    let view = value;
    for (let i = 0; i < 4 && !absolute.test(view.text) && !relative.test(view.text); i++) {
      const next = decode(view, ASCII_ESCAPE, ascii);
      if (next === view) return;
      view = next;
    }
    inspect(view, cuts, depth);
  }
  function query(view, marker, begin, end, route, cuts, depth) {
    const tracking = [];
    let firstKept = -1;
    let hasValue = false;
    for (let start3 = begin; start3 <= end; ) {
      const amp = view.text.indexOf("&", start3);
      const stop = amp < 0 || amp > end ? end : amp;
      const pair = view.text.slice(start3, stop);
      const eq = pair.indexOf("=");
      const key2 = keyName(eq < 0 ? pair : pair.slice(0, eq));
      if (/^utm_/iu.test(key2)) tracking.push({ start: start3, end: stop });
      else {
        if (firstKept < 0) firstKept = start3;
        if (pair) hasValue = true;
        if (depth < 4 && eq >= 0 && isDestination(key2, route))
          target(slice(view, start3 + eq + 1, stop), cuts, depth + 1);
      }
      if (stop === end) break;
      start3 = stop + 1;
    }
    if (!tracking.length) return;
    const remove = (start3, stop) => cuts.push({ start: view.offset(start3), end: view.offset(stop) });
    if (!hasValue) {
      remove(marker, end);
      return;
    }
    if (firstKept > begin) remove(begin, firstKept);
    for (const part of tracking) {
      if (part.start > firstKept) remove(part.start - 1, part.end);
    }
  }
  function inspect(input2, cuts, depth) {
    if (!absolute.test(input2.text) && !relative.test(input2.text)) return;
    const view = decode(input2, AMPERSAND, () => "&");
    const url = URL.parse(view.text, "https://chatgpt.com/");
    if (!url || !/^https?:$/u.test(url.protocol)) return;
    const hash = view.text.indexOf("#");
    const end = hash < 0 ? view.text.length : hash;
    const question = view.text.indexOf("?");
    if (question >= 0 && question < end)
      query(view, question, question + 1, end, url.pathname, cuts, depth);
    if (hash < 0) return;
    const fragment = view.text.slice(hash + 1);
    if (fragment.startsWith(":~:")) return;
    const inner = fragment.indexOf("?");
    const section = view.text.indexOf("#", hash + 1);
    const fragmentEnd = section < 0 ? view.text.length : section;
    if (inner >= 0) {
      if (/^(?:!?\/|\?)/u.test(fragment) || /(?:^|&)utm_source=chatgpt(?:\.com)?(?:&|$)/iu.test(fragment.slice(inner + 1))) {
        const mark = hash + 1 + inner;
        if (mark < fragmentEnd)
          query(view, inner === 0 ? hash : mark, mark + 1, fragmentEnd, url.pathname, cuts, depth);
      }
    } else if (/^(?:[\w%.-]+=|utm_)/iu.test(fragment))
      query(view, hash, hash + 1, fragmentEnd, url.pathname, cuts, depth);
  }
  function trackingCuts(source) {
    if (!/(?:utm|%[\da-f]{2})/iu.test(source)) return [];
    const cuts = [];
    const start3 = source.length - source.trimStart().length;
    inspect({ text: source.trim(), offset: (i) => start3 + i }, cuts, 0);
    return cuts.sort((a, b) => a.start - b.start);
  }
  function cleanUrl(source) {
    const cuts = trackingCuts(source);
    if (!cuts.length) return source;
    const parts = [];
    let from = 0;
    for (const cut of cuts) {
      parts.push(source.slice(from, cut.start));
      from = cut.end;
    }
    return parts.join("") + source.slice(from);
  }
  function matchesPreviewUrl(value, expected) {
    if (!absolute.test(value.trim())) return false;
    const reference = URL.parse(cleanUrl(expected));
    if (!reference) return false;
    const given = URL.parse(cleanUrl(value.trim()), reference);
    if (!given || !/^https?:$/u.test(given.protocol)) return false;
    if (given.href === reference.href) return true;
    const paths = (url) => {
      const found = /* @__PURE__ */ new Set([url.href]);
      for (const href of found) {
        const current2 = new URL(href);
        for (const [key2, val] of current2.searchParams) {
          if (!isDestination(keyName(key2), current2.pathname)) continue;
          let next = val;
          for (let i = 0; i < 3 && !absolute.test(next) && !relative.test(next); i++) {
            const decoded = next.replace(ASCII_ESCAPE, ascii);
            if (decoded === next) break;
            next = decoded;
          }
          if (!absolute.test(next) && !relative.test(next)) continue;
          const target2 = URL.parse(cleanUrl(next), current2);
          if (target2 && /^https?:$/u.test(target2.protocol)) found.add(target2.href);
          if (found.size >= 12) return found;
        }
      }
      return found;
    };
    const potential = paths(reference);
    return [...paths(given)].some((path) => potential.has(path));
  }

  // features/site-tools/clean-urls.ts
  var startOfUrl = /(\]\([ \t]*<?|^ {0,3}\[[^\]\n]+\]:[ \t]*<?)(?=(?:https?:\/\/|\/|\.{1,2}\/|[?#]|[\w./%~-]+[?#]))|https?:\/\/|(?<![\w:/])\/\/(?=[^\s/])|(?<![\w@./:-])((?:[a-z0-9-]+\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+))(?=\/)/gimu;
  var boundary = /[\s<>"\x60|，。；！？、：「」『』【】《》（）［］｛｝“”‘’]/u;
  var close = { "(": ")", "[": "]", "{": "}" };
  function urlEnd(text, from, markup) {
    const stack = [];
    let i = from;
    while (i < text.length) {
      const ch = text[i];
      if (markup ? /[\s<>]/u.test(ch) : boundary.test(ch) || text.startsWith("**", i)) break;
      if (!markup && ch === "'" && !/[\p{L}\p{N}]/u.test(text[i + 1] ?? "")) break;
      if (ch === "\\" && /[()[\]]/u.test(text[i + 1] ?? "")) {
        i += 2;
        continue;
      }
      if (close[ch]) stack.push(close[ch]);
      else if (")]}".includes(ch) && stack.pop() !== ch) break;
      if ((ch === "," || ch === ";") && /^https?:\/\//iu.test(text.slice(i + 1, i + 9))) break;
      i++;
    }
    while (!markup && i > from && /[.,!?:;…]/u.test(text[i - 1])) i--;
    return i;
  }
  function cleanProse(text) {
    const start3 = new RegExp(startOfUrl);
    const parts = [];
    let from = 0;
    for (let match = start3.exec(text); match; match = start3.exec(text)) {
      const begin = match.index + (match[1]?.length ?? 0);
      const end = urlEnd(text, begin, !!match[1] || text[begin - 1] === "<");
      if (end <= begin) continue;
      const prefix2 = match[2] ? "https://" : "";
      parts.push(
        text.slice(from, begin),
        cleanUrl(prefix2 + text.slice(begin, end)).slice(prefix2.length)
      );
      from = end;
      start3.lastIndex = end;
    }
    return parts.join("") + text.slice(from);
  }
  function cleanOutsideCode(text) {
    const spans = text.split(/(\x60+)/u);
    let result = "";
    for (let i = 0; i < spans.length; i++) {
      const part = spans[i];
      if (!part.startsWith("`")) {
        result += cleanProse(part);
        continue;
      }
      const next = spans.indexOf(part, i + 1);
      if (next < 0) result += part;
      else {
        result += spans.slice(i, next + 1).join("");
        i = next;
      }
    }
    return result;
  }
  function cleanMessageText(text) {
    if (!/(?:utm|%[\da-f]{2})/iu.test(text)) return text;
    let fence = "";
    const result = [];
    let prose = "";
    for (const line2 of text.match(/[^\r\n]*(?:\r\n|\r|\n|$)/gu) ?? []) {
      if (!line2) continue;
      const quoted = line2.replace(/^(?: {0,3}>[ \t]?)+/u, "");
      const mark = /^ {0,3}(\x60{3,}|~{3,})/u.exec(quoted)?.[1] ?? "";
      if (!fence && !mark && !/^(?: {4}|\t)/u.test(quoted)) {
        prose += line2;
        continue;
      }
      if (prose) result.push(cleanOutsideCode(prose));
      prose = "";
      result.push(line2);
      if (!fence) fence = mark;
      else if (mark[0] === fence[0] && mark.length >= fence.length && quoted.trim() === mark)
        fence = "";
    }
    return result.join("") + cleanOutsideCode(prose);
  }

  // features/site-tools/observe.ts
  function onElements(ctx, selector, visit, attributes = [], watchContents = false) {
    const scan = (node) => {
      if (node.nodeType === 1 && node.matches(selector)) visit(node);
      for (const el of node.querySelectorAll(selector)) visit(el);
    };
    const observer = new ctx.win.MutationObserver((records2) => {
      for (const record of records2) {
        if (record.type === "attributes") {
          const el = record.target;
          if (el.matches(selector)) visit(el);
        } else {
          if (watchContents) {
            const parent = record.target.nodeType === 1 ? record.target : record.target.parentElement;
            const owner = parent?.closest(selector);
            if (owner) visit(owner);
          }
          for (const added of record.addedNodes) if (added.nodeType === 1) scan(added);
        }
      }
    });
    observer.observe(ctx.doc, {
      childList: true,
      subtree: true,
      characterData: watchContents,
      ...attributes.length ? { attributes: true, attributeFilter: attributes } : {}
    });
    ctx.onCleanup(() => observer.disconnect());
    scan(ctx.doc);
  }
  function style(ctx, css) {
    const sheet = ctx.doc.createElement("style");
    sheet.textContent = css;
    const mount = ctx.doc.head ?? ctx.doc.documentElement;
    if (mount) mount.append(sheet);
    else {
      const ready = new ctx.win.MutationObserver(() => {
        const root = ctx.doc.head ?? ctx.doc.documentElement;
        if (!root) return;
        ready.disconnect();
        root.append(sheet);
      });
      ready.observe(ctx.doc, { childList: true });
      ctx.onCleanup(() => ready.disconnect());
    }
    ctx.onCleanup(() => sheet.remove());
  }

  // features/site-tools/link-labels.ts
  function cleanLinkAttributes(anchor, write) {
    for (const name of ["href", "title", "aria-label"]) {
      const before = anchor.getAttribute(name);
      if (!before) continue;
      const after = cleanUrl(before);
      if (after !== before) write(name, before, after);
    }
  }
  function cleanAnchorLabel(anchor, write) {
    const label4 = anchor.textContent ?? "";
    if (!/(?:utm|%[\da-f]{2})/iu.test(label4) || anchor.querySelector(CODE_OR_EDITOR)) return;
    const raw = label4.trim();
    if (/\s/u.test(raw)) return;
    let prefix2 = "";
    if (!/^(?:https?:)?\/\//iu.test(raw)) {
      const href = URL.parse(anchor.getAttribute("href") ?? "", anchor.ownerDocument.baseURI);
      if (!href?.host || !raw.toLowerCase().startsWith(href.host.toLowerCase() + "/")) return;
      prefix2 = href.protocol + "//";
    }
    const cuts = trackingCuts(prefix2 + raw);
    if (!cuts.length) return;
    const walker2 = anchor.ownerDocument.createTreeWalker(anchor, 4);
    let position = prefix2.length - label4.indexOf(raw);
    for (let node = walker2.nextNode(); node; node = walker2.nextNode()) {
      const old = node.data;
      const end = position + old.length;
      let next = old;
      for (let i = cuts.length - 1; i >= 0; i--) {
        const cut = cuts[i];
        if (cut.end <= position || cut.start >= end) continue;
        next = next.slice(0, Math.max(0, cut.start - position)) + next.slice(cut.end - position);
      }
      if (next !== old) write(node, next);
      position = end;
    }
  }
  function watchReadingLinks(ctx) {
    const attributes = /* @__PURE__ */ new WeakMap();
    const texts = /* @__PURE__ */ new WeakMap();
    const update = (anchor) => {
      if (!readingLink(anchor)) return;
      cleanLinkAttributes(anchor, (name, before, after) => {
        const saved2 = attributes.get(anchor) ?? /* @__PURE__ */ new Map();
        saved2.set(name, { before, after });
        attributes.set(anchor, saved2);
        anchor.setAttribute(name, after);
      });
      cleanAnchorLabel(anchor, (node, after) => {
        texts.set(node, { before: node.data, after });
        node.data = after;
      });
    };
    onElements(ctx, LINKS, update, ["href", "aria-label", "title"], true);
    ctx.onCleanup(() => {
      for (const anchor of ctx.doc.querySelectorAll(LINKS)) {
        for (const [name, change] of attributes.get(anchor) ?? []) {
          if (anchor.getAttribute(name) === change.after) anchor.setAttribute(name, change.before);
        }
        const walker2 = ctx.doc.createTreeWalker(anchor, 4);
        for (let node = walker2.nextNode(); node; node = walker2.nextNode()) {
          const change = texts.get(node);
          if (change && node.data === change.after) node.data = change.before;
        }
      }
    });
    return update;
  }

  // features/site-tools/clipboard.ts
  function cleanHtmlContent(doc, root) {
    let changed = false;
    for (const node of root.querySelectorAll(LINKS)) {
      if (node.closest(CODE_OR_EDITOR)) continue;
      cleanLinkAttributes(node, (name, _old, next) => {
        node.setAttribute(name, next);
        changed = true;
      });
      cleanAnchorLabel(node, (part, next) => {
        part.data = next;
        changed = true;
      });
    }
    const walker2 = doc.createTreeWalker(root, 4);
    for (let node = walker2.nextNode(); node; node = walker2.nextNode()) {
      if (node.parentElement?.closest(CODE_OR_EDITOR)) continue;
      const old = node.nodeValue ?? "";
      const next = cleanMessageText(old);
      if (old !== next) {
        node.nodeValue = next;
        changed = true;
      }
    }
    return changed;
  }
  function cleanHtml(doc, html, expectedHref) {
    const template = doc.createElement("template");
    try {
      template.innerHTML = html;
    } catch {
      return html;
    }
    if (expectedHref && !matchesPreviewUrl(template.content.textContent ?? "", expectedHref) && ![...template.content.querySelectorAll(LINKS)].some(
      (link) => matchesPreviewUrl(link.getAttribute("href") ?? "", expectedHref)
    ))
      return html;
    return cleanHtmlContent(doc, template.content) ? template.innerHTML : html;
  }
  function cleanCopiedText(value, action2) {
    if (action2.expectedHref && !matchesPreviewUrl(value, action2.expectedHref)) return value;
    if (action2.kind === "link") {
      const raw = value.trim();
      const next = cleanUrl(raw);
      if (next !== raw) return value.replace(raw, () => next);
    }
    return cleanMessageText(value);
  }
  function cleanUriList(value, action2) {
    return value.replace(
      /^[^\r\n]+/gmu,
      (line2) => line2.startsWith("#") ? line2 : cleanCopiedText(line2, action2)
    );
  }
  function copyWrites(ctx, pending, done) {
    const clipboard = ctx.win.navigator.clipboard;
    if (!clipboard) return;
    const writeText = clipboard.writeText;
    if (writeText) {
      replace(ctx, clipboard, "writeText", function(value) {
        const action2 = pending();
        if (!action2) return writeText.call(this, value);
        return writeText.call(this, cleanCopiedText(value, action2)).then(() => done(action2));
      });
    }
    const write = clipboard.write;
    if (!write || !ctx.win.ClipboardItem) return;
    replace(ctx, clipboard, "write", function(items) {
      const action2 = pending();
      if (!action2) return write.call(this, items);
      const transformed = items.map((item) => {
        const editable = (type) => ["text/plain", "text/html", "text/uri-list"].includes(type);
        if (!item.types.some(editable)) return item;
        const data = {};
        for (const type of item.types) {
          data[type] = item.getType(type).then(async (blob) => {
            if (!editable(type)) return blob;
            const original = await blob.text();
            const next = type === "text/html" ? cleanHtml(ctx.doc, original, action2.expectedHref) : type === "text/uri-list" ? cleanUriList(original, action2) : cleanCopiedText(original, action2);
            return next === original ? blob : new ctx.win.Blob([next], { type: blob.type || type });
          });
        }
        return new ctx.win.ClipboardItem(data, { presentationStyle: item.presentationStyle });
      });
      return write.call(this, transformed).then(() => done(action2));
    });
  }
  function replace(ctx, host, key2, method) {
    const prior = Object.getOwnPropertyDescriptor(host, key2);
    if (!Reflect.defineProperty(host, key2, { configurable: true, writable: true, value: method })) {
      ctx.diagnose(
        tr("消息复制与打开"),
        false,
        tr("浏览器限制了 {0} 的替换，普通链接仍按官网处理", String(key2))
      );
      return;
    }
    ctx.onCleanup(() => {
      if (host[key2] !== method) return;
      if (prior) Reflect.defineProperty(host, key2, prior);
      else Reflect.deleteProperty(host, key2);
    });
  }

  // features/site-tools/clean-links.ts
  function selectionCopy(ctx) {
    const { doc, win: win2, signal } = ctx;
    doc.addEventListener(
      "copy",
      (event) => {
        const selected = win2.getSelection();
        if (event.defaultPrevented || !event.clipboardData || !selected?.rangeCount || selected.isCollapsed)
          return;
        const range = selected.getRangeAt(0);
        const first = elementOf(range.startContainer);
        const last = elementOf(range.endContainer);
        if (!first?.closest(MESSAGE_BODY) || !last?.closest(MESSAGE_BODY) || first.closest(CODE_OR_EDITOR) && first.closest(CODE_OR_EDITOR) === last.closest(CODE_OR_EDITOR))
          return;
        const box = doc.createElement("div");
        box.append(range.cloneContents());
        const original = selected.toString();
        const plain = cleanSelectedText(original, box);
        const changedHtml = cleanHtmlContent(doc, box);
        if (plain === original && !changedHtml) return;
        event.clipboardData.setData("text/plain", plain);
        event.clipboardData.setData("text/html", box.innerHTML);
        event.preventDefault();
      },
      { signal }
    );
  }
  function cleanSelectedText(original, box) {
    let cursor = 0;
    let result = "";
    for (const el of box.querySelectorAll(CODE_OR_EDITOR)) {
      if (el.parentElement?.closest(CODE_OR_EDITOR)) continue;
      const literal = el.textContent ?? "";
      if (!literal) continue;
      const at = original.indexOf(literal, cursor);
      if (at < 0) return original;
      result += cleanMessageText(original.slice(cursor, at)) + literal;
      cursor = at + literal.length;
    }
    return result + cleanMessageText(original.slice(cursor));
  }
  function copyActions(ctx) {
    const { doc, signal } = ctx;
    let recentHref = null;
    let ticket = null;
    const arm = (e) => {
      const link = popupCopyLink(e.target, recentHref);
      ticket = link ? { kind: "link", ...link } : wholeMessageCopy(e.target) ? { kind: "message" } : null;
    };
    const options = { capture: true, signal };
    for (const name of ["pointerover", "focusin"])
      doc.addEventListener(
        name,
        (e) => {
          const a = elementOf(e.target)?.closest("a[href]");
          if (a && readingLink(a)) recentHref = a.href;
        },
        options
      );
    for (const name of ["pointerdown", "click"]) doc.addEventListener(name, arm, options);
    doc.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Enter" || e.key === " ") arm(e);
        else ticket = null;
      },
      options
    );
    doc.addEventListener(
      "focusin",
      (e) => {
        if (elementOf(e.target)?.closest(COMPOSER_SELECTOR)) {
          ticket = null;
          recentHref = null;
        }
      },
      options
    );
    const pending = () => signal.aborted ? null : ticket;
    const done = (action2) => {
      if (ticket === action2) ticket = null;
    };
    copyWrites(ctx, pending, done);
    nativeCopy(ctx, pending, done);
  }
  function nativeCopy(ctx, pending, done) {
    const { win: win2, doc, signal } = ctx;
    win2.addEventListener(
      "copy",
      (e) => {
        const action2 = pending();
        if (!action2 || !e.clipboardData) return;
        const focused = doc.activeElement;
        let selected = "";
        if (focused instanceof win2.HTMLTextAreaElement || focused instanceof win2.HTMLInputElement && ["text", "url", "search"].includes(focused.type))
          selected = focused.value.slice(focused.selectionStart ?? 0, focused.selectionEnd ?? 0);
        const original = e.clipboardData.getData("text/plain") || selected || win2.getSelection()?.toString() || "";
        const next = cleanCopiedText(original, action2);
        const html = e.clipboardData.getData("text/html");
        const rich = html && cleanHtml(doc, html, action2.expectedHref);
        const urls = e.clipboardData.getData("text/uri-list");
        const list = urls && cleanUriList(urls, action2);
        if (next === original && html === rich && list === urls) return;
        if (original) e.clipboardData.setData("text/plain", next);
        if (rich) e.clipboardData.setData("text/html", rich);
        if (list) e.clipboardData.setData("text/uri-list", list);
        e.preventDefault();
        done(action2);
      },
      { signal }
    );
  }
  var cleanLinks = {
    id: "clean-links",
    name: tr("干净链接"),
    description: tr(
      "去掉回复和来源链接里的跟踪参数（如 utm_source=chatgpt.com），点开和复制都是干净的网址。"
    ),
    start(ctx) {
      const { win: win2, doc, signal } = ctx;
      const update = watchReadingLinks(ctx);
      const beforeLink = (e) => {
        const anchor = elementOf(e.target)?.closest("a[href]");
        if (anchor) update(anchor);
      };
      for (const name of ["pointerdown", "contextmenu", "click", "auxclick", "dragstart"])
        doc.addEventListener(name, beforeLink, { capture: true, signal });
      const anchors = win2.HTMLAnchorElement.prototype;
      const click = anchors.click;
      replace(ctx, anchors, "click", function() {
        if (signal.aborted || this.ownerDocument !== doc) return click.call(this);
        if (this.isConnected) update(this);
        else {
          const original = this.getAttribute("href") ?? "";
          const next = cleanUrl(original);
          if (next !== original) {
            this.setAttribute("href", next);
            try {
              return click.call(this);
            } finally {
              if (this.getAttribute("href") === next) this.setAttribute("href", original);
            }
          }
        }
        return click.call(this);
      });
      const open = win2.open;
      replace(ctx, win2, "open", function(url, target2, features3) {
        if (signal.aborted) return open.call(win2, url, target2, features3);
        const input2 = url === void 0 ? "" : String(url);
        const clean = cleanUrl(input2);
        return open.call(win2, clean === input2 ? url : clean, target2, features3);
      });
      copyActions(ctx);
      selectionCopy(ctx);
    }
  };
  var clean_links_default = cleanLinks;

  // features/site-tools/dots.css
  var dots_default = "/* 官网把头像放在一个占满宽度、内容居中的行里。改为靠左，弹窗仍由官网跟着头像定位。 */\ndiv:has(> div > [data-cgt-dot-dock]) {\n  justify-content: flex-start !important;\n}\ndiv:has(> [data-cgt-dot-dock='corner']) {\n  margin: -2px 0 0 -8px;\n  transform: scale(0.58);\n  transform-origin: 0 0;\n}\n[data-cgt-dot-busy] {\n  background: color-mix(in srgb, var(--cgt-accent) 17%, transparent) !important;\n  outline: 1px solid color-mix(in srgb, var(--cgt-accent) 58%, transparent);\n  border-radius: 999px;\n}\n@media (prefers-reduced-motion: no-preference) {\n  [data-cgt-dot-busy] :is(img, svg):first-child {\n    animation: cgt-dot-pulse 1.8s ease-in-out infinite;\n  }\n  @keyframes cgt-dot-pulse {\n    50% {\n      opacity: 0.67;\n    }\n  }\n}\n";

  // site/tools/dots.ts
  var DOT_PROFILE = "button[data-orbit-profile-trigger]";
  var COMPOSER_BODY = "[data-composer-body]";
  var FULL_SIZE_GUTTER = 80;
  var BUSY = /^(?:Thinking|Working|思考中|工作中|正在思考|正在工作)(?:\s*[.…]{1,3})?$/iu;
  function activeDotProfile(doc) {
    if (!isDots(doc)) return null;
    return [...activePage(doc).querySelectorAll(DOT_PROFILE)].find(
      (button2) => button2.checkVisibility()
    ) ?? null;
  }
  function dotLayout(doc, profile) {
    return [
      profile.closest("main"),
      activePage(doc).querySelector(COMPOSER_BODY)
    ].filter((area) => area !== null);
  }
  function dotDock(doc, profile) {
    const [main, composer2] = dotLayout(doc, profile);
    if (!main || !composer2) return null;
    const gutter = composer2.getBoundingClientRect().left - main.getBoundingClientRect().left;
    return gutter >= FULL_SIZE_GUTTER ? "gutter" : "corner";
  }
  function dotIsBusy(profile) {
    const explicit = profile.querySelector('[role="status"],[aria-live],[data-status]');
    if (explicit && BUSY.test(explicit.textContent?.trim() ?? "")) return true;
    if (profile.getAttribute("aria-busy") === "true") return true;
    const labels2 = [...profile.querySelectorAll("span")].filter(
      (el) => !el.childElementCount && el.textContent?.trim()
    );
    return labels2.length > 1 && labels2.slice(1).some((el) => BUSY.test(el.textContent?.trim() ?? ""));
  }

  // features/site-tools/dots.ts
  var DOCK = "data-cgt-dot-dock";
  var BUSY2 = "data-cgt-dot-busy";
  var dots = {
    id: "dots-status",
    name: tr("Dot 头像靠左"),
    description: tr("Dot 的头像默认压在正文中间。改为停在左侧空白处，思考和工作时高亮。"),
    start(ctx) {
      const { win: win2, doc, signal } = ctx;
      style(ctx, dots_default);
      let current2 = null;
      const refresh = () => {
        if (!current2) return;
        const dock = dotDock(doc, current2);
        if (!dock) current2.removeAttribute(DOCK);
        else if (current2.getAttribute(DOCK) !== dock) current2.setAttribute(DOCK, dock);
        current2.toggleAttribute(BUSY2, dotIsBusy(current2));
      };
      const status = new win2.MutationObserver(refresh);
      const sizes = new win2.ResizeObserver(refresh);
      const release = () => {
        status.disconnect();
        sizes.disconnect();
        current2?.removeAttribute(DOCK);
        current2?.removeAttribute(BUSY2);
        current2 = null;
      };
      const discover = () => {
        const next = activeDotProfile(doc);
        if (next === current2) return;
        release();
        if (!next) return;
        current2 = next;
        status.observe(next, {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true,
          attributeFilter: ["aria-busy", "data-status"]
        });
        for (const area of dotLayout(doc, next)) sizes.observe(area);
        refresh();
      };
      onElements(ctx, DOT_PROFILE + ",[data-composer-body]", () => {
        if (current2?.isConnected && !current2.hasAttribute(DOCK)) release();
        discover();
      });
      onRouteChange(win2, signal, discover);
      ctx.onCleanup(release);
    }
  };
  var dots_default2 = dots;

  // site/conversation-history.ts
  var PATH = /^\/backend-api\/(conversation|conversations)\/([0-9a-f-]{36})(\/messages)?$/iu;
  var MESSAGE_ID = /^[a-f\d-]{36}$/iu;
  var PENCIL = 'button[aria-label="Edit message" i],button[aria-label="编辑消息"]';
  function olderPage(url, smallMemory) {
    const match = PATH.exec(url.pathname);
    if (smallMemory || match?.[1] !== "conversations" || !match[3] || !url.searchParams.get("before") || url.searchParams.get("num_turns") !== "10")
      return null;
    const next = new URL(url);
    next.searchParams.set("num_turns", "20");
    return next.href;
  }
  function firstUser(value) {
    if (typeof value === "string") {
      const prefix2 = value.slice(0, 32768);
      const match = /(?:^|[,\{])\s*"messages"\s*:\s*\[\s*\{\s*"id"\s*:\s*"([a-f0-9-]{36})"\s*,\s*"author"\s*:\s*\{\s*"role"\s*:\s*"user"/iu.exec(
        prefix2
      );
      return match?.[1] ?? null;
    }
    const messages = object(value)?.messages;
    const first = Array.isArray(messages) ? object(messages[0]) : null;
    return object(first?.author)?.role === "user" ? machineId(first?.id) : null;
  }
  function knownParent(body, id) {
    if (typeof body === "string" && body.length > 2e6) return null;
    const data = typeof body === "string" ? JSON.parse(body) : body;
    const mapping = object(object(data)?.mapping);
    const node = object(mapping?.[id]);
    if (!node || object(object(node.message)?.author)?.role !== "user") return null;
    return node.parent === null || typeof node.parent === "string" && !!object(mapping?.[node.parent]) ? { id, parent: node.parent } : null;
  }
  function tapRead(response, use, report) {
    for (const k of ["text", "json"]) {
      const original = response[k];
      Object.defineProperty(response, k, {
        configurable: true,
        writable: true,
        value: function() {
          const result = Reflect.apply(original, this, arguments);
          void result.then(
            (v) => {
              try {
                use(v);
              } catch {
                report();
              }
            },
            () => void 0
          );
          return result;
        }
      });
    }
  }
  function watchHistory(win2, signal, receive2, report) {
    const previous = win2.fetch;
    const landingChat = activeConversation(win2.document);
    const landingMessage = historyMessageTarget(win2.location.href);
    const smallMemory = win2.navigator.deviceMemory;
    const wrapper = function(input2, init) {
      if (signal.aborted) return Reflect.apply(previous, this, arguments);
      const request = typeof input2 === "object" && "url" in input2 ? input2 : null;
      if ((init?.method ?? request?.method ?? "GET").toUpperCase() !== "GET")
        return Reflect.apply(previous, this, arguments);
      let url;
      try {
        url = new URL(request?.url ?? String(input2), win2.location.href);
      } catch {
        return Reflect.apply(previous, this, arguments);
      }
      const match = url.origin === win2.location.origin && PATH.exec(url.pathname);
      if (!match || match[2] !== activeConversation(win2.document))
        return Reflect.apply(previous, this, arguments);
      const chat = match[2], full = match[1] === "conversation", target2 = historyMessageTarget(win2.location.href) ?? (landingChat === chat ? landingMessage : null);
      const memory = win2.performance.memory;
      const tight = smallMemory !== void 0 && smallMemory <= 4 || !!(memory && memory.jsHeapSizeLimit > 0 && memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.75);
      const next = !request && olderPage(url, tight);
      const response = next ? previous.call(win2, next, init) : Reflect.apply(previous, this, arguments);
      void response.then(
        (r) => {
          if (!r.ok || signal.aborted || !r.headers.get("content-type")?.includes("json")) return;
          try {
            tapRead(
              r,
              (body) => {
                if (!signal.aborted && activeConversation(win2.document) === chat)
                  receive2({
                    chat,
                    full,
                    frontier: full ? null : firstUser(body),
                    edit: full && target2 ? knownParent(body, target2) : null
                  });
              },
              report
            );
          } catch {
            report();
          }
        },
        () => void 0
      );
      return response;
    };
    win2.fetch = wrapper;
    signal.addEventListener(
      "abort",
      () => {
        if (win2.fetch === wrapper) win2.fetch = previous;
      },
      { once: true }
    );
  }
  function editMessageId(doc, target2, kind) {
    if (!(target2 instanceof doc.defaultView.Element)) return null;
    const el = kind === "form" ? userMessageEditForm(doc, target2) : target2.closest(PENCIL);
    const id = el?.closest(USER_UNIT_SELECTOR)?.getAttribute("data-chatgpt-search-message-ids");
    return id && MESSAGE_ID.test(id) ? id : null;
  }
  function editPencil(doc, id) {
    if (!MESSAGE_ID.test(id)) return null;
    const unit = activePage(doc).querySelector(
      `${USER_UNIT_SELECTOR}[data-chatgpt-search-message-ids="${id}"]`
    );
    return unit?.querySelector(PENCIL) ?? null;
  }
  function firstRenderedUserId(doc) {
    return activePage(doc).querySelector(USER_UNIT_SELECTOR)?.getAttribute("data-chatgpt-search-message-ids") ?? null;
  }
  function historyMessageTarget(href) {
    const query2 = new URL(href).searchParams;
    return machineId(query2.get("message") ?? query2.get("messageId"));
  }

  // site/history-for-edit.ts
  async function loadEditParent(doc, chat, id) {
    const cache = queryCache(doc);
    if (!cache) return null;
    const queries = cache.findAll({ queryKey: ["chatgpt-print-history"] }).filter(
      (q) => q.queryKey.length === 3 && q.queryKey[2] === chat && typeof q.getObserversCount === "function" && q.getObserversCount() > 0 && typeof q.fetch === "function"
    );
    if (queries.length !== 1) return null;
    const query2 = queries[0];
    await query2.fetch();
    const all = cache.find({
      queryKey: ["chatgpt-conversation-full", query2.queryKey[1], chat],
      exact: true
    });
    const data = object(all?.state.data);
    return data?.conversation_id === chat ? knownParent(data, id) : null;
  }

  // features/site-tools/history.ts
  var ROOT_NOTICE = tr(
    "这条首发消息没有上一级消息。官网无法在原对话保存另一个版本。修改保留在这里，可以继续编辑或复制。"
  );
  function rootNotice(form) {
    if (form.querySelector("[data-toolbox-edit-note]")) return;
    const note = form.ownerDocument.createElement("p");
    note.dataset.toolboxEditNote = "";
    note.setAttribute("role", "status");
    note.textContent = ROOT_NOTICE;
    form.append(note);
  }
  function offerLocation(ctx, target2) {
    const pencil = editPencil(ctx.doc, target2.id);
    const row = pencil?.closest(USER_UNIT_SELECTOR);
    if (!row || row.querySelector("[data-toolbox-history-link]")) return;
    const url = new URL(ctx.win.location.href);
    url.searchParams.set("message", target2.id);
    const link = ctx.doc.createElement("a");
    link.dataset.toolboxHistoryLink = "";
    link.href = url.href;
    link.textContent = tr("用官网完整历史打开这条消息");
    row.append(link);
    ctx.notify(tr("暂时没有读到这条消息的原始位置，可以用消息下方的链接重新定位。"));
  }
  var HistoryEdits = class {
    ctx;
    latest = null;
    pending = null;
    known = null;
    submitted = null;
    constructor(ctx) {
      this.ctx = ctx;
      const { win: win2, signal } = ctx;
      watchHistory(
        win2,
        signal,
        (r) => {
          this.latest = r;
          if (r.edit) this.known = { chat: r.chat, edit: r.edit };
        },
        () => ctx.diagnose(tr("历史父消息"), null, tr("官网历史数据暂时无法识别。"))
      );
      const capture = { capture: true, signal };
      win2.addEventListener(
        "pointerdown",
        () => {
          this.pending = null;
        },
        capture
      );
      win2.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "Escape") this.pending = null;
        },
        capture
      );
      win2.addEventListener("click", (e) => this.pencil(e), capture);
      win2.addEventListener("focusin", (e) => this.editForm(e, false), capture);
      win2.addEventListener("submit", (e) => this.editForm(e, true), capture);
      guardTurnRequests(win2, signal, (e) => {
        if (e.kind !== "send" || e.operation !== "next" || !e.messageId) return null;
        const known = this.submitted;
        this.submitted = null;
        const changed = e.origin === "message-edit" && known && known.chat === e.conversationId && e.parentMessageId !== known.edit.parent;
        if (!e.paginationParent && !changed) return null;
        const note = tr("官网提交的位置和所编辑的消息不一致，这次编辑已暂停。");
        ctx.notify(note);
        return note;
      });
      ctx.onCleanup(() => {
        this.pending = null;
        for (const node of ctx.doc.querySelectorAll(
          "[data-toolbox-history-link],[data-toolbox-edit-note]"
        ))
          node.remove();
      });
    }
    pencil(e) {
      if (!e.isTrusted || e.button !== 0 || e.defaultPrevented) return;
      if (temporaryChat(this.ctx.doc)) return;
      const { doc } = this.ctx, chat = activeConversation(doc), id = editMessageId(doc, e.target, "pencil");
      if (!chat || !id) return;
      const read = this.latest?.chat === chat ? this.latest : null;
      if (read?.full) return;
      if (read?.frontier !== id && firstRenderedUserId(doc) !== id) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const target2 = this.pending = { chat, id };
      void this.prepare(target2);
    }
    async prepare(target2) {
      const { doc, signal } = this.ctx;
      const sameAccount = captureActiveIdentity(doc);
      let edit = null;
      try {
        edit = await loadEditParent(doc, target2.chat, target2.id);
      } catch {
        this.ctx.diagnose(tr("历史父消息"), null, tr("官网未完成本次完整历史读取。"));
      }
      if (this.pending !== target2 || signal.aborted) return;
      this.pending = null;
      if (activeConversation(doc) !== target2.chat || sameAccount && !sameAccount()) return;
      if (!edit) return offerLocation(this.ctx, target2);
      this.known = { chat: target2.chat, edit };
      editPencil(doc, target2.id)?.click();
    }
    editForm(e, submit) {
      const { doc } = this.ctx, form = userMessageEditForm(doc, e.target);
      const id = form && editMessageId(doc, form, "form"), known = this.known;
      if (submit) this.submitted = null;
      if (!form || !known || id !== known.edit.id || activeConversation(doc) !== known.chat) return;
      if (known.edit.parent !== null) {
        if (submit) this.submitted = known;
        return;
      }
      if (submit) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      rootNotice(form);
    }
  };
  var history = {
    id: "conversation-history",
    name: tr("历史编辑与分批加载"),
    description: tr(
      "往上翻旧对话时一次多载入一些，少等几次。编辑较早的消息时先核对位置，避免接错地方。"
    ),
    start(ctx) {
      new HistoryEdits(ctx);
    }
  };
  var history_default = history;

  // features/site-tools/tool-cards.css
  var tool_cards_default = "[data-gptweb-tool-card] {\n  content-visibility: auto;\n  contain-intrinsic-block-size: auto var(--gptweb-card-height);\n}\n";

  // site/tools/embedded.ts
  var EMBED = "iframe[sandbox]";
  function toolCardBox(frame) {
    return frame.localName === "iframe" && frame.closest(TURN_SELECTOR) ? frame.parentElement : null;
  }
  function sizedToolCard(frame) {
    const box = toolCardBox(frame);
    if (!box || box.children.length !== 1 || box.isContentEditable) return null;
    const explicit = box.style.height || frame.style.height;
    const px = /^(\d+(?:\.\d+)?)px$/u.exec(explicit)?.[1];
    if (!px) return null;
    const height = Number(px);
    if (height <= 0 || height > 32768) return null;
    return { box, height };
  }

  // features/site-tools/embedded.ts
  var toolCards = {
    id: "tool-card-paint",
    name: tr("屏幕外内容不占性能"),
    description: tr("滚出屏幕的工具卡片暂停绘制，长对话滚动更顺。滚回来时自动恢复。"),
    start(ctx) {
      style(ctx, tool_cards_default);
      const cards = /* @__PURE__ */ new Map();
      function track(frame) {
        const box = toolCardBox(frame);
        if (!box || cards.has(frame)) return;
        const clear = () => {
          box.removeAttribute("data-gptweb-tool-card");
          box.style.removeProperty("--gptweb-card-height");
        };
        const update = () => {
          const card = sizedToolCard(frame);
          if (!card || card.box !== box) {
            if (box.hasAttribute("data-gptweb-tool-card")) clear();
            return;
          }
          const height = card.height + "px";
          if (box.style.getPropertyValue("--gptweb-card-height") !== height)
            box.style.setProperty("--gptweb-card-height", height);
          if (!box.hasAttribute("data-gptweb-tool-card"))
            box.setAttribute("data-gptweb-tool-card", "");
        };
        const size = new ctx.win.MutationObserver(update);
        size.observe(box, { attributes: true, attributeFilter: ["style"], childList: true });
        size.observe(frame, { attributes: true, attributeFilter: ["style"] });
        cards.set(frame, {
          box,
          stop() {
            size.disconnect();
            clear();
          }
        });
        update();
      }
      const discover = (root) => {
        if (root.nodeType === 1 && root.matches(EMBED)) track(root);
        for (const frame of root.querySelectorAll(EMBED)) track(frame);
      };
      const tree = new ctx.win.MutationObserver((changes) => {
        if (cards.size && changes.some((change) => change.removedNodes.length)) {
          for (const [frame, card] of cards) {
            if (frame.isConnected && toolCardBox(frame) === card.box) continue;
            card.stop();
            cards.delete(frame);
          }
        }
        for (const change of changes)
          for (const added of change.addedNodes)
            if (added.nodeType === 1 && added.isConnected) discover(added);
      });
      tree.observe(ctx.doc, { childList: true, subtree: true });
      discover(ctx.doc);
      ctx.onCleanup(() => {
        tree.disconnect();
        for (const card of cards.values()) card.stop();
        cards.clear();
      });
    }
  };

  // site/tools/branch-menu.ts
  var branchName = /^(?:Branch in new chat|在新(?:聊天|对话)中(?:创建)?分支|分支到新(?:聊天|对话))$/iu;
  var itemSelector = '[role="menuitem"]';
  function label3(el) {
    return (el.getAttribute("aria-label") || el.textContent || "").trim();
  }
  function opener(menu) {
    return menu.ownerDocument.getElementById(menu.getAttribute("aria-labelledby") ?? "");
  }
  function controlled(button2) {
    const id = button2.getAttribute("aria-controls");
    const menu = id && button2.ownerDocument.getElementById(id);
    return menu && menu.matches(MENU) && opener(menu) === button2 ? menu : null;
  }
  function enabled(item) {
    return !item.hasAttribute("data-disabled") && item.getAttribute("aria-disabled") !== "true";
  }
  function hasNativeDialog(doc) {
    return [...doc.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].some(
      (el) => el.checkVisibility()
    );
  }
  function key(el, name) {
    const win2 = el.ownerDocument.defaultView;
    el.dispatchEvent(
      new win2.KeyboardEvent("keydown", { key: name, code: name, bubbles: true, cancelable: true })
    );
  }
  function branchAt(doc, target2) {
    const item = elementOf(target2)?.closest(itemSelector);
    if (!item || !enabled(item) || !branchName.test(label3(item))) return null;
    const menu = item.closest(MENU);
    const turn = menu && replyMenuTurn(menu);
    const id = turn && turnKey(turn);
    if (!menu || !turn || !id || !activePage(doc).contains(turn)) return null;
    const reply = menuReplyId(menu, turn);
    if (!reply && moreReplyButtons(turn).length !== 1) return null;
    const scroller = readingScroller(doc, turn);
    const span = scroller.scrollHeight - scroller.clientHeight;
    const offset = scroller.scrollTop + turn.getBoundingClientRect().top - viewportFor(scroller).line;
    const fraction = span > 0 ? Math.max(0, Math.min(1, offset / span)) : 0;
    const point = { turn: id, reply, fraction };
    return {
      point,
      close() {
        if (menu.isConnected) key(menu, "Escape");
      }
    };
  }
  function matchingReply(turn, point) {
    const buttons = moreReplyButtons(turn);
    if (!point.reply) return buttons.length === 1 ? buttons[0] : null;
    return buttons.find((button2) => replyIdAtButton(button2) === point.reply) ?? null;
  }
  function nextBranchAction(button2) {
    if (!button2.isConnected || button2.disabled) return null;
    const menu = controlled(button2);
    if (!menu)
      return {
        step: "menu",
        run: () => {
          button2.focus({ preventScroll: true });
          key(button2, "ArrowDown");
        }
      };
    const item = [...menu.querySelectorAll(itemSelector)].find(
      (n) => branchName.test(label3(n)) && enabled(n)
    );
    return item ? { step: "fork", run: () => item.click() } : null;
  }

  // site/tools/branch-location.ts
  function branchLocator(doc, point, historyLoaded) {
    let lastRange = "";
    let low = 0;
    let high = 1;
    let initialized = false;
    const seenHistory = /* @__PURE__ */ new Set();
    return () => {
      const mounted = turns(doc);
      if (!mounted.length) return null;
      const match = mounted.find((turn) => turnKey(turn) === point.turn);
      if (match) return matchingReply(match, point);
      const host = readingScroller(doc, mounted[0]);
      const span = host.scrollHeight - host.clientHeight;
      if (span <= 0) return null;
      const scroll = (fraction) => {
        const win2 = doc.defaultView;
        const top = span * fraction;
        const deltaY = top - host.scrollTop;
        if (Math.abs(deltaY) < 1) return;
        host.dispatchEvent(new win2.WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true }));
        doc.dispatchEvent(new win2.Event("cgt:navigate-reading"));
        host.scrollTo({ top, behavior: "instant" });
      };
      if (!initialized) {
        initialized = true;
        scroll(point.fraction);
        return null;
      }
      const props = firstCommittedProps(
        mounted[0],
        (p) => Array.isArray(p.rows) && typeof p.onTurnLayoutReady === "function"
      );
      if (!Array.isArray(props?.rows)) return null;
      const keys = props.rows.map((row) => object(row)?.turnKey);
      const oldest = keys[0];
      if (typeof oldest === "string" && !seenHistory.has(oldest)) {
        seenHistory.add(oldest);
        historyLoaded();
      }
      const first = keys.indexOf(turnKey(mounted[0]));
      const last = keys.indexOf(turnKey(mounted[mounted.length - 1]));
      const target2 = keys.indexOf(point.turn);
      const range = [first, last, keys.length, span, Math.round(host.scrollTop)].join("/");
      if (first < 0 || last < first || range === lastRange) return null;
      lastRange = range;
      if (target2 === -1) {
        low = 0;
        high = 1;
        scroll(0);
      } else if (target2 < first || target2 > last) {
        const here = host.scrollTop / span;
        if (target2 < first) high = here;
        else low = here;
        scroll((low + high) / 2);
      }
      return null;
    };
  }

  // features/site-tools/branch-transfer.ts
  var prefix = "chatgpt-toolbox:open-branch:";
  var lifetime = 9e4;
  var tokenPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/iu;
  function durableConversation(path) {
    return /^\/(?:g\/[\w-]+\/)?c\/[\w-]+\/?$/u.test(path);
  }
  function prune(store, now) {
    for (let i = store.length - 1; i >= 0; i--) {
      const key2 = store.key(i);
      if (!key2?.startsWith(prefix)) continue;
      try {
        const record = JSON.parse(store.getItem(key2) ?? "null");
        if (!Number.isFinite(record?.expires) || record.expires <= now) store.removeItem(key2);
      } catch {
        store.removeItem(key2);
      }
    }
  }
  function prepareBranch(win2, point) {
    const path = win2.location.pathname;
    if (!durableConversation(path)) throw new Error(tr("这段对话还没有可以在新标签打开的来源地址。"));
    const store = win2.localStorage;
    const now = Date.now();
    prune(store, now);
    const token = win2.crypto.randomUUID();
    const key2 = prefix + token;
    const url = new URL(path, win2.location.origin);
    const dev = win2.sessionStorage.getItem("cgt-dev") === "1";
    url.hash = (dev ? "cgt-dev&" : "") + "cgt-fork=" + token;
    store.setItem(key2, JSON.stringify({ path, point, expires: now + lifetime }));
    const timer2 = win2.setTimeout(() => store.removeItem(key2), lifetime);
    return {
      url,
      discard: () => {
        win2.clearTimeout(timer2);
        store.removeItem(key2);
      }
    };
  }
  async function takeBranch(win2) {
    const hash = win2.location.hash;
    const params = new URLSearchParams(hash.slice(1));
    const token = params.get("cgt-fork");
    const path = win2.location.pathname;
    if (!token || !tokenPattern.test(token) || !durableConversation(path)) return null;
    const key2 = prefix + token;
    const claim2 = () => {
      const store = win2.localStorage;
      const raw = store.getItem(key2);
      if (!raw) return null;
      let saved2;
      try {
        saved2 = JSON.parse(raw);
      } catch {
        store.removeItem(key2);
        return null;
      }
      if (saved2?.path !== path) return null;
      store.removeItem(key2);
      const p = saved2.point;
      if (!Number.isFinite(saved2.expires) || saved2.expires < Date.now() || !p || !machineId(p.turn) || p.reply !== null && !machineId(p.reply) || !Number.isFinite(p.fraction) || p.fraction < 0 || p.fraction > 1)
        return null;
      return p;
    };
    const point = win2.navigator.locks ? await win2.navigator.locks.request(key2, claim2) : claim2();
    if (win2.location.pathname === path && win2.location.hash === hash) {
      const url = new URL(win2.location.href);
      params.delete("cgt-fork");
      url.hash = params.size === 1 && params.has("cgt-dev") ? "cgt-dev" : params.toString();
      win2.history.replaceState(win2.history.state, "", url);
    }
    return point;
  }

  // features/site-tools/branch-progress.ts
  function branchProgress(ctx, cancel) {
    const { doc, win: win2 } = ctx;
    const events = new win2.AbortController();
    const style2 = doc.createElement("style");
    style2.textContent = COMPOSER_SELECTOR + " { visibility: hidden !important; }";
    const status = doc.createElement("div");
    status.setAttribute("role", "status");
    status.setAttribute("data-toolbox-branch-progress", "");
    status.textContent = tr("正在从所选回复打开分支…");
    Object.assign(status.style, {
      position: "fixed",
      insetInline: "0",
      bottom: "1.5rem",
      marginInline: "auto",
      width: "max-content",
      maxWidth: "90vw",
      padding: ".5rem 1rem",
      borderRadius: "1rem",
      background: "Canvas",
      color: "CanvasText",
      border: "1px solid GrayText",
      font: "inherit",
      zIndex: "40",
      pointerEvents: "none"
    });
    (doc.head ?? doc.documentElement).append(style2);
    (doc.body ?? doc.documentElement).append(status);
    doc.addEventListener(
      "keydown",
      (event) => {
        if (!event.isTrusted || hasNativeDialog(doc)) return;
        if (event.key === "Escape") cancel();
        else if (event.key === "Enter" && (event.metaKey || event.ctrlKey || event.target instanceof win2.Element && event.target.closest('[role="menu"]'))) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      { capture: true, signal: events.signal }
    );
    return () => {
      events.abort();
      style2.remove();
      status.remove();
    };
  }

  // features/site-tools/branch-tabs.ts
  function availableBranchAction(doc, point, historyLoaded) {
    const locate = branchLocator(doc, point, historyLoaded);
    let lastStep = null;
    let lastOpen = 0;
    let lastControl = null;
    return () => {
      const button2 = locate();
      const action2 = button2 && nextBranchAction(button2);
      if (!action2 || button2 === lastControl && action2.step === lastStep && Date.now() - lastOpen < 650)
        return null;
      lastStep = action2.step;
      lastControl = button2;
      lastOpen = Date.now();
      return action2;
    };
  }
  function replay(ctx, point, source) {
    const { doc, win: win2 } = ctx;
    let expires = Date.now() + 3e4;
    const nextAction = availableBranchAction(doc, point, () => {
      expires = Date.now() + 3e4;
    });
    let timer2;
    let dispatched = false;
    let stopped = false;
    const clearProgress = branchProgress(ctx, () => {
      if (dispatched) return;
      finish();
      ctx.notify(tr("已取消分支，此标签显示原对话。"));
    });
    function finish() {
      stopped = true;
      win2.clearTimeout(timer2);
      clearProgress();
    }
    ctx.onCleanup(finish);
    function tick() {
      if (ctx.signal.aborted || stopped) return finish();
      const moved = win2.location.pathname !== source;
      if (dispatched && moved && turns(doc).some((turn) => turnKey(turn) === point.turn)) {
        ctx.diagnose(tr("对话分支"), true, tr("已从原回复在新标签打开分支。"));
        return finish();
      }
      if (!dispatched && moved) return finish();
      if (hasNativeDialog(doc)) {
        if (dispatched) return finish();
        expires = Date.now() + 3e4;
        timer2 = win2.setTimeout(run, 400);
        return;
      }
      if (Date.now() >= expires) {
        const reason = dispatched ? tr("已点选官网分支，请查看此标签里的官网提示。") : tr("未能定位到这条回复的分支菜单，原对话仍在原标签。");
        ctx.diagnose(tr("对话分支"), false, reason);
        ctx.notify(reason);
        return finish();
      }
      if (!dispatched) {
        const action2 = nextAction();
        if (action2) {
          dispatched = action2.step === "fork";
          if (dispatched) expires = Date.now() + 8e3;
          action2.run();
        }
      }
      timer2 = win2.setTimeout(run, dispatched ? 200 : 100);
    }
    function run() {
      try {
        tick();
      } catch {
        finish();
        ctx.report(tr("对话分支"), tr("无法操作这条回复的官网分支菜单。"));
        ctx.notify(tr("打开分支时官网控件发生变化，原对话仍在原标签。"));
      }
    }
    run();
  }
  function bindBranchMenu(ctx) {
    const { doc, win: win2, signal } = ctx;
    function activate(event) {
      if (!event.isTrusted || event.defaultPrevented) return;
      if (event instanceof win2.KeyboardEvent && (event.isComposing || !["Enter", " "].includes(event.key)))
        return;
      if (event instanceof win2.MouseEvent && event.button !== 0) return;
      const source = branchAt(doc, event.target);
      if (!source) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event instanceof win2.KeyboardEvent && event.repeat) return;
      if (doc.querySelector("[data-toolbox-branch-progress]")) return;
      let handoff;
      try {
        handoff = prepareBranch(win2, source.point);
        openChildTab(win2, handoff.url);
      } catch (error) {
        handoff?.discard();
        ctx.notify(error instanceof Error ? error.message : tr("无法在新标签打开分支。"));
        return;
      }
      source.close();
    }
    doc.addEventListener("click", activate, { capture: true, signal });
    doc.addEventListener("keydown", activate, { capture: true, signal });
  }
  var fork = {
    id: "branch-tabs",
    name: tr("在新标签打开对话分支"),
    description: tr("点回复菜单里的 Branch in new chat，分支在新标签打开，原对话留在原处。"),
    start(ctx) {
      bindBranchMenu(ctx);
      const path = ctx.win.location.pathname;
      void takeBranch(ctx.win).then((point) => {
        if (point && !ctx.signal.aborted && ctx.win.location.pathname === path)
          replay(ctx, point, path);
      }).catch(() => ctx.report(tr("对话分支"), tr("无法读取新标签的分支信息。")));
    }
  };
  var branch_tabs_default = fork;

  // site/tools/reply-bar.ts
  var REPLY_BAR_MORE = `${TURN_SELECTOR} .turn-action-controls [data-markdown-copy="exclude"] > button[aria-haspopup="menu"]`;
  function replySentAt(more) {
    const props = firstCommittedProps(more, (p) => Array.isArray(p.timestampTurns));
    const entries2 = props?.timestampTurns ?? [];
    const reply = object(entries2.findLast((entry) => object(entry)?.role !== "user"));
    const at = reply?.sentAtMs;
    return typeof at === "number" && Number.isFinite(at) && at > 0 ? at : null;
  }

  // features/site-tools/reply-bar.css
  var reply_bar_default = "/* 只留复制和“…”。按名称逐个隐藏，来源、版本切换等其他按钮不受影响。 */\n.turn-action-controls\n  [data-markdown-copy='exclude']\n  > button:is(\n    [aria-label='Feedback'],\n    [aria-label='Good response'],\n    [aria-label='Bad response'],\n    [aria-label='Like this image'],\n    [aria-label='Dislike this image'],\n    [aria-label='Read aloud'],\n    [aria-label='Share'],\n    [aria-label='反馈'],\n    [aria-label='朗读'],\n    [aria-label='分享']\n  ) {\n  display: none !important;\n}\n/* 用伪元素显示时间，不向官网的按钮排插入节点，选中和复制正文时也不会带上它。 */\n[data-cgt-reply-time]::after {\n  content: attr(data-cgt-reply-time);\n  margin-inline-start: 6px;\n  color: var(--text-secondary, GrayText);\n  font-size: 12px;\n  line-height: 20px;\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n";

  // features/site-tools/reply-bar.ts
  var ATTRIBUTE = "data-cgt-reply-time";
  var RETRIES = 10;
  var dayOf = (time) => new Date(time).setHours(0, 0, 0, 0);
  function replyTimeLabel(at, now, lang) {
    const time = new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(at);
    const days = Math.round((dayOf(at) - dayOf(now)) / 864e5);
    const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
    const day = days === 0 || days === -1 ? new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(days, "day") : new Intl.DateTimeFormat(lang, {
      month: "short",
      day: "numeric",
      ...sameYear ? {} : { year: "numeric" }
    }).format(at);
    return day.charAt(0).toLocaleUpperCase(lang) + day.slice(1) + ", " + time;
  }
  var replyBar = {
    id: "reply-bar",
    name: tr("精简回复操作栏"),
    description: tr("回复下面只留复制和“…”，并直接显示回复时间。"),
    start(ctx) {
      const { doc, signal } = ctx;
      style(ctx, reply_bar_default);
      let labelledOn = dayOf(Date.now());
      const label4 = (more, retries = RETRIES) => {
        const at = replySentAt(more);
        const bar = more.parentElement;
        if (!bar) return;
        if (at === null) {
          bar.removeAttribute(ATTRIBUTE);
          if (retries && !signal.aborted) ctx.win.setTimeout(() => label4(more, retries - 1), 500);
        } else
          bar.setAttribute(
            ATTRIBUTE,
            replyTimeLabel(at, Date.now(), doc.documentElement.lang || "en-US")
          );
      };
      onElements(ctx, REPLY_BAR_MORE, (more) => label4(more));
      doc.addEventListener(
        "visibilitychange",
        () => {
          const today = dayOf(Date.now());
          if (doc.hidden || today === labelledOn) return;
          labelledOn = today;
          for (const more of doc.querySelectorAll(REPLY_BAR_MORE)) label4(more);
        },
        { signal }
      );
      ctx.onCleanup(() => {
        for (const bar of doc.querySelectorAll(`[${ATTRIBUTE}]`)) bar.removeAttribute(ATTRIBUTE);
      });
    }
  };
  var reply_bar_default2 = replyBar;

  // site/tools/locked-sidebar.ts
  function isLockedSidebarRow(doc, target2) {
    if (!(target2 instanceof doc.defaultView.Element)) return false;
    const row = target2.closest('button, [role="button"], a[href]');
    if (!row?.matches('[data-sidebar-cycle-item][role="button"]')) return false;
    let fiber = committedFiber(row);
    for (let depth = 0; fiber && depth < 10; depth++, fiber = fiber.return ?? null) {
      if ("key" in fiber && fiber.key === "locked-chats") return true;
    }
    return false;
  }
  function hasLockedPinDialog(doc) {
    return !!doc.querySelector('[role="dialog"] form input[type="password"][maxlength="4"]');
  }

  // features/site-tools/locked-entry.ts
  function installLockedEntry(ctx) {
    const { doc, win: win2, signal } = ctx;
    let seen = null;
    let stopWaiting = null;
    const capture = { capture: true, signal };
    let lockedHere = false;
    function remember() {
      const route = doc.location.pathname;
      if (!route.startsWith("/g/g-p-") || seen?.observedOn === route && seen.sameAccount()) return;
      const path = verifiedLockedProjectPath(doc), sameAccount = path && captureActiveIdentity(doc);
      if (path && sameAccount) {
        seen = { path, observedOn: route, sameAccount };
        lockedHere = false;
      }
    }
    function activate(e) {
      if (!e.isTrusted || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
        return;
      if (e instanceof win2.KeyboardEvent ? e.key !== "Enter" && e.key !== " " || e.repeat : e.button !== 0)
        return;
      remember();
      const target2 = seen;
      if (target2 && doc.location.pathname === target2.path && isLockNowButton(doc, e.target)) {
        lockedHere = true;
        return;
      }
      if (!target2 || !isLockedSidebarRow(doc, e.target) || !target2.sameAccount() || doc.location.pathname === target2.path || hasLockedPinDialog(doc))
        return;
      if (lockedHere && doc.location.pathname === "/") {
        e.preventDefault();
        e.stopImmediatePropagation();
        win2.location.assign(target2.path);
        return;
      }
      stopWaiting?.();
      const source = doc.location.href;
      const watch = new win2.MutationObserver(() => {
        if (doc.location.href !== source || !target2.sameAccount()) return finish();
        if (!hasLockedPinDialog(doc)) return;
        finish();
        win2.location.assign(target2.path);
      });
      const scope = new win2.AbortController();
      const timer2 = win2.setTimeout(finish, 8e3);
      function finish() {
        watch.disconnect();
        win2.clearTimeout(timer2);
        scope.abort();
        stopWaiting = null;
      }
      stopWaiting = finish;
      for (const event of ["pointerdown", "beforeinput", "keydown", "pagehide"])
        win2.addEventListener(event, finish, { capture: true, once: true, signal: scope.signal });
      watch.observe(doc.documentElement, { subtree: true, childList: true });
    }
    win2.addEventListener("focusin", remember, capture);
    win2.addEventListener("click", activate, capture);
    win2.addEventListener("keydown", activate, capture);
    ctx.onCleanup(() => stopWaiting?.());
    remember();
  }

  // features/site-tools/sidebar.ts
  var RETRY_MS = 250;
  var MAX_TRIES = 40;
  var sidebar = {
    id: "sidebar-navigation",
    name: tr("侧栏默认收起"),
    description: tr(
      "打开网页或回到首页时收起侧栏，误点左边图标列的空白处也不会展开。点最上面的图标展开后会一直保持。"
    ),
    start(ctx) {
      const { doc, win: win2, signal } = ctx;
      installLockedEntry(ctx);
      style(ctx, `${RAIL_BLANK} { pointer-events: none !important; }`);
      let tries = MAX_TRIES;
      let timer2 = null;
      let path = win2.location.pathname;
      const attempt = () => {
        if (timer2 !== null) win2.clearTimeout(timer2);
        timer2 = null;
        if (signal.aborted || tries <= 0) return;
        tries = collapseSidebar(doc) ? 0 : tries - 1;
        if (tries > 0) timer2 = win2.setTimeout(attempt, RETRY_MS);
      };
      onElements(ctx, SIDEBAR_MOUNT, () => tries > 0 && attempt(), [SIDEBAR_STATE_ATTRIBUTE]);
      win2.addEventListener(
        "click",
        (event) => {
          if (event.isTrusted && isSidebarToggle(doc, event.target)) tries = 0;
        },
        { capture: true, signal }
      );
      onRouteChange(win2, signal, () => {
        const previous = path;
        path = win2.location.pathname;
        if (path !== "/" || previous === "/") return;
        tries = MAX_TRIES;
        attempt();
      });
      ctx.onCleanup(() => {
        if (timer2 !== null) win2.clearTimeout(timer2);
      });
    }
  };
  var sidebar_default = sidebar;

  // site/tools/global-search.ts
  var TYPES = '[role="tablist"][aria-label]';
  var TAB = '[role="tab"]';
  var SEARCH_FILTER_MOUNT = `[role="dialog"], ${TYPES}, ${TYPES} ${TAB}`;
  function searchFilters(element2) {
    const dialog = element2.closest('[role="dialog"]');
    if (!dialog || dialog.getAttribute("data-state") === "closed") return null;
    const input2 = dialog.querySelector('input[role="combobox"][aria-controls]');
    if (!input2) return null;
    for (const list of dialog.querySelectorAll(TYPES)) {
      if (list.closest('[role="dialog"]') !== dialog) continue;
      const tabs = Array.from(list.querySelectorAll(`button${TAB}`));
      const chats = tabs.find(
        (tab) => tab.id.endsWith("-chats-tab") || /^(?:chats?|聊天|对话)$/iu.test(tab.textContent.trim())
      );
      const all = tabs.find(
        (tab) => tab.id.endsWith("-all-tab") || /^(?:all|全部|所有)$/iu.test(tab.textContent.trim())
      );
      if (!chats || !all || !(chats.id.endsWith("-chats-tab") && all.id.endsWith("-all-tab") || /^(?:Search result types|搜索结果类型|搜索结果类别)$/iu.test(list.ariaLabel ?? "")))
        continue;
      const selected = tabs.find((tab) => tab.getAttribute("aria-selected") === "true");
      if (selected && !chats.disabled && chats.getAttribute("aria-disabled") !== "true")
        return { dialog, list, input: input2, chats, all, selected };
    }
    return null;
  }

  // features/site-tools/search.ts
  var search = {
    id: "search-default-chats",
    name: tr("搜索默认选聊天"),
    description: tr("打开官网全局搜索后默认查找聊天，本次搜索可随时改选全部或其他分类。"),
    start(ctx) {
      const handled = /* @__PURE__ */ new WeakSet();
      const composing = /* @__PURE__ */ new WeakSet();
      const apply2 = (element2) => {
        if (element2.matches('[role="dialog"][data-state="closed"]')) {
          handled.delete(element2);
          return;
        }
        const dialog = element2.closest('[role="dialog"]');
        if (!dialog || handled.has(dialog)) return;
        const filters = searchFilters(element2);
        if (!filters || composing.has(filters.input)) return;
        handled.add(dialog);
        if (filters.selected === filters.all) filters.chats.click();
      };
      onElements(ctx, SEARCH_FILTER_MOUNT, apply2, [
        "data-state",
        "aria-selected",
        "disabled",
        "aria-disabled"
      ]);
      const capture = { capture: true, signal: ctx.signal };
      ctx.doc.addEventListener(
        "compositionstart",
        (e) => {
          if (e.target instanceof ctx.win.HTMLInputElement) composing.add(e.target);
        },
        capture
      );
      ctx.doc.addEventListener(
        "compositionend",
        (e) => {
          const input2 = e.target;
          if (!(input2 instanceof ctx.win.HTMLInputElement) || !composing.delete(input2)) return;
          ctx.win.queueMicrotask(() => {
            if (!ctx.signal.aborted && input2.isConnected) apply2(input2);
          });
        },
        capture
      );
      ctx.doc.addEventListener(
        "click",
        (e) => {
          const tab = e.target instanceof ctx.win.Element ? e.target.closest('[role="tab"]') : null;
          if (!tab) return;
          const filters = searchFilters(tab);
          if (filters?.list.contains(tab)) handled.add(filters.dialog);
        },
        capture
      );
    }
  };
  var search_default = search;

  // features/site-tools/index.ts
  var siteTools = [
    history_default,
    sidebar_default,
    search_default,
    dots_default2,
    clean_links_default,
    reply_bar_default2,
    branch_tabs_default,
    toolCards
  ];
  var site_tools_default = siteTools;

  // main.ts
  var groups = [
    models_default,
    sending_default,
    input_default,
    image_drop_default,
    reading_default,
    images_default,
    navigator_default,
    site_tools_default
  ];
  var features2 = groups.flatMap((group) => "id" in group ? [group] : group);
  function isDevelopmentTab(win2) {
    if (new URLSearchParams(win2.location.hash.slice(1)).has("cgt-dev"))
      win2.sessionStorage.setItem("cgt-dev", "1");
    return win2.sessionStorage.getItem("cgt-dev") === "1";
  }
  function boot(win2) {
    if (win2.top !== win2) {
      startYouTubeWheel(win2);
      return;
    }
    if (win2.location.hostname !== "chatgpt.com" && win2.location.hostname !== "x.com") return;
    if (isDevelopmentTab(win2) !== false) return;
    if (win2.location.hostname === "x.com") {
      if (win2.__chatgptToolboxImageSource === "5.1.1") return;
      const stop = startImageSource(win2);
      win2.__chatgptToolboxImageSource = "5.1.1";
      win2.addEventListener("pagehide", (event) => {
        if (!event.persisted) stop();
      });
      return;
    }
    if (win2.location.hostname !== "chatgpt.com" || win2.__chatgptToolbox?.version === "5.1.1")
      return;
    win2.__chatgptToolbox = startToolbox(win2, features2);
  }
  boot(typeof unsafeWindow === "undefined" ? window : unsafeWindow);
})();
