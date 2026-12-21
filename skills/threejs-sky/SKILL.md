---
name: threejs-sky
description: 为 Three.js WebGL 场景制作夏日轻云、暖橙晚霞、河谷、海岬、蓝调余晖、分层流动的全景天空，或只在远山和远坡树林添加山腰薄雾。Use for procedural skies, drifting cirrus, sunset cumulus and local mountain mist.
---

# 天空与云层

先确认渲染器、相机类型、主光方向、世界尺度与已有背景。优先保持项目现有渲染循环和光照。只做山腰薄雾时可直接跳到下半部分，无需加载天空。

## 选择画面

- 夏日用 `summer`。保留蓝天、轻盈蓬松的低云与较高的薄云，留出透气的空隙。主体大积云按需开启。
- 晚霞用 `sunset`。暖橙集中在低太阳附近，上空保留冷色。主体大积云初始位于太阳左侧。保留高低错落的云峰，收薄云底，让云下的天空透出来。避免整片天空染紫、云底压成乌云。
- 河谷用 `valley`，低云压到树线附近。海岬用 `cape`，默认带主体大积云。蓝调用 `blue`，把暖色限制在地平线，高空星点随云遮挡。运行时可调用 `sky.setMode("blue")`。
- 额外羽毛云 `feather` 和云边笔触 `brush` 均默认关闭。前者在着色器里已按原始新增量乘一次 0.4，使用布尔开关即可。基础高云独立保留。后者只适合需要细碎轮廓的变化版。

## 接入天空

将 [sky.js](assets/sky.js)、[banks.png](assets/banks.png)、[accents.png](assets/accents.png) 和 [许可证](LICENSE) 复制到项目，两个 PNG 与 JS 同目录。沿用项目的 `three` 包。纯网页需用 import map 映射 `three` 并通过 HTTP 加载。示例使用透视相机和 WebGLRenderer，验证版本为 Three.js 0.180.0。

```js
import { createSky } from './sky.js';

const sky = await createSky({ mode: 'sunset', origin: camera.getWorldPosition(new THREE.Vector3()).toArray() });
scene.add(sky.object);
// 放在已有渲染循环中，timeMs 是收到的毫秒时间戳
sky.update(timeMs / 1000);
```

上例假定项目已用 `import * as THREE from 'three'` 导入。固定起始 `origin`，相机移动时高低云产生不同视差。避免逐帧更新原点。天空使用世界方向，调 `yaw` 对齐光源，保持场景主光由宿主控制。请勿重复叠加已有天空网格。退出时调用 `sky.dispose()`。

## 可选山腰薄雾

复制 [mist.js](assets/mist.js) 和许可证。只传入远山及远坡树林专用材质。如果与前景共用材质，先为目标网格拆分材质并保留已有着色器定制。让山形、林色和近景保持原样。

```js
import { createMist } from './mist.js';

const mist = createMist([ridgeMaterial, distantPinesMaterial], { level: 36, width: 21 });
mist.update(timeMs / 1000); // 每帧、渲染之前
```

按山腰的世界高度和相机距离调参数。临时切换用 `mist.setEnabled(false)`，移除时用 `mist.dispose()` 恢复原材质钩子。一个材质只挂一次。

## 验收

固定机位、时间和光照，逐项给出 A/B 图。分层流动和薄雾分别用动图展示，测试薄雾时暂停云层。核查背面接缝、近景污染、山形与绘制次数。详见 [参数、复现和排查](references/tuning.md)。报告实际验证范围和仍需适配的渲染路径。

## 设计与技术参考 · Credits

感谢 [Kevin Ngo](https://x.com/kevin_t_ngo) 创作的 [What the Water Keeps](https://what-the-water-keeps.vercel.app/)。我们观察了作品中的积云构图、高空羽毛云、云边笔触和天空贴图的组织方式。本项目的云图由随附的 Python 脚本生成。本篇基于 Three.js 独立实现。

Inspired by the skies and texture organization in What the Water Keeps. Independently implemented using Three.js.
