# 尖塔梗大王 V1.0

把日常经历变成《杀戮尖塔》一、二代的中文卡牌表情包。输入一句话，选个风格，生成带金色「XX了！」字幕的图片。默认在本地运行。

**[下载 V1.0 完整包](https://github.com/YueZheng-Sea-angle/SlaytheSpireMeme/releases/download/V1.0/SlaytheSpireMeme-V1.0.zip)** · [发布说明](https://github.com/YueZheng-Sea-angle/SlaytheSpireMeme/releases/tag/V1.0) · [给 Codex 的选牌说明](AGENTS.md)

![尖塔梗大王界面，左边输入自助餐经历，右边预览带框外字幕的五张牌](docs/preview.jpg)

## 同一个故事，三种讲法

点「减肥夜宵」就能试试这个例子。

> 准备减肥，但是晚上又吃了烧烤。

| 风格 | 选牌思路 | 本地示例 |
| --- | --- | --- |
| 精准还原 | 顺着时间讲完故事 | 斋戒了！狩猎了！狂宴了！悔恨了！ |
| 抽象发疯 | 把冲动夸大，再给自己找个借口 | 坚定不移了！贪婪了！疯狂进食了！自我修复了！ |
| 极简暴击 | 只留两张牌，一张铺垫，一张收尾 | 斋戒了！狂宴了！ |

风格适用于本地 AI、关键词和 API 选牌。本地模式切换风格会立即生成。API 模式要再按「生成表情包」才会发起请求。手动粘贴牌名或梗句时保留给定顺序和张数。

## 直接使用

解压整个工程，双击 index.html。请保留同目录的 assets 文件夹，建议使用新版 Chrome。默认离线运行，无需安装游戏、开发工具或填写密钥。

1. 写一段自己的经历，选好风格，点击「生成表情包」或按 ⌘ / Ctrl + Enter。首次推理需在本机加载中文模型。
2. 点「换一手」试另一套牌，或点击单张牌来换牌、移动、删除。「从牌库加牌」可补到八张。
3. 用「自动排版」或选择列数。点「保存 PNG」导出高清图，点「聊天 JPG」压缩至最长边 1680 像素。浏览器允许时也可直接复制图片，或打开大图保存。
4. 直接粘贴 1 至 8 个牌名或完整梗句，程序按原顺序制图。带空格的牌名可用回车分隔。「原版八连」恢复发掘、狩猎等八张牌的四列两排布局。

示例输入为「我今天找到一家好吃自助餐，结果不小心吃多了，差点交押金。」

> 发掘了！狂宴了！疯狂进食了！精神过载了！狂乱逃离了！

## 选牌方式

- **本地 AI 语义** 使用 [BGE-small-zh-v1.5](https://huggingface.co/BAAI/bge-small-zh-v1.5) 的 [Xenova 量化版](https://huggingface.co/Xenova/bge-small-zh-v1.5) 和 ONNX Runtime Web 1.17.3。程序按叙事顺序拆分句子，对每句检索牌名和生活场景的语义向量，综合关键词、直呼牌名和候选排序选牌。模型及索引随工程提供，推理在浏览器 Worker 内完成，复杂的否定、反讽和因果关系可能需要手动修牌。
- **关键词速配** 使用 beats.txt，适合不支持 WebAssembly SIMD 的环境。若本地 AI 加载失败，页面会明确提示并使用此模式。
- **API 选牌** 支持配置 Chat Completions 兼容模型，适合需要理解长故事的情况。设置见下文。
- **给 Codex 用**　在 Codex 中打开本工程，输入「用牌库玩梗，老板说最后改一版，然后要了第一版」。AGENTS.md 提供选牌约定。独立使用时可只给 Codex 一份 data/names.txt 和该约定。将返回的梗句粘回网页即可制图。

## 用生活标签找牌

「从牌库加牌」可以按生活分类筛选，也可以直接搜一个日常说法。搜“返工”能找到「回环踢」和「重构」，再选“职场”就只看职场联想。手里有牌时，点击牌名下方出现的分类或标签，就能挑一张相关的牌替换它。

[生活标签表](data/life-tags.json) 覆盖 890 个牌名，共 15 类、1,054 条关联。每个名字对应一个数组，第一项是分类，后面是生活联想词。这些标签是为玩梗写的，和游戏里的战斗关键词分开保存。Codex 可以直接读 JSON，或用 SQLite 的 `life_tags` 表查询。

```sql
SELECT p.name, p.game, t.category, t.tag
FROM preferred AS p JOIN life_tags AS t ON t.name = p.name
WHERE t.tag IN ('月底', '返工', '透支睡眠')
ORDER BY t.tag, p.name;
```

## 素材与范围

data/faces.json 按牌名保存 890 个优先版本的牌面数据。牌面用专用画布重排，保留卡名、卡图、费用、类别、基础效果和卡框下方金色字幕。插画、牌框、字体、模型包都在 assets/。游戏素材属于 Mega Crit，工程面向本机同人制作。

一代采用 [Spire Archive 画面资料](https://github.com/nkhoit/spire-archive/tree/2a4175337d6e32fbf3a1a3f23027f5b6d03390ba/public/images/sts1) 和 [一代 Wiki](https://slaythespire.wiki.gg/wiki/Exhume) 的卡框。二代使用《杀戮尖塔 2》v0.115.0 的插画及界面素材，基础效果结合 Spire Codex 同版本资料。123 个名称只有测试画风，以 beta 标记。特殊长幅立绘按统一卡框截取上部。一些动态牌仅显示基础值或占位效果，无法模拟局内变化。例如「疯狂科学」采用攻击版，匕首系列采用基础说明。「堆肥」缺少简体中文效果，依据同版本英文译出。字体为思源宋体字形子集。三方许可见 licenses/。

## 牌库快照

- 一代包含 370 个条目，含不同职业的打击和防御、状态、诅咒及衍生牌。按 [一代 Wiki 卡表](https://slaythespire.wiki.gg/wiki/Watcher_cards) 核对范围，从 [Spire Archive 中文本地化](https://github.com/nkhoit/spire-archive/blob/2a4175337d6e32fbf3a1a3f23027f5b6d03390ba/data/sts1/localization/zh.json) 与 [卡表](https://github.com/nkhoit/spire-archive/blob/2a4175337d6e32fbf3a1a3f23027f5b6d03390ba/data/sts1/cards.json) 取名。排除 Impulse、Unraveling，补入 12 个特殊选项和衍生牌。部分一代 ID 是数据源使用的拼写。
- 二代以 v0.115.0 测试版中文本地化与 [Spire Codex 同版本清单](https://spire-codex.com/api/cards?lang=zhs&version=v0.115.0) 交叉核对。717 个 ID，匕首三种名称分别存储，共 719 条。未收录仅留在语言文件中的测试和废弃文本。原版范围，不含模组，不把普通升级的加号当作新名字。版本更新后需要重新核对。
- names.txt 为 890 个去重名称。cards.jsonl 和 cards.sqlite 的 cards 表有 1089 行。key 为唯一键，game 为代数，id 为来源编号，name 为中文名，pool 为来源牌池，type 为卡牌类型，variant 为名称变体。preferred 视图每个名字留一行，优先二代。同名多职业时该视图只选一个代表。

```sh
sqlite3 -readonly data/cards.sqlite "SELECT game,name,type FROM preferred WHERE name LIKE '%逃%';"
```

## API 设置

右上角打开「API 设置」。默认服务商为 DeepSeek，地址为 `https://api.deepseek.com`，模型为 `deepseek-flash`。也可输入其他模型名，如 `deepseek-v4-pro`。参考 [DeepSeek 首次调用文档](https://api-docs.deepseek.com/zh-cn/) 与 [密钥管理](https://platform.deepseek.com/api_keys)。

1. 填写 API Key。选择「自定义 · OpenAI 兼容」时，填写提供商的基础地址和模型 ID。支持 `https://example.com/v1` 和 `https://example.com/v1/chat/completions` 两种写法。程序只补齐末尾的 `/chat/completions`，请按提供商说明保留版本路径。地址中不要放密钥、查询参数或片段。远程服务使用 HTTPS，本机服务可使用 `http://127.0.0.1:端口/v1`。自定义服务若无需鉴权，可留空密钥。
2. 「测试连接」只发送固定样例，检查模型是否返回有效牌名。这一步可选，会产生一次模型请求，可能计费。保存设置本身不发请求。
3. 点击「保存并启用」，输入场景后点「生成表情包」。生成和换一手会发送情景、所选风格、命中的生活标签、去重牌名列表，以及换牌时的上一手。模型需返回包含 cards 数组的 JSON。程序校验名字、张数与重复项，出错时保留上次图片。手动输入合法牌序后点击生成可直接制图。
4. 可以在选牌模式中随时切回本地。网页只持久保存服务商、模型名和地址，密钥保存在当前标签页的 sessionStorage，刷新后仍可用。新开标签页可能需要重填。若浏览器禁止存储，设置仅在当前页面有效。切换服务商或修改自定义地址时需重新填写对应密钥。点击「清除设置」可清掉网页保存的设置并恢复本地 AI。密钥不会写入工程或导出图片。

### 本地服务与跨域

直接打开 index.html 时，网页会向指定服务发请求。若提供商不接受浏览器跨域请求，macOS 用户可以双击工程中的「启动本地服务.command」。服务由 Node.js 22 或更高版本运行，无需安装 npm 依赖。也可在工程目录执行以下命令。

```sh
node server.mjs
```

浏览器访问 http://127.0.0.1:4176/ 后在该页面重新配置接口。网页通过同源本机服务调用模型。只监听 127.0.0.1，按 Control+C 停止，可用 PORT 更改端口。

服务端可单独读取环境变量 DEEPSEEK_API_KEY 使用默认 DeepSeek 配置，或使用 MODEL_URL、MODEL、MODEL_KEY 三项指定兼容模型。服务端密钥不返回给网页，也不会转发到网页另行指定的地址。网页若同时有一套自定义设置，选牌模式中可单独选择「服务端 API」。清除网页设置不影响服务器环境变量。

```sh
curl -G http://127.0.0.1:4176/api/cards --data-urlencode "q=月底" --data-urlencode "category=钱包"
curl http://127.0.0.1:4176/api/meme -H 'Content-Type: application/json' -d '{"scene":"打算早睡，刷视频到了天亮","style":"short","ai":false}'
```

`GET /api/cards` 接受可选的 `q` 关键词和 `category` 生活分类，返回候选牌名。

`POST /api/meme` 的 `style` 可选 `faithful`（精准还原，默认）、`wild`（抽象发疯）和 `short`（极简暴击）。返回值包含 `cards`、`text` 和 `mode`。HTTP 接口默认使用关键词模式，浏览器另有内置语义模型。改为 "ai":true 可请求服务端配置的模型。previous 可传上次的卡名数组。情景长度为 1 至 500 字。

## 开发及测试

- 开发时建议使用 Node.js 22.14 或更新版本。重建标签表需要内置的 `node:sqlite` 模块。修改 `data/life-tags.json` 后执行 `node build-tags.mjs`。改动标签、场景、牌名或关键词时还应按下文重建离线索引。

- 修改 ui.html、core.mjs、api.mjs、settings.js、semantic.js、painter.js、encoder.js、beats.txt 或 data/faces.json 后，在工程内运行 `node build.mjs`。index.html 是构建产物。
- `node test.mjs` 检查牌名、三种风格、生活标签、示例句及模拟 API。开发环境安装 `npm install --no-save playwright-core@1.66.1` 后，用 `node browser-test.cjs` 验证 Chrome 离线推理、全部牌面文本和渲染、换牌、文件下载、HTTP 服务及模拟 API。另可运行 `node settings-test.cjs` 验证 DeepSeek 预设和自定义 API 设置，使用拦截请求和本机模拟服务，不消耗真实额度。日常使用不需要安装依赖。
- data/scenes.txt 保存自定义生活语义，每行用竖线分隔牌名和情景。修改后若需重建模型包，在工程内安装 `npm install --no-save onnxruntime-web@1.17.3`，将 Xenova 仓库中的 vocab.txt 和 onnx/model_quantized.onnx 放进同一目录，再执行 `node build-ai.cjs 模型目录`。无需重建即可直接使用现有离线模型。
- 更改卡牌数据时同步维护 names.txt、cards.jsonl、cards.sqlite、faces.json 和对应插画分组。更新语义索引后再构建页面。

首次加载时浏览器只读取当前图片用到的素材分组。要搬到另一台电脑，请复制完整目录。
