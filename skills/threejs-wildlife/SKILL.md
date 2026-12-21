---
name: threejs-wildlife
description: 在 Three.js WebGL 场景中制作、移植或优化鸟类与萤火虫。适用于归鸟、白鹭涉水起飞、涟漪与避光萤火虫的调参、性能检查与动态对比。
---

# 鸟类与萤火虫

先核对宿主的坐标、渲染循环、现有材质与目标镜头。以下默认值适合这套风格，按场景尺度和预算调整。只改局部时保留宿主布景，从示例提取相应部分。

## 在已有项目试用

复制 [wildlife.js](assets/wildlife.js) 与 [许可](LICENSE) 到项目。只依赖 `three`，示例验证版本为 0.180.0。使用 WebGLRenderer、透视相机和 Y 轴向上的坐标，场景已有半球光和方向光。通过 HTTP 加载，纯网页需用 import map 映射包名。下例加入一整组独立演示物件，先在空场景试用。

```js
import * as THREE from 'three';
import { createScene, chapter } from './wildlife.js';

const effect = createScene();
scene.add(effect.object);
const [eye, target, fov] = chapter.views.all;
scene.background = new THREE.Color(chapter.background);
scene.fog = new THREE.Fog(chapter.background, ...chapter.fog);
camera.position.fromArray(eye);
camera.lookAt(...target);
camera.fov = fov;
camera.updateProjectionMatrix();
const flags = {flock: true, egret: true, flies: true};

// 在现有循环中调用 tick，传入场景开始以来的秒数，暂停时保持不变
function tick(seconds) {
  effect.update(seconds % 12, flags, camera);
}
```

退出时调用 `effect.dispose()`。固定场景根节点在原点，缩放为 1。着色器内的距离和配色按示例设置，移植到带变换的父组时先统一相机与局部坐标。若项目使用后处理，检查输出色彩空间和雾色。

## 制作与调参

1. 用 `effect.focus('all')` 看日间，用 `effect.focus('flies')` 切到夜间测试区。切到夜间时同步采用 `chapter.views.flies` 的机位及第五项背景色。单独接入时可把自己的空 Group 传给 flockOfBirds(group)，每帧调用返回的函数 (秒数, true)。两拨鸟沿错开的弧线滑翔，用肩和腕的相位差拍翼。示例航线为一次经过，循环播放时重置进度。
2. 白鹭可单用 wadingBird(group)，调用返回的函数 pose(行进距离)。以水面为局部 y=0。示例默认每秒 2 个距离单位，3.28 单位起飞。按距离依次涉水、蹲身、蹬水、收腿，水滴落点与小涟漪对应。宿主可用 effect.update(t, flags, camera, distance) 输入实际进度，停止前进时保持 distance 即可冻结白鹭。距离达到 14 时示例隐藏白鹭。单独传入的 Group 和资源由调用方移除并释放。
3. 萤火虫单用 createFireflies(lampPools, { center: [0,4.35], size: [26,8], floor: 0.42 })，把返回的 object 加入场景，每帧调用 update(t)，结束时调用 dispose()。lampPools 来自真实路灯，每项为 {x,z,rx,rz}，半径为正。与夜景篇可直接共用其 lampPools。灯位或半径变化后重建锚点。
4. X、Z 最大漂移分别为 0.32、0.24。对每盏灯计算从灯心到漂移矩形的最近距离，按两个半径归一化后至少为 1.12。俯视确认整个轨迹留在暗区。空间不足时宁可减少萤火虫。屏幕光晕有宽度，斜视时可能与地面光池投影重叠。

## 验收

固定机位、时间和种子，每次只改一个开关，给出同机位对比，动态效果补 GIF。停在 1.8 秒检查离水姿态。切到萤火虫机位，从上方观察灯下的留白。检查暂停、倒回和重播后是否复现。归鸟增加 1 次绘制。白鹭在 1.8 秒时增加 3 次绘制、3,016 个三角形。92 只萤火虫增加 1 次绘制。这些数值取自示例机位的 WebGLRenderer 渲染统计。另在目标设备记录帧耗时，说明实际限制。
