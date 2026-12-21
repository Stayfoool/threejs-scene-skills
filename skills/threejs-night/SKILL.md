---
name: threejs-night
description: 在 Three.js WebGL 场景中制作、移植或优化夜景灯光。适用于街灯光池、亮窗与桥灯对应的河面倒影的调参、性能检查与动态对比。
---

# 夜景灯光

先核对宿主的坐标、渲染循环、现有材质与目标镜头。以下默认值适合这套风格，按场景尺度和预算调整。只改局部时保留宿主布景，从示例提取相应部分。

## 在已有项目试用

复制 [night.js](assets/night.js) 与 [许可](LICENSE) 到项目。只依赖 `three`，示例验证版本为 0.180.0。使用 WebGLRenderer、透视相机和 Y 轴向上的坐标，场景已有半球光和方向光。通过 HTTP 加载，纯网页需用 import map 映射包名。下例加入一整组独立演示物件，先在空场景试用。

```js
import * as THREE from 'three';
import { createScene, chapter } from './night.js';

const effect = createScene();
scene.add(effect.object);
const [eye, target, fov] = chapter.views.all;
scene.background = new THREE.Color(chapter.background);
scene.fog = new THREE.Fog(chapter.background, ...chapter.fog);
camera.position.fromArray(eye);
camera.lookAt(...target);
camera.fov = fov;
camera.updateProjectionMatrix();
const flags = {pools: true, windows: true, reflections: true};

// 在现有循环中调用 tick，传入场景开始以来的秒数，暂停时保持不变
function tick(seconds) {
  effect.update(seconds, flags, camera);
}
```

退出时调用 `effect.dispose()`。固定场景根节点在原点，缩放为 1。着色器内的距离和配色按示例设置，移植到带变换的父组时先统一相机与局部坐标。若项目使用后处理，检查输出色彩空间和雾色。

## 制作与调参

1. 从现有路灯中心生成 lampPools，每项含 x、z 和沿两轴的半径 rx、rz。pools 控制地面衰减和灯晕。保留灯泡和路面砖缝，验收相邻光池之间的暗部。这个风格不额外改造橱窗，也不依赖移动对象补光。
2. 建亮窗和桥灯时同步记录中心位置 lights。第四分量 0 表示亮窗，1 表示桥灯。windows 关闭时，两处都要跳过亮窗。灯位或数量变动后同步更新着色器的来源数组与长度。
3. reflections 根据相机与光源高度估算水平水面上的反射点，用水纹打散长条。转动相机，检查碎光带是否跟着灯位移动。没有计算遮挡或曲面反射。灯多时先按距离和可见性筛选光源，注意片元着色器的 uniform 数量上限。
4. 把 lampPools 交给鸟类与萤火虫篇的 createFireflies，使用同一坐标和路面高度 0.42。与河流篇组合时仅移植碎光计算，保留原波纹和水色。

## 验收

固定机位、时间和种子，每次只改一个开关，给出同机位对比，动态效果补 GIF。路面亮度从灯下向外渐弱。关掉亮窗后，水面只保留来自桥灯的碎光。检查暂停、倒回和重播后是否复现。默认 6 次绘制、4,588 个三角形、5 个点。灯越多，水面逐像素计算越重。这些数值取自示例机位的 WebGLRenderer 渲染统计。另在目标设备记录帧耗时，说明实际限制。
