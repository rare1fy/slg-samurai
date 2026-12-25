# 押送、提审与工坊交接

## 本机参考

核对了 Sheriff Wars 的本地导出 `E:/REA/sheriffwars/hotfix_src/Gameplay.PoliceStation.decompiled.cs` 和 Unity 配置表 `Assets/Gameplay/Config/Gen/game/bytes/const_config.bytes`。数值也可在同工作区 `../slg/public/data/x21-compiled.json` 的 `police_station_*` 条目中查到。下表记录静态代码行为。

| 环节 | Sheriff Wars | 武士版 |
| --- | --- | --- |
| 轨迹 | `LeaderTrail` 约 48257 行。每移动 0.15 记点，保留 20 的弧长，单帧位移超过 3 就重置 | `src/path.ts` 保留转角，沿折线从当前脚底回溯。遇到换场或换人从当前可走的邻近位置重新起跟 |
| 跟随 | `Criminal` 约 23861 行。首位距领队 1.5，后续每人增加 1.2。导航每 0.1 秒检查一次，目标变化不超过 0.2 时无需重新寻路。常规追赶取领队有效速度的 1.3 倍 | 每条绳当前牵一人。按实际移动量逐帧插值，0.1 秒和 0.2 位移门限用于稳定行走朝向。普通追赶上限 1.3 倍，急转避让时允许更大的横向步幅 |
| 接人及停步 | `BindFollowOnCarrierMove` 约 24235 行。指定交接先绑绳，移动 0.3 后才启动。停下时转向领队 | 正常交接保留起步余量，过近或过远时优先保证两人间距。停步转向每秒最多一圈 |
| 绳子 | `EscortRope` 约 34524 行。动作完成后读取两端锚点，12 段二次曲线，控制点下移 0.5，中部实际下垂 0.25 | `src/engine/tether.ts` 在姿态结束后读取右手和双腕中心，用单个网格连续更新。正常下垂 0.25，近距离缩短垂度。直径按本项目手腕比例取 0.074 |

## 回归检查

在项目根目录分别运行以下脚本。审讯的可视检查用本机 Chrome，可加 `--capture` 保存画面到 `.local/hearing-review/`。

- `node tests/escort.mjs` 检查不同帧率、急转、转角弧长、读档、停步和绳端位置。
- `node tests/custody.mjs` 检查收押、押运和逐段行走。
- `node tests/interrogation.mjs` 检查两次主线对坐、气泡读条、对白和巡查离席。
- `node tests/workshop-door.mjs` 检查正向与反向通行、手动折返、两次交接和关门落闩。
