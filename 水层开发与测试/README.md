# 透明水层版

在原版根目录执行以下命令，日常运行仅需整个「开心鲈鲈-透明水层版」目录。构建输入是根目录下的原版 resources/app/app/bundle.js。不要编辑生成的透明水层版 bundle.js。

```powershell
node .\水层开发与测试\build.cjs
node --test .\水层开发与测试\*.test.cjs
```

- 透明水层版 resources/app/shared/life.cjs 是两端共同的养成和拟饵规则。build.cjs 会把此文件嵌入游戏，变更后需要重建。shared/sport.cjs 管理挑战、装备和战绩。
- 水层开发与测试下的 school.js、entry.js、input.js 负责鱼群及输入。patch-rigs.cjs 与 patch-angling.cjs 负责新增模型和作钓，patch-photo.cjs 管理同种鱼获和照片。补丁要求锚点唯一。
- 主进程和窗口通信在透明水层版 resources/app/electron。选择窗口为 picker.html，路亚中心为 angler.html。新增业务界面只读取专用接口。
- 只在重新生成鱼体简化模型时才需要安装本目录 package.json 中的 meshoptimizer。运行透明水层版不需要安装依赖。

## 鳜鱼

mandarin-model.js 按定稿的侧面轮廓和横截面创建鱼身、下颌和鱼鳍，绑定共享骨架。鳜鱼外观定稿.png 与发布目录 resources/app/app/assets/mandarin-pattern.png 内容一致。更换图片时需要同步核对模型中按像素定位的轮廓和纹理坐标。旧五鱼存档首次载入时新增一条暂停的鳜鱼，保留原上屏名单。

## 固定水面

School.waterArea() 使用 workArea 的实际坐标，返回下方 45% 区域。Swimmer.field 和 swimBounds 仅在路亚模式下使用此区域，巡游和喂食沿用原有范围。water-overlay.js 绘制水线、固定在右侧的鱼竿和钓线。School.waterTip() 只依赖工作区，castTarget() 使用按下鼠标时的屏幕坐标，水面上方的点击投影到水线。收饵目标是固定竿梢下方的近水面位置，咬饵后的控线仍用真实鼠标。rigs.js 通过 ctx.water 处理入水、贴水和底部边界。任何一处修改后都要重新构建。

## 隔离验收

运行时验收从本机临时目录中的空存档开始，按场景分别保存截图、日志、照片和 state.json。检查 [qa] script= 报告和业务断言。每组的前后两项请在同一次命令中运行，否则无法验证重启效果。以下命令都在原版根目录执行。

```powershell
node .\水层开发与测试\verify-release.cjs selection selection-resume
node .\水层开发与测试\verify-release.cjs rig-check
node .\水层开发与测试\verify-release.cjs water-check water-bites water-preview
node .\水层开发与测试\verify-release.cjs career-check career-resume
node .\水层开发与测试\verify-release.cjs landing resume
node .\水层开发与测试\verify-release.cjs mandarin-check mandarin-preview preview
node .\水层开发与测试\review-windows.cjs
```

不带参数时执行单机回归场景，水层专项测试请使用带场景名的命令。输入测试会推进游戏模拟时间，环境、模型渲染、照片合成和 IPC 存档均走本机透明水层版。单次通过不能证明所有显卡与长期运行的表现。