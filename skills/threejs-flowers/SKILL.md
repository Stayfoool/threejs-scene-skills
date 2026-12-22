---
name: threejs-flowers
description: 在 Three.js WebGL 场景中制作可绕看的立体花卉、可回放的花苞绽放动画和沿触控或鼠标轨迹生长的花境。适用于月季、绣球、薰衣草、波斯菊、郁金香的程序化建模、消除近景纸片感和移动端细节分级。大面积草地、道路与稻浪见 threejs-meadow。
---

# 立体花卉与动态生长

先找出场景的地面、坐标尺度、渲染循环和相机操作。保留现有地形、镜头和控件。用户只要求一朵静态花时，取所需花型并固定在盛开时刻。需要一丛时可直接使用下面的模板。需要画花境时再接入指针采样。

## 接入一丛花

将 [flowers.js](assets/flowers.js)、[flower-geometry.js](assets/flower-geometry.js)、[blooming.js](assets/blooming.js) 与 [许可](LICENSE) 一起复制，保持三个模块相邻。依赖 `three`，验证版本为 0.180.0，使用 WebGLRenderer 和 Y 轴向上的坐标。浏览器原生模块需用 import map 映射 `three`。

```js
import {createFlowers} from './flowers.js';

const bed = createFlowers({
  seed: 48,
  plants: [
    {type:'rose', x:-.4, z:0, color:'#de2647', start:0},
    {type:'rose', x: .4, z:0, color:'#fff0d5', start:.18}
  ]
});
scene.add(bed.object);

// 在宿主渲染之前调用。seconds 是从本次展示开始计的秒数。
function tick(seconds) {
  bed.update(seconds, camera);
}
```

- 静态花境可直接调用 `bed.update(4, camera)`。动态场景使用同一时钟，暂停时保留秒数，重播时归零。镜头移动时继续传相机以更新细节。
- `plants` 中每条记录是一丛。`type` 可选 `rose`、`hydrangea`、`lavender`、`cosmos`、`tulip`。局部坐标 `x,y,z` 默认均为 0，`scale` 默认 1，`angle` 为绕 Y 轴的弧度，`color` 可填十六进制色值，`start` 是萌芽时刻。未指定颜色和朝向时按种子及列表顺序生成。
- 只在布局发生变化时调用 `bed.setPlants(list)`，下一次 `update` 生效。默认最多 128 丛，可在创建时传 `capacity`。移除时调用 `bed.dispose()`，它会脱离父对象并释放本模块创建的资源。

## 按目标选做

1. **近看像纸片**。先从水平、斜上方和顶部绕看同一朵。若轮廓始终朝向相机，替换正面贴图。若已用网格却仍然扁平，检查花瓣截面、叠层遮挡、叶片中脊和花心厚度。五种花形、单朵裁取和移植方法见 [花型与叶形](references/morphology.md)。
2. **从芽到花或指尖画花**。让花梗先到达花托，花瓣各自从闭合姿态展开。沿地面弧长采样，按落笔批次保存。需要避开道路、支持撤销、暂停或回放时看 [生长和交互](references/growth.md)。
3. **成片布置和移动端**。同一种花共享几何，用实例属性改变朝向、尺度、颜色与起始时刻。先降低远处小花数量和细分，再衡量近景。切档、光照边界和验收见 [调参与性能](references/tuning.md)。

## 交付前检查

用固定种子、机位和时刻对比。绕到花背后看花托与茎的连接，低角度看叶片是否交叉穿地。把时间从盛开拖回结苞再回到同一刻，对比花色与布局。交互版再用快划、慢划、移出画布和触控取消测试，检查控制权是否还给了原相机。报告实际绘制次数、三角形数及测试设备。

## 致谢

感谢 [MJ（@mingjyunhung）](https://x.com/mingjyunhung/status/1995855482171654479) 的 [VAT Flowers](https://vat-flowers.pages.dev/)。随指针生长的花朵启发了本篇的轨迹交互。我们也研究了 [momentchan/r3f-vat](https://github.com/momentchan/r3f-vat) 的顶点动画思路。本篇使用程序化曲面与着色器独立实现，没有收录该作品的代码、模型、贴图或动画数据。
