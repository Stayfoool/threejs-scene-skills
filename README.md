# Three.js Scene Skills · 3D 场景技能合集

第一篇 **风格化树木**。从一个种子长出树干、枝条和叶片。选择树种，绕着树看一圈，拉近观察叶脉，再吹一阵风。可以直接运行示例，也可以把 [threejs-trees](skills/threejs-trees/SKILL.md) 装进 Codex。

![六种树的独立渲染，灌木拉近展示](previews/gallery.jpg)

## 第一次运行

1. 安装 Node.js（建议 22 或更高版本）。在本页点击 **Code → Download ZIP**，解压后打开包含 `package.json` 的文件夹。
2. 在该文件夹打开终端，依次执行下面两行。首次安装需要联网，之后示例从本机加载代码和贴图。

```sh
npm ci
npm start
```

3. 用支持 WebGL 2 的浏览器打开 [本机树木图鉴](http://127.0.0.1:4173/)。拖动旋转，滚轮或双指缩放。点「换一棵」更换随机种子。终端按 Ctrl+C 关闭服务。

Windows 如果提示 PowerShell 无法执行 npm.ps1，可以换成 `npm.cmd ci` 和 `npm.cmd start`。直接双击 HTML 会缺少模块路径，请使用上面的本机服务。

## 在 Codex 里使用

把解压目录中的整个 `skills/threejs-trees` 文件夹复制到你的目标项目的 `.agents/skills/` 下。没有这个目录时可以新建。确认文件位于 `.agents/skills/threejs-trees/SKILL.md`，旁边保留 assets、references、agents 和 LICENSE。打开目标项目，输入下面这段话。若技能还未显示，重启 Codex 后再试。

> 请用 $threejs-trees 在现有的 Three.js 场景里种一棵 6 米左右的垂柳。枝干固定，让柳梢和地面树影一起随微风摆动。给我看无风与微风的同机位动图。

更多安装方式见 [Codex 技能文档](https://developers.openai.com/codex/skills/)。

## 直接用代码种树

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

## 看懂每一步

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

## 适用范围与验证

适合少量近景树和小型布景。树冠内部遮光在生成时估算，改变主光方向后需要重建或减弱遮光。每棵树单独分配材质与贴图，大面积森林还需要共享资源和分区合批。具体参数、取舍与检查方法见 [调参和验收](skills/threejs-trees/references/tuning.md)。

本例使用 Three.js 0.180.0 的 WebGLRenderer、Canvas 2D 与方向光阴影。升级版本时请复测着色器。WebGPU、点光源动态阴影和导出为静态模型需要另做适配。

执行 `npm test` 可在本机浏览器里检查六种树、远近切换、种子复现、枝干稳定、风动和投影。测试在 Windows 默认调用 Edge，其他平台调用 Chrome，也可通过环境变量 `BROWSER_PATH` 指定本地 Chromium 系浏览器的可执行文件。浏览器仅用于开发测试和预览。

## 授权与后续

原创技能、示例、文档和预览采用 [MIT 许可](LICENSE)，可修改、分发和商用，请保留版权和许可声明。Three.js（MIT）与开发测试依赖 Playwright Core（Apache-2.0）通过 npm 安装，各自遵循随包许可。树形和贴图由本仓库的代码生成，无需下载外部美术资源。

后续方向为天空与水面，目前仅提供树木技能。
