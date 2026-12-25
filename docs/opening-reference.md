# 开场追捕、转场与首次收押核对

本笔记以本机 REA 导出的 Unity 场景、时间轴、配置和 DLL 反编译结果为依据。没有运行原应用，也没有测量设备实况。下文只记录当前导出版本的触发条件和演出节奏，供武士版样稿与实现评审使用。

**首次追捕有两处强制点按。** 第一次点马，第二次点已掉进泥坑的犯人。抛绳、命中、落泥都在两次点按之间自动演出。现有开场时间轴没有发射前选目标、瞄准拖线、在泥坑中连续点按的证据。玩家在室内才获得明确的走动教学，之后还需清洗和押送。

## 如何复核

根目录为 `E:/REA/sheriffwars/`。下文使用以下路径缩写，行号以本机反编译导出为准。

| 代号 | 位置 |
| --- | --- |
| A | `unity_project/ExportedProject/Assets/` |
| R | `A/Gameplay/Tutorial/Res/` |
| M | `A/MonoBehaviour/` |
| T | `hotfix_src/Gameplay.Tutorial.decompiled.cs` |
| P | `hotfix_src/Gameplay.PoliceStation.decompiled.cs` |
| C | `hotfix_src/Gameplay.Common.Core.decompiled.cs` |
| 原 DLL | `hotfix_dll/Gameplay.Tutorial.dll`、`Gameplay.PoliceStation.dll`、`Gameplay.Common.Core.dll`、`Gameplay.Config.dll` |

用场景中主 PlayableDirector 的 Timeline 资源引用，依次核对轨道、片段、激活对象、相机绑定和动画曲线。以下秒数均为**各自场景内的本地时间**。音效事件是定位动作的参考点，动作姿势的精确帧仍需实机或编辑器逐帧复核。相机位移为父子节点局部曲线，只用于判断机位变化方向和区间。

## 启动与切场

1. `T 117049–117074 ResolveWillPlayIntro` 先检查强制重播。正常新档需要未开启 SkipCg，未设置 Intro_VideoPlayed 或 TutorialPort.IntroCgPlayed，且没有已开始、已完成或其他引导进度。
2. `T 113543–113655、114650–115163` 在加载页处理场景包、着色器预热等工作。等待启动问卷关闭和加载条完成，`WaitUntilProgressFullAsync(15f)` 给出等待上限。启动页视频停止后先用 `MaskBgPanel.CoverAsync(0)` 盖住画面，再撤出加载页。15 秒不是固定片头长度。
3. 代码依次进入 `CGScene`、`CGScene2`、`CGScene3`。前两场揭幕前先求值，切场用 0.5 秒遮罩盖入和 0.5 秒揭开。第二场结束后 `IntroPostCg2Flow.RunAsync` 直接接第三场，第三场先在遮罩下预跑约 0.5 秒再揭开。见 `T 114940–115111、17202–17437`。未见中间插入独立的嘉年华玩法。
4. 成功播放后记录 Intro_VideoPlayed，调用 ReportIntroCgPlayed，揭开室内画面并恢复游戏。见 `T 115012–115018、115123–115163`。初始场景配置 `A/Gameplay/Common/Res/GameRes/ScriptableObjectCofig/InitialSceneConfig.asset` 中 activeSceneType 为 1，interiorSceneLocation 为 PoliceDepartment。第四段独立演出要等首次收押完成后才触发。

| 场景位于 R/Scenes | 主时间轴 | 主镜头名义时长 | 镜头动画 |
| --- | --- | --- | --- |
| CGScene.unity | `R/AllSource/Main05_C001_Timeline.playable`，30 fps | 33.300 秒 | `R/GameRes/Animations/AN/coo1/Take 001.anim` |
| CGScene2.unity | `M/Main05_C002_Timeline.playable`，60 fps | 19.700 秒 | `R/GameRes/Animations/AN/c002/Take 001_10.anim` |
| CGScene3.unity | `M/Main04_C001_Timeline.playable`，60 fps | 47.633 秒 | `A/AnimationClip/Take 001_110.anim` |

三个相机片段的 GUID 依次为 `759093641853c8e48aba94c22b397cf7`、`e87043746821b26448319d65818d51ee`、`6bf8065e66aedec47a2997b06572d1cf`。相机曲线采样为 30 fps，传感器 36 × 24 mm，焦距 35 mm，第一场相机视场角约 37.85°。三段主镜头名义长度合计约 100.633 秒。点按冻结、跳过片段尾部、预跑、对话阅读和实际加载耗时都会改变从启动到交接的总时长。

## 第一场 · 加油站抢劫与追捕

| 本场秒数 | 事件、镜头和输入 |
| --- | --- |
| 0.333、0.600 | 两次枪口点光各约 0.067 秒，拟声字各约 0.5 秒。0.533 有惊叫事件。 |
| 3.700–4.600 | `group13/CAM` 等父节点移动，`ry/rx/zz` 局部 z 从约 9496.8 收到 3138.1，由环境全景靠近对话位置，随后相对稳定到 15.1。 |
| 5.300–8.700 | 店员头顶气泡。7.500 刹车，7.533 哨声，8.800 车门。 |
| 9.000–15.000 | 警长、店员、警长依次在 9.000–10.767、11.000–13.167、13.167–15.000 出现头顶气泡。9.733 有马声，10.400 有脚步。前四条均为 kind 0，clickToAdvance 关闭。 |
| 15.100–15.900 | 镜头转向马，局部 z 从 3138.1 收到 2500。 |
| **15.667** | **第一处点按**。手指指向 `PN_skin_AnimalMa01Lo`。片段名义 1 秒，命中后跳过剩余部分，接约 16.667。 |
| 16.800–18.867 | 16.800 脚步，18.167 上马事件，18.833 马叫，18.867 开始奔跑循环，至 28.167。 |
| 18.900–28.700 | `group5` 开始平移，20.300–21.100 明显转向后跟随。21.092–28.167 有一串地面效果。23.400–28.500 叠加 `group11` 调整，抛绳和落泥后机位趋稳。 |
| 24.733–28.033 | 24.733 取绳，24.933 甩绳，27.567 抛出，28.033 命中。这四个运动节点以音效事件定位。中间没有等待选目标的 UI 片段。 |
| **28.200** | 犯人和钱袋的干净版本同步切为 `_niba` 泥污版。泥浆飞溅 `_PNFX_An_nijiang` 约 0.417 秒，`_PNFX_An_nijiangIdle` 留到 33.300。 |
| 28.333–30.000 | 犯人头顶气泡，自动播放。 |
| **30.367** | **第二处点按**。手指绑定 `PN_skin_ManTufei08Lo`，此时画面已切至泥污版本。片段名义 0.667 秒，命中后原位续播。 |
| 30.533–33.300 | 30.533 下马，31.133 步行，32.300 捆绑，随后结束。 |

### 点按的判定与冻结

- 核对 `M/Fte Ui Track.asset`、`M/FteUiClip.asset`、`M/FteUiClip_0.asset` 及 `A/Gameplay/Common/Res/AllSource/Effects/_PNFX_Ui_HandPrompt_Left_UP.prefab`。两次提示都在 UIRoot 中按目标世界位置取一次屏幕投影，第一次 x 偏移 −35，第二次零偏移。提示包含圈选与手指，HandEvent 局部矩形为 320 × 320 画布单位，实际屏幕范围受画布缩放影响。
- 全屏遮挡底层输入，clickToClose 开启，clickDelaySeconds 为 0.1，未发现这两处配置了自动超时。即便 waitUntilClosed 为 0，代码仍会 RequestDirectorFreeze。点击有效区域后释放冻结，第一处 skipRemainingOnComplete 为 1，第二处为 0。见 `T 8905–8908、9066–9070、9674–9680、10686`。等待期间角色仍可有待机表现。
- 事件定位见 `M/对话框.asset`、`M/one shot sfx_4.asset`、`M/loop_3.asset` 及各自引用片段。泥污切换见 M 下 `Activation Track (1)_10.asset`、`Activation Track (2)_8.asset`（人物），`Activation Track_7.asset`、`Activation Track (1)_9.asset`（钱袋），`Activation Track_6.asset`、`Activation Track (3)_8.asset`（特效）。

## 第二场 · 押回车辆

| 本场秒数 | 事件与镜头 |
| --- | --- |
| 0–7.200 | 警笛中骑马接近，约 0.9 停，1.433 下马，2.000–2.967、3.300–7.033 两段脚步。左右足迹从 0.05 延续至约 7.2。 |
| 7.333–10.900 | 推犯人上车，8.100 关门，8.733–10.900 走回。 |
| 11.033–14.866 | 双人半身像两句，左侧警长先说，右侧店主接话。此处相机基本停稳。 |
| 14.900–19.700 | 走向车辆至 17.133，17.567 关门，18.533 发动，19.667 哨声结束。 |

相机根节点主要移动区间为 0–1.3、3.7–6.2、9.3–10.7、15.6–16.5、18.2–19.5 秒。见 `M/对话_0.asset`、`M/FteDialogClip_4.asset`、`M/one shot sfx_3.asset`、`M/loop_1.asset`。

## 第三场 · 车辆抵达与进门

| 本场秒数 | 事件与镜头 |
| --- | --- |
| 0–15.300 | 行车。三段 kind 3 的 NarrationImage 在 1.500–3.333、4.433–6.333、7.000–9.667 出现。 |
| 9.100–18.200 | 镜头沿路跟进，14–16.4 减速。叠加 `group7` 横摇、`ZZ` 局部 z 从 8000 收到约 1626.1，`group2` 高度从 1215 降至 260，之后稳定。 |
| 15.100–17.167 | 停车，16.433 开门，17.100 脚步，17.167 关门。 |
| 19.533–40.600 | 七句半身像对话，右侧长者开头，左侧警长应答，交替至长者结束。 |
| 41.800–47.633 | 41.800 脚步，43.000 开门，44.333 推入，45.133 关门，45.433 和 46.467 有挣扎事件，最后一组足迹到 47.583。随后接室内。 |

轨道见 `M/歹徒.asset`、`M/半身像对话.asset`、`M/FteDialogClip_1.asset`、`M/one shot sfx_2.asset`、`M/one shot sfx_1.asset`、`M/LOOP_0.asset`。

### 入城时路边的议论

原工程的 `M/歹徒.asset` 串起 `M/FteDialogClip_0.asset`、`_3.asset` 和 `_2.asset`。三个歹徒质疑新官，画面按右、左、右交替，距底约 35%、50%、65%。这组片段没有指定跟随对象。人物先出现，文字晚约 0.15 秒淡入，退场时略向上移。见 `T 108946、109051–109146、109689`。以上依据导出的轨道和播放代码。

本作保留交错接话的节奏。主干道两侧的街坊会回头看囚车，气泡尖角随发言人的头部移动。初次入城七句议论，末句仍追问奉行敢不敢查赤鬼众。后来两趟押送分别有人愿意作证、主动带路。见 [街坊站位和对白](../src/engine/roadside.ts) 与 [后续事件](../src/story.ts)。

### 第二、三场的对话推进

两段半身像均为 kind 1，允许点按推进、显示继续提示并启用逐字播放，名义间隔 0.04 秒，实际还受语音时长和文字预算影响。DialogueLinePlayer 单句约 0.20 秒后允许操作，全局输入最小间隔 0.10 秒。未写完时点击补全文字，约 0.25 秒冷却后再点翻页或进入下一句。组结束时可跳过片段剩余时间。输入门控支持鼠标按下、触摸和空格。自动推进可配置。

见 `T 3260、7885–7954、104923–105119、105792–105825、106602`。片段里还保留 1.45 和 3.95 秒的 clickDelaySeconds 隐藏字段（`T 3205`），未核实当前播放逻辑消费它们，不能据此设置强制等待。

## 进入室内后，怎样接到首次收押

引导行来自 `A/Gameplay/Config/Gen/game/bytes/TutorialGuideDirection.bytes`。字段定义见 `hotfix_src/Gameplay.Config.decompiled.cs 37947` 的 CTutorialGuideDirection，动作枚举见 `T 21641`。

| 引导号 | 条件与操作 |
| --- | --- |
| 100、200、250 | 角色 30 靠近玩家到约 1.5 的距离，对话后接第 93 组台词。 |
| 270、300 | 约 1.5 秒把镜头引向办公室。ShowSwipeHint 提示在下方 y −200，缩放 0.7。累计移动 3 米后撤提示并推进，见 `T 46559、55694–55710`。 |
| 400、410 | 老守卫按预设移动。玩家进入 AtTheEntranceOfTheOffice 约 2.5 距离后自动停步。配置含 stop_hold 为 3，未据此判为固定停留时长。 |
| 420、425 | KickCriminal 处理办公室门和 SheriffOfficePrisonerDropOff 放人点。延迟 0.5 秒后玩家走向座位。 |
| 430 | 任务 5000。隐藏常规 HUD，等待 UIWashWnd 关闭。 |
| 435、437、440、445 | 起身停留 0.5 秒，移动、LeadCriminal 重新带上犯人、回办公室门口。两段移动各有 20 秒超时配置。 |
| 450 | 对话组 1，idle_hint 为 3，进入任务 10000。接下来需要玩家将犯人实际送进收押区。 |
| 525、600、750、825 | 同时满足 GuideFinished 450 与事件 31 PlayerDeliveredToHolding 后续接两段各 0.6 秒效果，第二段带 0.1 秒延迟，接 0.7 秒跑动和第四场切入。枚举见 `C 64632`。后续见[新手引导与十区事件核对](reference-events.md)。 |

### 清洗手势

`A/Gameplay/PoliceStation/Res/GameRes/Prefab/UIPrefab/Wash/UIWashWnd.prefab` 的实例配置给出 BrushRadius 0.162、WashStrength 0.773、CompleteThreshold 0.80。按住拖动清洗，松手暂停并保留进度。累计操作 6 秒有兜底，仍有不足时约 0.8 秒自动补齐，片段淡化约 0.2 秒，结束保留约 0.45 秒。未见单纯闲置 6 秒就通关的逻辑。脏污、冲洗、完成各有视频配置。污迹与足迹处理见 `P 27303、93395–93433`，窗口逻辑见 `P 97766–97780、98151–98291、98542、99523–99537`。

## 样稿核对重点

可优先检查点马时马身轮廓和手指是否容易识别，追逐转向后能否看清落点，溅泥后人物与钱袋能否同时读清，以及第二次手指是否落在已被套住的人身上。室内首帧还要能区分办公室放人点和后续真正收押的目的地。各镜头在新场景中的世界坐标、遮挡和屏幕点位需按新地形与画幅重验。
