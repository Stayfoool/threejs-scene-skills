---
name: threejs-trees
description: 在 Three.js 浏览器场景中创建、移植或调优程序化风格化树木。适用于樟树、榉树、水杉、松树、灌木和垂柳的树形、叶片、树冠受光、近远细节、微风与同步树影。Use for procedural Three.js trees and foliage.
---

# Three.js 风格化树木

先看项目采用的渲染器、单位、光照方向、地面高度及动画循环。根据镜头距离选择树种和预算。若用户只需要评审或解释，直接说明影响画面的参数和验收办法。

## 接入

- 在使用 WebGLRenderer 的浏览器项目中，将 [assets/trees.js](assets/trees.js) 和随附的 [LICENSE](LICENSE) 放进目标模块目录，沿用项目的 `three` 依赖。示例验证版本为 0.180.0。纯 HTML 页面需用 import map 把 `three` 映射到 `three.module.js`，通过 HTTP 打开页面。使用构建工具时可直接解析包名。文件通过 Canvas 2D 现场绘制枝叶。涉及服务端渲染时在客户端挂载后调用。
- 在目标项目已有循环中调用更新。下例假设入口与模块同目录，时间来自 requestAnimationFrame，单位为毫秒。按场景坐标调整树根。保留项目原有的相机和渲染调用。

```js
import { createTree } from './trees.js';

const tree = createTree({ type: 'willow', height: 6, seed: 23 });
tree.object.position.set(2, 0, -1);
scene.add(tree.object);

// 放进已有帧循环，在 renderer.render 之前执行
tree.update(timeMs / 1000, camera);
```

- 需要树影时打开 `renderer.shadowMap.enabled`、方向光的 `castShadow` 和地面的 `receiveShadow`。把整棵树及投影区域放入阴影相机范围。传给 `sun` 的是树局部空间中指向光源的向量。移除树时调用 `tree.dispose()`。
- 若项目使用 WebGPU、点光源阴影或离线模型导出，先说明移植范围。该实现的风动依赖 WebGL 着色器和方向光深度材质。

远处需要成片防护林时，可单独复制 [grove.js](assets/grove.js)，导入 `createGrove` 后执行 `const grove = createGrove(); grove.object.position.z = -16; scene.add(grove.object);`。退出时调用 `grove.dispose()`。两排林带共用两次实例绘制，适合远景，近处继续用 createTree。林带尺寸由 groups、spacing、height 控制。

## 把握树形与风动

1. 先看轮廓。让子枝从父枝曲线上取点，保持渐细、适度弯曲。樟树保留低处分叉间的空隙。垂柳用同一条曲线从枝端外拱到柳梢，沿途连续铺叶，避免顶部堆球再接垂直条带。
2. 用叶簇局部法线与树冠整体法线混合。树顶偏黄绿，背光内部偏青绿。默认不按镜头角度叠加金色透光。
3. 固定木质骨架。让叶簇和附属独立叶围绕同一连接点小幅转动，柳条越靠近末梢越柔软。让颜色和阴影通道共享时间与变形函数，透明裁剪阈值一致。
4. 调参、适配远景或排查问题时读 [references/tuning.md](references/tuning.md)。在用户目标场景中实测。做视觉改进时逐项保留同种子、同机位、同光照和同一时刻的前后对比，风动用同时间轴的循环动图。说明测过的设备或渲染器、适用距离和剩余限制。

## 设计与技术参考 · Credits

感谢 `@blendi`、`@rehan`、`@pmar` 和 `@nick` 创作的 [Small Magic](https://patch.gg/games/blendi/small-magic)。我们参考了作品中的植被层次和枝叶动态，也阅读了 [v2.2.1 公开源码镜像](https://github.com/alan313313/small-magic)，研究叶簇布局、树冠受光和远景简化。本篇基于 Three.js 独立实现。

Inspired by and technically informed by Small Magic. Independently implemented using Three.js.
