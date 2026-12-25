# 赤松奉行所 · 角色

[打开人物帐](index.html)　[浏览全身像和百工名册](roll.html)　[姓名与读音](names-ja.md)　[数量依据](reference/README.md)

## 身份与命名

每位角色有中文全名、日文写法与假名读音。工匠用姓氏、名字里的汉字让玩家联想到手艺。木下喜兵卫、杉本伊织属木作，舟木善六造船，稻田庄助种稻，田畑春吉务农，桑原静养蚕，金山井助掌矿，仓田宗安守库。口语对白保留景久、弥七、阿稻等称呼，任免与名册用全名。兼岗角色以岗位为准，例如老牢番源藏在医馆值守时显示为医师。

角色身份在 [roster.js](roster.js)，游戏任用从 [workers.ts](../../src/workers.ts) 读取。职人名册分为主城三人、四馆四人及城下三十一人。名册中的岗位数和原始职业立绘数分别计数。

## 资源

| 文件 | 范围 |
| --- | --- |
| [busts](busts/) 与 [avatars](avatars/) | 76 张透明胸像和对应方形头像。包括 25 张百工、38 张剧情基准名额和 13 张补充造型 |
| [full](full/) | 141 赤松景久、132 清水千代、139 大场源藏、149 松井弥七、135 穗积稻和 142 坂井玄次。用于家臣修行 |
| [models/index.json](models/index.json) | 99 套 GLB，分别含待机、走、跑、抛绳和一张静态脸贴。姓名、读音、外形尺寸与贴图路径见索引 |
| [stickers](stickers/) | 99 张透明贴图，每张横排 8 格，每格 40 × 40。依次为常态、放松、战斗、受伤、闭眼、三组口型。运行时用 face.js 切换 |

76 个基础造型中，庄司忠信、朝仓义胤、坂井玄次和松井弥七各有两张，所以是 72 人。另有 23 套在押和劳作换装，沿用本人的胸像。12 名收押对象的常服、囚服、工装加一套木场出役共 37 个造型，已计入总数。

## 复验

从项目根目录运行以下命令。透明原画与尺寸不随模型导出改变。

```sh
node art/edo-cast/busts.mjs
node art/edo-cast/export.mjs
node art/edo-cast/build.mjs
node art/edo-cast/check.mjs
node art/edo-cast/roll.mjs
npm run build
node tests/roster.mjs --capture
```

胸像拆分时 `paintings/bust10.png` 最后覆盖 107、113、124、176。前期研究稿不进入游戏。
