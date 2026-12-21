---
name: threejs-river
description: 在 Three.js WebGL 场景中制作、移植或优化河流与浅滩。适用于卵石泥沙、水草浮叶与可选顺流起伏的调参、性能检查与动态对比。
---

# 河流与浅滩

先核对宿主的坐标、渲染循环、现有材质与目标镜头。以下默认值适合这套风格，按场景尺度和预算调整。只改局部时保留宿主布景，从示例提取相应部分。

## 在已有项目试用

复制 [river.js](assets/river.js) 与 [许可](LICENSE) 到项目。只依赖 `three`，示例验证版本为 0.180.0。使用 WebGLRenderer、透视相机和 Y 轴向上的坐标，场景已有半球光和方向光。通过 HTTP 加载，纯网页需用 import map 映射包名。下例加入一整组独立演示物件，先在空场景试用。

```js
import * as THREE from 'three';
import { createScene, chapter } from './river.js';

const effect = createScene({ seed: 22 });
scene.add(effect.object);
const [eye, target, fov] = chapter.views.all;
scene.background = new THREE.Color(chapter.background);
scene.fog = new THREE.Fog(chapter.background, ...chapter.fog);
camera.position.fromArray(eye);
camera.lookAt(...target);
camera.fov = fov;
camera.updateProjectionMatrix();
const flags = {bed: true, plants: true, flow: false};

// 在现有循环中调用 tick，传入场景开始以来的秒数，暂停时保持不变
function tick(seconds) {
  effect.update(seconds, flags, camera);
}
```

退出时调用 `effect.dispose()`。固定场景根节点在原点，缩放为 1。着色器内的距离和配色按示例设置，移植到带变换的父组时先统一相机与局部坐标。若项目使用后处理，检查输出色彩空间和雾色。

## 制作与调参

1. 沿现有河道使用到岸边的距离。示例用 axis(z) 和半宽 3.55，改弯道须同步更新着色器中的 across 和种植位置。保留原水色、天光、倒影和岸线，避免为强调湿度再围一圈暗边。
2. bed 在浅水段混合砂砾和泥沙。卵石采用邻近九格的随机中心，按水纹偏移采样。离岸 1.5 到 2 单位淡出，距镜头 6 到 10 单位淡出。拉远应看不到密集闪点。它只改变平面颜色，侧面没有立体石块。
3. plants 按 seed（默认 22）在两侧成簇种长草，将带缺口的浮叶放到水面略上方。草根固定，浮叶小幅升降。用俯视和贴水两个机位排查穿插。
4. 默认保留细小波纹。只有需要明显水流时才开 flow，增强沿弯道的纹理起伏，靠岸减弱。它不移动水面顶点。与鸟类篇组合时把白鹭脚下的涟漪对齐水面高度，勿叠加另一张完整水面。

## 验收

固定机位、时间和种子，每次只改一个开关，给出同机位对比，动态效果补 GIF。河心保留细波，近岸看卵石向泥沙过渡。第三行的顺流起伏默认关闭。检查暂停、倒回和重播后是否复现。默认 2 次绘制、28,094 个三角形。近岸卵石主要消耗像素计算。这些数值取自示例机位的 WebGLRenderer 渲染统计。另在目标设备记录帧耗时，说明实际限制。
