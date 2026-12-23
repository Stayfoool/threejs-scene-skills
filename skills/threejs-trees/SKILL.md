---
name: threejs-trees
description: 在 Three.js WebGL 场景中创建或调优程序化树木、灌木与远景林带。适用于红枫、银杏、樱花、垂柳、松树等树种的树形、四季、花苞、独立折面叶片、风动和同步树影，尤其适合排查树冠成团、近看像纸片和切换细节时树形跳变。地面花境与轨迹生长见 threejs-flowers。
---

# Three.js 风格化树木

先确认宿主的尺度、光照方向、树根位置、观察距离与渲染循环。只要评审时，指出最可能的成因及验证机位。做局部调整时保留宿主的地形、相机和控制器。

## 在已有场景种树

复制 [trees.js](assets/trees.js)、[species.js](assets/species.js)、[architecture.js](assets/architecture.js)、[foliage.js](assets/foliage.js)、[seasonal.js](assets/seasonal.js) 和 [许可](LICENSE)，保持五个模块相邻。只依赖宿主的 `three`，无需安装花卉篇。验证环境为 Three.js 0.180.0、WebGLRenderer、Y 轴朝上。Canvas 2D 在浏览器端绘制叶片。原生模块需用 import map 映射 `three`，通过 HTTP 打开。

```js
import { createTree } from './trees.js';

const tree = createTree({
  type: 'maple', form: 'waterside', seed: 42,
  season: 'autumn', age: 0.85, height: 6
});
tree.object.position.set(2, 0, -1);
scene.add(tree.object);

// 在宿主已有循环内、调用 renderer.render 之前执行
function tick(timeMs) {
  tree.update(timeMs / 1000, camera);
}
```

树根在组原点。偏向水面的方向默认为局部 +X，按岸线旋转组。传入的 `sun` 为局部空间指向光源的非零向量。开启方向光投影、地面接影和渲染器阴影，确保阴影相机覆盖树冠与投影范围。替换或移除时调用 `tree.dispose()`。

## 按需求选择

1. **先认树种，再定姿态。** 用 [树种图鉴](references/species.md) 选叶形、花期和分枝习性。用 [树形设计](references/tree-forms.md) 决定主干、偏冠与成熟度。需要个体差异时换 `seed`，移栽与换季沿用原种子。四季和开花程度是创建参数。
2. **树冠成团或侧看像纸。** 先用 `tree.setSkeleton(true)` 看主干和空隙，恢复后在同一枝头检查正面、侧面与仰视。对照 [叶片与花朵](references/foliage.md) 检查同枝相邻三片叶的实际夹角、折面、枝叶连接及近景替换。逐档确认每个叶面只承载一片叶。松树以短针束为单位，检查束间错角和侧梢连接。春樱以 `bloom` 设定开花程度，花境绘制交给花卉篇。
3. **近远切换或成片布置。** 查看 [调参与性能](references/tuning.md)。多树可用 `updateTrees(trees, seconds, camera, 2)` 统一分配近景。远处整片林带可单独复制 [grove.js](assets/grove.js)，使用 `createGrove()`、`scene.add(grove.object)`、`grove.dispose()`。

## 交付检查

固定种子、光照、镜头和时刻，一次切换一个条件。核对换季与切档后主分叉保持原位，花苞与开放花共用花托，摆动时木质枝不漂移、柳梢和投影同步。视觉修改提供同机位对照，风动使用同时间轴。报告实际设备、渲染次数和三角形数，注明适用距离。WebGPU、点光源阴影和静态模型导出需单独适配。

## 设计与技术参考 · Credits

感谢 `@blendi`、`@rehan`、`@pmar` 和 `@nick` 创作的 [Small Magic](https://patch.gg/games/blendi/small-magic)。我们参考了作品中的植被层次和枝叶动态，也阅读了 [v2.2.1 公开源码镜像](https://github.com/alan313313/small-magic)，研究叶簇布局、树冠受光和远景简化。本篇基于 Three.js 独立实现。

Inspired by and technically informed by Small Magic. Independently implemented using Three.js.

感谢 AMIX · Haruki Tominaga 的 [FABOTANIC](https://amix-design.com/tl/fab-botanic/lang_en/)。它对树种差异、分枝姿态、叶片形态与季节变化的呈现，启发了本篇的树形预设和枝头观察设计。树木几何与纹理由本仓库的程序独立生成。

Special thanks to AMIX and Haruki Tominaga for [FABOTANIC](https://amix-design.com/tl/fab-botanic/lang_en/). Its exploration of plant forms and seasonal variation inspired our tree presets and close-up foliage studies. We implemented the geometry and textures independently in Three.js.
