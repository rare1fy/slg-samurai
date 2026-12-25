# Last Asylum 主城与室内交互核对

依据本机 `E:/REA/last_asylum/` 的静态导出。安装包版本 1.0.134，设备资源版本 1.0.933，见 `README.md` 第 13、19、52、58–59 行。下列数字来自脚本、预制体与图集，未做实机逐帧测量。坐标为局部单位，图集尺寸为源像素。

| 代号 | 相对导出根目录的路径 |
| --- | --- |
| L | `lua/src/resourcesdata/luascript/` |
| C | `L/scenes/cityscene/` |
| M | `C/menu/` |
| A | `unity_project/ExportedProject/Assets/resourcesdata/scenes/cityscene/` |
| P | `A/prefabs/item_f/` |

## 什么时候显示名称和操作

| 事件 | 可核实的行为 | 文件与行号 |
| --- | --- | --- |
| 浏览主城 | 楼名初始化时隐藏。相机移动期间显示，排除跳转、引导镜头及 `canRoller` 为真的分支。停止后约 1.5 秒收起。正在开盘的楼和临时负编号建筑不重复出牌。 | `C/buildingcomponents/BuildingInfoName.lua` 4–10、40–49，`C/MainCityManager.lua` 843–871、900–910，`C/buildings/BuildingBase.lua` 718–724 |
| 点击普通建筑 | 先检查切换、破损和修复条件。普通分支聚焦建筑，用其菜单锚点展开功能盘。再次选中同一栋楼不重开。选中时单独显示名称和等级，收起该楼原有名称与顶端提示。 | `C/buildings/BuildingBase.lua` 667–733，`C/MainCityManager.lua` 734–744，`M/CityBuildingMenu.lua` 73–109、112–149 |
| 选择功能或取消 | 普通模式点外围区域关闭。点功能先关闭菜单，再向建筑分发操作。原气泡仍有效则重新显示，否则重算。 | `M/CityBuildingMenu.lua` 168–192、214–218、334–348，`C/buildingcomponents/tips/BuildingInfoTop.lua` 127–138 |
| 主界面显隐 | 开盘请求收起主界面，普通关闭请求恢复。切换选中楼时可跳过中间的恢复请求。主界面默认等 3 次更新计数后再处理，常规过渡使用动画组 1000、1001。引导、室内场景和强制显示参数可改变结果。 | `M/CityBuildingMenu.lua` 58–60、109、189–191，`L/eyu/logic/ui/panel/main/UIMainExtends.lua` 96–172 |

## 功能盘的两种表现

- **普通建筑**使用下弧。最多 5 键，以正下方为中轴，半径 3.51，间隔 26°，整体上移 0.26。每键由中心向外移动并从零放大到 1.3 倍，历时 0.3 秒，依次错开 0.05 秒。约在 65% 时达到目标的 104.5%，再回落。见 `M/CityBuildingMenu.lua` 234–278、294–322，`M/CityBuildingMenuItem.lua` 29–44、62–79，`P/BuildingMenu.prefab` 234–331。
- **放置建筑**使用无底横排。临时编号 −1 只显示取消和确认。按钮中心横向间隔 1.6，纵坐标 −2.75，固定缩放 1.3，关闭上述位移和缩放动画。见 `C/buildings/BuildingCreate.lua` 74–83，`M/CityBuildingMenuBtnType.lua` 270–284，`M/CityBuildingMenu.lua` 87–95、287–292，`M/CityBuildingMenuItem.lua` 46–60。
- **功能取舍**先按建筑编号、可派工条件、功能解锁和队列状态筛选。施工或求助中可显示加速，空闲且未满级可显示升级，存在详情配置才加入详情。可用项按排序值升序，同值按键名排序。详情 100、城堡增益 200、升级 300、施工加速 400、默认 500、工人总览 600、派工 1000。见 `M/CityBuildingMenuBtnType.lua` 270–284、316–335、537–568，`M/CityBuildingMenu.lua` 96–108，`lua/src/resourcesdata/gamedata/basedb_f/basedata_jit/HomeCircularMenuList.lua` 25–50、74–78、186–215。
- **图形**按钮隐藏通用底图，使用功能图标和下方短名。普通升级、工人图标约 112 × 111，蓝圆主色约 `#4B91D2`，浅色剪影约 `#E1F4FA`。共用底板为淡弧形阴影，中心下沿透明通道约 41/255。见 `M/CityBuildingMenuItem.lua` 12–18、34–44，`P/BuildingMenu.prefab` 757–758、804。图集 `A/buildings/city_ui.png` 对应同目录 `City_Btn_Upgrade_menu.asset`、`Map_Btn_Worker_menu.asset`、`pic_hxcd_rukoudi.asset`。图集采用紧密拼排，采色须排除矩形内的相邻图形。

## 建筑顶端气泡与竣工确认

普通提示按类型更换图标和底图，只有指定队列类提示显示计时，免费提示有单独文字开关。见 `C/buildingcomponents/tips/BuildingInfoTop.lua` 139–215。

1. 进入待确认状态时，关闭该楼功能盘，停止施工特效，隐藏等级和常规顶栏。竣工效果就绪后启用独立确认热区，停用建筑本体点击。见 `C/buildings/BuildingBase.lua` 876–902。
2. 点锤子受引导和 500 毫秒防连点限制。普通路径提交验收请求，关闭确认热区。退出效果时恢复顶栏、等级和建筑交互。破损的一级城堡有独立引导分支。见同文件 500–528、568–597。
3. 带地块配置的竣工特效挂在楼顶锚点，缩放 1.5 倍。浅灰蓝圆角气泡带下尖角，内为银锤、棕柄和绿勾。启用的摇动动画延迟 1 秒，周期 2 秒，左右各 12°，前约 0.9 秒衰减回正。见 `C/CityConst.lua` 615–627、659–672，`L/scenes/cityscene_md/CityDefine.lua` 17，`C/effectcomponents/MDCityBuildingCompeleteEffectItem.lua` 20–33，`P/info_ComTopEffect.prefab` 209、227–314、436。对应 `A/buildings/pic_zjm_qipaodi_02.asset` 和 `icon_build_finish.asset`。
4. 神殿另有分项验收提示，使用 `HarvestConfirm` 类型。见 `C/CityBuildingTipType.lua` 3–6 和 `C/buildingcomponents/tips/MDTempleInfoTop.lua` 34、110、134–145。不同建筑的竣工资源不能一概而论。

## Idle 室内门牌

`L/gameplay/hotels/game/room/RoomController.lua` 第 36、40–81 行和同目录 `RoomCommonController.lua` 第 31、34–49、123–147 行均将门牌挂到房间自身的 `on/room/view/ui_door`。房号用精灵显示，一位数和两位数分别排版，按房间方向校正水平朝向。等级由独立的 TextMeshPro 节点显示。投料、钱堆和床位等交互点另行绑定。

这些证据能确认两类房间的场景门牌，不能推出所有房型在所有阶段都显示门牌，也没有证明每间房都配有常驻的屏幕悬浮名称条。

## 武士版的验收方式

功能与解锁条件以本项目已有玩法和 [Sheriff Wars 核对记录](story-flow-audit.md) 为准。这里使用 Last Asylum 的交互时机和排布参数，图标为本项目绘制的矢量图，显示尺寸按现有竖屏画布换算。没有引入参考游戏的图片、音频或专属建筑系统。

| 操作 | 玩家看到的结果 | 需检查的例外 |
| --- | --- | --- |
| 进主城、拖动地图、松手 | 默认无常驻楼牌。手动平移显示临时名称，松手约 1.5 秒后隐藏。 | 脚本切镜不主动亮牌。任务提示和资源泡有自己的显示条件。 |
| 轻触建筑，再点空地 | 功能盘随建筑移动，主界面和气泡暂时收起。点空地关盘，不进入面板或点到后面的地图。 | 触屏抬手可能再发一次点击，需防止开盘后立刻误关。 |
| 轻触天守阁，再点功能 | 已解锁时按升级、派工、进入排列。只提供当前可用的交接动作。 | 第 17、21、34 项完成后使用同一个天守阁引导泡。正式入口需完成 14246057。演示档按已有等级判断。城门不再进室内。 |
| 完成建造、修复或升级 | 一栋楼只显示一个锤子，普通菜单和产出泡让位。点锤后更新等级和任务。 | 主城计时到零后等待。分区保留即时施工，没有另加倒计时。刷新后仍可确认，重复点击不重复扣费或结算。剧情直接授予的设施不走普通修建。 |
| 在室内移动 | 保留门上的场景标志、地面路线、当前目标和交互进度，不为所有房间铺常驻文字。 | 当前目标离屏仍有方向提示。未移植参考游戏的房号、等级以及所有特殊房型。 |

可从 [菜单规则](../src/building-menu.ts)、[动画和触控](../src/building-view.ts)、[图标](../src/building-icons.ts)、[计时订单](../src/game.ts)、[分区修建](../src/campaign.ts) 和 [地图提示](../src/feedback.js) 复查。当前最多出现三项，未实装的专属功能不占位。界面收起和相机跟随仍使用本项目的更新循环。

运行 `npm run test:buildings` 可用独立浏览器上下文验证上述路径。截图保存在本机的 [天守阁](../.local/building-hq.png)、[制材所](../.local/building-mill.png)、[室内](../.local/building-interior.png)、[天守阁验收](../.local/building-ready.png) 和 [分区验收](../.local/building-district.png)。
