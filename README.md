# Three.js Scene Skills · 3D 场景技能合集

用可移植的代码做出场景效果。每篇提供中文技能、独立示例、同机位对比和测试。可将技能装进 Codex，也可以直接用 Three.js 运行。

| 篇目 | 本机示例（先启动服务） | 说明 |
| --- | --- | --- |
| 01 · [风格化树木](skills/threejs-trees/SKILL.md) | [树木图鉴](http://127.0.0.1:4173/) | 六种树、叶簇微风、同步树影、远近细节 |
| 02 · [天空与云层](skills/threejs-sky/SKILL.md) | [观云台](http://127.0.0.1:4173/sky/) | 夏日轻云、暖橙晚霞、分层流云和可选山腰薄雾 |

![同机位预设对比，左侧夏日，右侧晚霞](previews/sky/presets.jpg)

## 设计与技术参考 · Credits

Inspired by and technically informed by Small Magic and What the Water Keeps. Independently implemented using Three.js.

本项目在美术设计与部分技术思路上受到上述作品的启发，基于 Three.js 独立实现。

- **树木**　感谢 `@blendi`、`@rehan`、`@pmar` 和 `@nick` 创作的 [Small Magic](https://patch.gg/games/blendi/small-magic)。我们参考了作品中的植被层次和枝叶动态，也阅读了 [v2.2.1 公开源码镜像](https://github.com/alan313313/small-magic)，研究叶簇布局、树冠受光和远景简化。
- **天空**　感谢 [Kevin Ngo](https://x.com/kevin_t_ngo) 创作的 [What the Water Keeps](https://what-the-water-keeps.vercel.app/)。我们观察了作品中的积云构图、高空羽毛云、云边笔触和天空贴图的组织方式。本项目的云图由随附的 Python 脚本生成。

本仓库未收录上述作品的代码、美术或截图。仓库的 MIT 许可只适用于本项目发布的原创内容。

## 第一次运行

1. 安装 Node.js（建议 22 或更高版本）。在本页点击 **Code → Download ZIP**，解压后打开包含 `package.json` 的文件夹。
2. 在该文件夹打开终端，依次执行下面两行。首次安装需要联网，之后示例从本机加载代码和贴图。

```sh
npm ci
npm start
```

3. 用支持 WebGL 2 的浏览器打开表格中的本机示例。观云台可以拖动环顾、暂停时间、逐项开关效果。点「看山腰」会开启薄雾并切换到近一些的机位。树木图鉴可以旋转、缩放和更换随机种子。终端按 Ctrl+C 关闭服务。

Windows 如果提示 PowerShell 无法执行 npm.ps1，可以换成 `npm.cmd ci` 和 `npm.cmd start`。直接双击 HTML 会缺少模块路径，请使用上面的本机服务。

## 在 Codex 里使用

复制需要的整个技能目录到目标项目的 `.agents/skills/` 下。没有该目录时可以新建。以天空为例，确认文件位于 `.agents/skills/threejs-sky/SKILL.md`，旁边保留 assets、references、agents 和 LICENSE。两个技能可以分别安装。打开目标项目，试试下面的提示词。若技能还未显示，重启 Codex 后再试。

> 请用 $threejs-sky 把现有 Three.js 场景改成暖橙晚霞，保持原有山形，只给远坡加一条缓慢移动的薄雾。分别展示云层流动和薄雾开关的同机位对比。

> 请用 $threejs-trees 在现有的 Three.js 场景里种一棵 6 米左右的垂柳。枝干固定，让柳梢和地面树影一起随微风摆动。给我看无风与微风的同机位动图。

更多安装方式见 [Codex 技能文档](https://developers.openai.com/codex/skills/)。

## 02 · 天空与云层

把 [sky.js](skills/threejs-sky/assets/sky.js)、[banks.png](skills/threejs-sky/assets/banks.png)、[accents.png](skills/threejs-sky/assets/accents.png) 和 [LICENSE](skills/threejs-sky/LICENSE) 放到目标项目同一个目录。只做远坡薄雾时，复制 [mist.js](skills/threejs-sky/assets/mist.js) 和许可证即可。示例使用已创建的场景和透视相机，项目需要能解析 `three`。

```js
import { createSky } from './sky.js';

const sky = await createSky({ mode: 'sunset' });
scene.add(sky.object);
renderer.setAnimationLoop(ms => {
  sky.update(ms / 1000);
  renderer.render(scene, camera);
});
```

已有动画循环时把 `sky.update` 加在原有渲染调用前。切换场景时调用 `sky.dispose()`。天空不改项目的主光源。大积云在第 0 秒位于太阳左侧，云底渐淡，山脊上方留出暖色天空。之后它随低云飘移。全景贴图适合从地面观察，上升到云中需要体积云方案。

| 同机位对比 | A | B | 观察重点 |
| --- | --- | --- | --- |
| [预设](previews/sky/presets.jpg) | summer | sunset | 夏日轻盈、晚霞暖橙，太阳高度和云形随预设变化 |
| [主体大积云](previews/sky/tower.jpg) | 关 | 开 | 晚霞默认开启，夏日可选 |
| [淡羽毛云](previews/sky/feather.jpg) | 原有高云 | 额外羽毛云 | 默认关。打开时仅新增层取原强度的 40% |
| [云边笔触](previews/sky/brush.jpg) | 蓬松轮廓 | 碎笔触 | 默认关，放大观察顶部边缘 |
| [山腰薄雾](previews/sky/mist.jpg) | 关 | 开 | 只改变远山与远坡树线的局部颜色，山形不变 |

**分层流云** · 左侧停在第 0 秒，右侧高低云分速移动。高层随镜头平移的视差更小。两段动图均以 5 倍速展示约 20 秒的运动，循环时回到起点。

![分层流云](previews/sky/clouds.gif)

**可选山腰薄雾** · 左侧关，右侧开。两侧都暂停天空。示例中的山体和树线专为对比生成。薄雾模块只给指定材质上色，不能在空中独立形成雾团。

![山腰薄雾](previews/sky/mist.gif)

[接入说明](skills/threejs-sky/SKILL.md) · [调参和验收](skills/threejs-sky/references/tuning.md) · [示例入口](example/sky/app.js)

### 重做云图和预览（可选）

日常使用不需要 Python。重新生成时，在仓库根目录执行下列命令。第一条安装用于生成的 Python 包，后三条会重建云图、采集浏览器画面、覆盖示例预览。浏览器要求见下方验证说明。

```sh
python -m pip install numpy==2.5.5 Pillow==13.0.0
python skills/threejs-sky/assets/generate.py
node tests/capture-sky.js
python tests/compose-sky.py
```

## 01 · 风格化树木

![六种树的独立渲染，灌木拉近展示](previews/gallery.jpg)

### 直接用代码种树

已经有 Three.js 浏览器项目时，复制 [trees.js](skills/threejs-trees/assets/trees.js) 和 [授权文件](skills/threejs-trees/LICENSE) 到项目中。下面假设入口与模块同目录，场景、相机和渲染器已建好。若已有动画循环，只需把更新语句放在原有渲染调用前。

```js
import { createTree } from './trees.js';

const tree = createTree({ type: 'camphor', height: 6, seed: 23, wind: 1 });
scene.add(tree.object);
renderer.setAnimationLoop(ms => {
  tree.update(ms / 1000, camera);
  renderer.render(scene, camera);
});
```

- 将 `type` 换成 `zelkova`、`redwood`、`pine`、`shrub` 或 `willow` 即可切换造型。树根默认在原点。用 `tree.object.position.set(x, y, z)` 落到地面，用 `tree.setWind(0)` 停风。
- 打开渲染器阴影、方向光投影和地面接影，调整阴影相机覆盖树与投影。完整设置见 [示例入口](example/app.js)。离开场景时调用 `tree.dispose()`。
- 默认以相机到树根的距离切换细节。樟树和榉树在 12 单位内显示独立折面叶片。24 单位外隐藏额外叶簇，40 单位外关闭投影。开关直接切换，缓慢跨越阈值时可能看见细节跳变。

### 看懂每一步

下面的图片全部来自独立示例。每组固定机位、光照、种子和采样时间，左侧 A 与右侧 B 只改变表中的设置。点开可看大图。

| 对比图 | 从 A 到 B | 看哪里 |
| --- | --- | --- |
| [渐细分叉](previews/wood.jpg) | curvature 从 0 到 1，暂时隐藏叶子 | 看子枝如何沿主干长出，低处分叉留有空隙 |
| [树冠受光](previews/normals.jpg) | blend 从 0 到 0.63 | 看小叶簇如何合成有体积的树冠 |
| [冷暖分层](previews/tones.jpg) | tones 从 0 到 1 | 看树顶偏暖，底部偏青，亮色不跟随镜头 |
| [内部遮光](previews/shade.jpg) | cover 从 0 到 0.72 | 看相互遮挡的叶簇如何变暗 |
| [近看独立叶](previews/leaves.jpg) | 中景切近景 | 看树冠边缘的叶片折面 |
| [远近细节](previews/lod.jpg) | 固定远景切固定近景 | 比较外轮廓，留意稀疏的缝隙 |
| [柳条弧线](previews/willow.jpg) | arch 从 0 到 1 | 从枝端向外拱起，再一路垂到梢端 |

**风动** · 左侧无风，右侧风力 1.5，每段循环 4 秒。先看樟树主干分叉保持原位，再看垂柳梢端和地面树影。

![樟树无风和微风对照](previews/camphor-wind.gif)
![垂柳无风和微风对照](previews/willow-wind.gif)

### 树木适用范围

适合少量近景树和小型布景。树冠内部遮光在生成时估算，改变主光方向后需要重建或减弱遮光。每棵树单独分配材质与贴图，大面积森林还需要共享资源和分区合批。具体参数、取舍与检查方法见 [调参和验收](skills/threejs-trees/references/tuning.md)。

## 测试环境与验证

两个示例使用 Three.js 0.180.0 的 WebGLRenderer。树木示例还使用 Canvas 2D 与方向光阴影。升级版本时请复测着色器。WebGPU、点光源动态阴影和导出为静态模型需要另做适配。

执行 `npm test` 可在本机浏览器里检查六种树、远近切换、种子复现、枝干稳定、风动和投影，以及两种天色、云层分速、羽毛云混合量、薄雾范围与几何不变性。测试在 Windows 默认调用 Edge，其他平台调用 Chrome，也可通过环境变量 `BROWSER_PATH` 指定本地 Chromium 系浏览器的可执行文件。浏览器仅用于开发测试和预览。

## 授权与后续

原创技能、示例、文档和预览采用 [MIT 许可](LICENSE)，可修改、分发和商用，请保留版权和许可声明。Three.js（MIT）与开发测试依赖 Playwright Core（Apache-2.0）通过 npm 安装，各自遵循随包许可。可选生成工具 NumPy（含 BSD-3-Clause、0BSD、MIT、Zlib、CC0-1.0 组件）和 Pillow（MIT-CMU）通过 pip 安装。树形和贴图由本仓库的代码生成，无需下载外部美术资源。

后续方向为水面。植被风场、田野与草花分布、远景林带和植被绘制优化列为候选，尚未作为新技能发布。
