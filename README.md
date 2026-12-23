# Three.js Scene Skills · 3D 场景技能合集

用可移植的代码做出场景效果。每篇提供中文技能、独立示例、同机位对比和测试。可将技能装进 Codex，也可以直接用 Three.js 运行。

| 篇目 | 本机示例（先启动服务） | 说明 |
| --- | --- | --- |
| 01 · [风格化树木](skills/threejs-trees/SKILL.md) | [树木图鉴](http://127.0.0.1:4173/) | 九种树、十一种姿态、四季与花苞、枝头侧看和风动树影 |
| 02 · [天空与云层](skills/threejs-sky/SKILL.md) | [观云台](http://127.0.0.1:4173/sky/) | 五种天色、分层流云和可选山腰薄雾 |
| 03 · [草地与道路](skills/threejs-meadow/SKILL.md) | [实时示例](http://127.0.0.1:4173/meadow/) | 草土衔接、疏密、野菊、狗尾巴草与稻浪 |
| 04 · [河流与浅滩](skills/threejs-river/SKILL.md) | [实时示例](http://127.0.0.1:4173/river/) | 卵石泥沙、水草浮叶与可选顺流起伏 |
| 05 · [海岸与海浪](skills/threejs-coast/SKILL.md) | [实时示例](http://127.0.0.1:4173/coast/) | 近岸长涌、礁石泡沫、浅海与帆船 |
| 06 · [夜景灯光](skills/threejs-night/SKILL.md) | [实时示例](http://127.0.0.1:4173/night/) | 街灯光池、亮窗与桥灯对应的河面倒影 |
| 07 · [鸟类与萤火虫](skills/threejs-wildlife/SKILL.md) | [实时示例](http://127.0.0.1:4173/wildlife/) | 归鸟、白鹭涉水起飞、涟漪与避光萤火虫 |
| 08 · [立体花卉与动态生长](skills/threejs-flowers/SKILL.md) | [花开的过程](http://127.0.0.1:4173/flowers/) | 五种花型、花苞展开、指尖画花境与整笔撤销 |

启动服务后打开 [八篇场景图鉴](http://127.0.0.1:4173/review/)，可逐项查看对比图、动图与绘制统计。所有示例都用独立生成的布景。

[第八篇 · 指尖花境](skills/threejs-flowers/SKILL.md)　沿着笔尖画出的弧线，红白月季依次萌芽、展叶、结苞、绽放。

![红白月季沿曲线依次绽放](previews/flowers/bloom.gif)

![同机位预设对比，左侧夏日，右侧晚霞](previews/sky/presets.jpg)

## 设计与技术参考 · Credits

Inspired by Small Magic and What the Water Keeps. Special thanks to [MJ (@mingjyunhung)](https://x.com/mingjyunhung/status/1995855482171654479) for [VAT Flowers](https://vat-flowers.pages.dev/), which inspired the gesture of drawing a trail of blooming flowers. We also studied the vertex animation approach in [momentchan/r3f-vat](https://github.com/momentchan/r3f-vat). Our flowers use independently written procedural geometry and shaders.

Special thanks to AMIX and Haruki Tominaga for [FABOTANIC](https://amix-design.com/tl/fab-botanic/lang_en/). Its exploration of plant forms and seasonal variation inspired our tree presets and close-up foliage studies. We implemented the geometry and textures independently in Three.js.

本项目在美术设计与部分技术思路上受到上述作品的启发，基于 Three.js 独立实现。

- **树木**　感谢 `@blendi`、`@rehan`、`@pmar` 和 `@nick` 创作的 [Small Magic](https://patch.gg/games/blendi/small-magic)。我们参考了作品中的植被层次和枝叶动态，也阅读了 [v2.2.1 公开源码镜像](https://github.com/alan313313/small-magic)，研究叶簇布局、树冠受光和远景简化。
- **树形与叶片**　感谢 AMIX · Haruki Tominaga 的 [FABOTANIC](https://amix-design.com/tl/fab-botanic/lang_en/)。它对树种差异、分枝姿态、叶片形态与季节变化的呈现，启发了本篇的树形预设和枝头观察设计。树木几何与纹理由本仓库的程序独立生成。
- **天空**　感谢 [Kevin Ngo](https://x.com/kevin_t_ngo) 创作的 [What the Water Keeps](https://what-the-water-keeps.vercel.app/)。我们观察了作品中的积云构图、高空羽毛云、云边笔触和天空贴图的组织方式。本项目的云图由随附的 Python 脚本生成。
- **花卉**　特别感谢 [MJ（@mingjyunhung）](https://x.com/mingjyunhung/status/1995855482171654479) 创作的 [VAT Flowers](https://vat-flowers.pages.dev/)。沿指尖轨迹开花的交互受到这件作品的启发。我们也研究了 [momentchan/r3f-vat](https://github.com/momentchan/r3f-vat) 的顶点动画思路。本篇用程序化曲面和着色器独立实现，未使用原作的模型、纹理或动画数据。

本仓库未收录上述作品的代码、美术或截图。仓库的 MIT 许可只适用于本项目发布的原创内容。

## 第一次运行

1. 安装 Node.js（建议 22 或更高版本）。打开包含 `package.json` 的本地仓库目录。使用 ZIP 时请先解压。
2. 在该文件夹打开终端，依次执行下面两行。首次安装需要联网，之后示例从本机加载代码和贴图。

```sh
npm ci
npm start
```

3. 用支持 WebGL 2 的浏览器打开表格中的本机示例。观云台可以拖动环顾、暂停时间、逐项开关效果。点「看山腰」会开启薄雾并切换到近一些的机位。树木图鉴可以环绕、缩放、切换四季和树形。选「樱花」「春」「枝头」可调花苞开放程度。终端按 Ctrl+C 关闭服务。

Windows 如果提示 PowerShell 无法执行 npm.ps1，可以换成 `npm.cmd ci` 和 `npm.cmd start`。直接双击 HTML 会缺少模块路径，请使用上面的本机服务。

## 在 Codex 里使用

复制需要的整个技能目录到目标项目的 `.agents/skills/` 下。没有该目录时可以新建。以天空为例，确认文件位于 `.agents/skills/threejs-sky/SKILL.md`，保留该技能目录下的全部文件，包括 LICENSE。八个技能可以分别安装。打开目标项目，试试下面的提示词。若技能还未显示，重启 Codex 后再试。

> 请用 $threejs-flowers 在已有的草坪上做一条能用手指画出来的红白月季花境。让花沿曲线依次生长，避开小路，支持整笔撤销。用俯视和近景展示花瓣层次。

> 请用 $threejs-sky 把现有 Three.js 场景改成暖橙晚霞，保持原有山形，只给远坡加一条缓慢移动的薄雾。分别展示云层流动和薄雾开关的同机位对比。

> 请用 $threejs-trees 在池边种一棵向水面倾斜的红枫。保持种子和树形不变，分别展示秋叶和冬枝，再从侧面检查叶片的折面和朝向。

> 请用 $threejs-trees 在现有的 Three.js 场景里种一棵 6 米左右的垂柳。枝干固定，让柳梢和地面树影一起随微风摆动。给我看无风与微风的同机位动图。

> 请用 $threejs-river 在近岸加入卵石泥沙和成簇的水草。默认保留细波，另给我看顺流起伏开关的动图。

更多安装方式见 [Codex 技能文档](https://developers.openai.com/codex/skills/)。

## 08 · 立体花卉与动态生长

[技能与接入](skills/threejs-flowers/SKILL.md) · [花型拆解](skills/threejs-flowers/references/morphology.md) · [画花与回放](skills/threejs-flowers/references/growth.md) · [移动端调参](skills/threejs-flowers/references/tuning.md) · [同机位总图](previews/flowers/review.jpg)

打开 [花开的过程](http://127.0.0.1:4173/flowers/)，选「指尖花境」在草坪上画一条弧线。松手后换一种花再画，点「撤销一笔」只移除最后一条。切到「花卉图鉴」可绕看月季、绣球、薰衣草、波斯菊和郁金香。「生长过程」可拖动时间轴。「自然花园」可切换流畅模式查看开销。

把 [flowers.js](skills/threejs-flowers/assets/flowers.js)、[flower-geometry.js](skills/threejs-flowers/assets/flower-geometry.js)、[blooming.js](skills/threejs-flowers/assets/blooming.js) 和 [LICENSE](skills/threejs-flowers/LICENSE) 放到同一目录。下面假设场景与相机已经就绪，地面高度为 0。

```js
import { createFlowers, createStroke } from './flowers.js';

const stroke = createStroke({ colors: ['#df2549', '#fff1da'], delay: .13 });
for (let i = 0; i <= 60; i++) {
  const x = i / 12 - 2.5;
  stroke.extend({ x, z: .8 * Math.sin(x * 1.7) }, 0);
}
const bed = createFlowers({ plants: stroke.plants });
scene.add(bed.object);
const start = performance.now();
renderer.setAnimationLoop(ms => {
  bed.update((ms - start) / 1000, camera);
  renderer.render(scene, camera);
});
```

已有动画循环时只需在渲染前调用 `bed.update`，时间单位为秒。画完后用 `bed.setPlants` 替换列表，退出时调用 `bed.dispose()`。每种花按细节级别合批，同一批可有不同颜色和生长时刻。示例的三丛月季共用一次绘制，含布景整帧 4 次绘制、68,336 个三角形。

| 同机位对比 | A | B |
| --- | --- | --- |
| [俯视绣球](previews/flowers/volume.jpg) | 正面图始终朝向镜头 | 小花环绕球冠，顶部遮住枝叶 |
| [月季生长](previews/flowers/growth.jpg) · [动图](previews/flowers/growth.gif) | 固定盛开 | 从芽长到花 |
| [指尖花境](previews/flowers/trail.jpg) · [动图](previews/flowers/trail.gif) | 一起生长 | 沿曲线依次生长 |
| [自然布局](previews/flowers/layout.jpg) | 等距排列 | 改变位置、朝向和尺度 |
| [几何细节](previews/flowers/detail.jpg) | 强制远景 | 强制近景 |

## 03 至 07 · 快速试用

打开任一实时示例，从下拉框选机位。按「暂停」后拖动进度，勾选或取消一项，观察同一时刻的变化。点「恢复默认」还原开关，点「从头看」重置当前机位与时间。各篇的参数属于本套风格的起点，可按自己的需求取舍。

这五篇可以单独复制对应的 JS 和 LICENSE。模块只导入 `three`，每篇的 `createScene()` 返回完整演示布景。接入已有场景时只移植需要的部分，避免叠加地面、水面或两套光照。每篇的 SKILL.md 都附接入代码。绘制次数与三角形是单帧渲染统计，不能据此推算帧率。

### 03 · 草地与道路

[技能与接入](skills/threejs-meadow/SKILL.md) · [独立代码](skills/threejs-meadow/assets/meadow.js) · [同机位总图](previews/meadow/review.jpg)

先看近处根土、远处田底，再看路肩高低疏密。微风中根部固定，路心留空。默认 7 次绘制、363,966 个三角形。低配设备可先把 density 调到 0.5。

[田底与远景](previews/meadow/soil.jpg)　·　[成片疏密](previews/meadow/patches.jpg)　·　[野菊与狗尾巴草](previews/meadow/flowers.jpg) [动图](previews/meadow/flowers.gif)　·　[自然路肩](previews/meadow/shoulder.jpg)　·　[稻浪](previews/meadow/breeze.jpg) [动图](previews/meadow/breeze.gif)

### 04 · 河流与浅滩

[技能与接入](skills/threejs-river/SKILL.md) · [独立代码](skills/threejs-river/assets/river.js) · [同机位总图](previews/river/review.jpg)

河心保留细波，近岸看卵石向泥沙过渡。第三行的顺流起伏默认关闭。默认 2 次绘制、28,094 个三角形。近岸卵石主要消耗像素计算。

[卵石泥沙](previews/river/bed.jpg) [动图](previews/river/bed.gif)　·　[岸草与浮叶](previews/river/plants.jpg) [动图](previews/river/plants.gif)　·　[可选顺流起伏](previews/river/flow.jpg) [动图](previews/river/flow.gif)

### 05 · 海岸与海浪

[技能与接入](skills/threejs-coast/SKILL.md) · [独立代码](skills/threejs-coast/assets/coast.js) · [同机位总图](previews/coast/review.jpg)

看波峰是否遮挡后面的水面，泡沫是否围着礁石进退，船身是否随浪倾斜。默认 6 次绘制、46,946 个三角形。长涌增加 46,206 个三角形。

[长涌](previews/coast/swell.jpg) [动图](previews/coast/swell.gif)　·　[礁石泡沫](previews/coast/foam.jpg) [动图](previews/coast/foam.gif)　·　[浅海色差](previews/coast/shallows.jpg) [动图](previews/coast/shallows.gif)　·　[帆船随浪](previews/coast/boat.jpg) [动图](previews/coast/boat.gif)

### 06 · 夜景灯光

[技能与接入](skills/threejs-night/SKILL.md) · [独立代码](skills/threejs-night/assets/night.js) · [同机位总图](previews/night/review.jpg)

路面亮度从灯下向外渐弱。关掉亮窗后，水面只保留来自桥灯的碎光。默认 6 次绘制、4,588 个三角形、5 个点。灯越多，水面逐像素计算越重。

[路面光池](previews/night/pools.jpg)　·　[亮窗联动](previews/night/windows.jpg) [动图](previews/night/windows.gif)　·　[河岸灯影](previews/night/reflections.jpg) [动图](previews/night/reflections.gif)

### 07 · 鸟类与萤火虫

[技能与接入](skills/threejs-wildlife/SKILL.md) · [独立代码](skills/threejs-wildlife/assets/wildlife.js) · [同机位总图](previews/wildlife/review.jpg)

停在 1.8 秒检查离水姿态。切到萤火虫机位，从上方观察灯下的留白。归鸟增加 1 次绘制。白鹭在 1.8 秒时增加 3 次绘制、3,016 个三角形。92 只萤火虫增加 1 次绘制。

[归鸟](previews/wildlife/flock.jpg) [动图](previews/wildlife/flock.gif)　·　[白鹭与涟漪](previews/wildlife/egret.jpg) [动图](previews/wildlife/egret.gif)　·　[萤火虫](previews/wildlife/flies.jpg) [动图](previews/wildlife/flies.gif)

### 跨篇组合

- 河谷天空配浅滩，海岬积云配海浪，蓝调余晖配街灯。天空篇负责天色，不自动改变地面材质。把雾色和主光方向对齐。
- 夜景篇生成的 `lampPools` 可以直接传给鸟类篇的 `createFireflies`。浅滩上的白鹭用鸟类篇的 `wadingBird`，水面仍由河流篇负责。各篇互不导入。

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
| [河谷](previews/sky/valley.jpg) | summer | valley | [沿树线流动的低云](previews/sky/valley.gif) |
| [海岬](previews/sky/cape.jpg) | summer | cape | [保留云下空隙](previews/sky/cape.gif) |
| [蓝调](previews/sky/blue.jpg) | summer | blue | [地平线的暖色余晖](previews/sky/blue.gif) |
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

[树木技能](skills/threejs-trees/SKILL.md) · [树种图鉴](skills/threejs-trees/references/species.md) · [树形设计](skills/threejs-trees/references/tree-forms.md) · [枝叶与花瓣](skills/threejs-trees/references/foliage.md) · [预算与性能](skills/threejs-trees/references/tuning.md)

![九种程序化树木，按各自树冠取景](previews/trees/species.jpg)

打开[树木图鉴](http://127.0.0.1:4173/)，先选树种和季节，再点「枝头」或「侧看」。下图从上到下为秋日红枫、秋日银杏、春日樱花和夏日垂柳，三列分别展示整树、枝头和同枝侧面。

![整树和同一枝头的两个角度](previews/trees/details.jpg)

[樟树、榉树、水杉、松树和灌木的枝头与侧面](previews/trees/branches.jpg) · 观察樟树的三出脉、榉树的锯齿叶缘、水杉的成对羽叶、松树主梢与侧梢上错开的短针束与灌木的交错侧梢。

[同一棵樱树的四季](previews/trees/seasons.jpg) · [花苞、初开与盛开](previews/trees/stages.jpg) · [同种子红枫的六种姿态](previews/trees/forms.jpg)

### 直接用代码种树

已经有 Three.js 浏览器项目时，复制 [assets 目录](skills/threejs-trees/assets) 中相邻的五个模块（trees、species、architecture、foliage、seasonal）和 [授权文件](skills/threejs-trees/LICENSE) 到项目中。下面假设入口与模块同目录，场景、相机和渲染器已建好。若已有动画循环，只需把更新语句放在原有渲染调用前。

```js
import { createTree } from './trees.js';

const tree = createTree({
  type: 'maple', form: 'waterside', height: 6,
  age: 0.85, season: 'autumn', seed: 42, wind: 1
});
scene.add(tree.object);
renderer.setAnimationLoop(ms => {
  tree.update(ms / 1000, camera);
  renderer.render(scene, camera);
});
```

- 原有 `createTree()` 调用和 `species` 名称表保留，新增 `forms` 和 `seasons`。树种决定叶形与习性，树形调节个体姿态。换季请保留种子及变换，替换树实例。树根默认在原点。用 `tree.object.position.set(x, y, z)` 落到地面，用 `tree.setWind(0)` 停风。
- 打开渲染器阴影、方向光投影和地面接影，调整阴影相机覆盖树与投影。完整设置见 [示例入口](example/app.js)。离开场景时调用 `tree.dispose()`。
- 以相机到树根的距离切换细节。各档位都让同枝连续三个叶面相互错开。松树以短针束为单位独立定向，束内细针由程序纹理绘制。默认 12 单位内生成折面叶或立体花，图鉴的近景阈值设为 18。中远景每片叶或每束松针简化为一个四边形，24 单位外隐藏细梢，40 单位外关闭投影。开关直接切换，缓慢跨越阈值时可能看见细节跳变。
- 多树场景可用 `updateTrees(trees, seconds, camera, 2)` 统一限制自动近景数量。固定档位仍由调用者决定。
- 旧项目若只想分发一个树木模块，可用已有的 esbuild 在仓库根目录执行 `esbuild skills/threejs-trees/assets/trees.js --bundle --format=esm --external:three --outfile=build/trees.js`。将生成文件连同许可复制到目标项目，沿用原导入路径。独立远林另取 `grove.js`。

### 看懂每一步

下面的图片全部来自独立示例。每组固定机位、光照、种子和采样时间，左侧 A 与右侧 B 只改变表中的设置。点开可看大图。

| 对比图 | 从 A 到 B | 看哪里 |
| --- | --- | --- |
| [红枫侧看](previews/trees/fold.jpg) | 中景到近景 | 同一段细枝如何换成逐片折面叶 |
| [银杏换季](previews/trees/season.jpg) | 夏绿到秋黄 | 主枝与叶序保持稳定 |
| [春樱开放](previews/trees/blossom.jpg) | bloom 从 0 到 1 | 五瓣从同一花托展开 |
| [樱树骨架](previews/trees/skeleton.jpg) | 隐藏到显示花冠 | 观察主枝留白与开花位置 |
| [渐细分叉](previews/wood.jpg) | curvature 从 0 到 1，暂时隐藏叶子 | 看子枝如何沿主干长出，低处分叉留有空隙 |
| [树冠受光](previews/normals.jpg) | blend 从 0 到 0.63 | 看单叶受光如何向整冠方向过渡 |
| [冷暖分层](previews/tones.jpg) | tones 从 0 到 1 | 看树顶偏暖，底部偏青，亮色不跟随镜头 |
| [内部遮光](previews/shade.jpg) | cover 从 0 到 0.72 | 看相互遮挡的枝叶如何变暗 |
| [近看独立叶](previews/leaves.jpg) | 中景切近景 | 看树冠边缘的叶片折面 |
| [远近细节](previews/lod.jpg) | 固定远景切固定近景 | 比较外轮廓，留意稀疏的缝隙 |
| [柳条弧线](previews/willow.jpg) | arch 从 0 到 1 | 从枝端向外拱起，再一路垂到梢端 |
| [远林](previews/trees/grove.jpg) | 关到开 | 两排 96 棵树增加 2 次绘制、10,560 个三角形。可单独用 [grove.js](skills/threejs-trees/assets/grove.js) |

**风动** · 左侧无风，右侧风力 1.5，每段循环 4 秒。先看樟树主干分叉保持原位，再看垂柳梢端和地面树影。

![樟树无风和微风对照](previews/camphor-wind.gif)
![垂柳无风和微风对照](previews/trees/willow.gif)

### 树木适用范围

适合少量近景树和小型布景。树冠内部遮光在生成时估算，改变主光方向后需要重建或减弱遮光。每棵树单独分配材质与贴图，大面积森林还需要共享资源和分区合批。具体参数、取舍与检查方法见 [调参和验收](skills/threejs-trees/references/tuning.md)。

## 测试环境与验证

八篇示例使用 Three.js 0.180.0 的 WebGLRenderer。树木示例还使用 Canvas 2D 与方向光阴影。升级版本时请复测着色器。WebGPU、点光源动态阴影和导出为静态模型需要另做适配。

执行 `npm test` 可在本机浏览器里检查九种树、十一种姿态、换季骨架、同枝相邻叶面的夹角、近景预算、远近切换、种子复现、枝干稳定、风动和投影，以及五种天色、云层分速、羽毛云混合量、薄雾范围与几何不变性。其余各篇验证开关差异、暂停重播、帆船高度、白鹭进度、萤火虫避光与页面入口。花卉篇另测三档几何、实例合批、时间倒回、鼠标与模拟触控绘制、取消、撤销和流畅模式。测试在 Windows 默认调用 Edge，其他平台调用 Chrome，也可通过环境变量 `BROWSER_PATH` 指定本地 Chromium 系浏览器的可执行文件。浏览器仅用于开发测试和预览。

### 重新采集八篇图鉴

开发时安装上文中的 Python 依赖。依次执行以下命令更新单篇的同机位图和动图，把 `coast` 替换为 `trees`、`sky`、`meadow`、`river`、`night`、`wildlife` 或 `flowers` 可重做对应篇目的新增对照。原有天空图组使用上文的专用脚本。树木篇的原有图组保留，`trees` 会生成六组同机位对照和垂柳动图。另用 `node tests/trees-gallery.js` 和 `python tests/trees-gallery.py` 重建树种、树形、枝头、四季与花苞图。

```sh
node tests/capture.js coast
python tests/compose.py coast
```

静帧每侧 848 × 477，动图每侧 416 × 234，每秒 10 帧。各组的采样步长见对应模块的 `pairs` 或采集脚本。花卉篇还会生成首页单幅动图，白点按花丛的萌芽位置投影，末帧停留 0.8 秒。动图循环会回到开头。以实时示例为准。

## 授权与后续

原创技能、示例、文档和预览采用 [MIT 许可](LICENSE)，可修改、分发和商用，请保留版权和许可声明。Three.js（MIT）与开发测试依赖 Playwright Core（Apache-2.0）通过 npm 安装，各自遵循随包许可。可选生成工具 NumPy（含 BSD-3-Clause、0BSD、MIT、Zlib、CC0-1.0 组件）和 Pillow（MIT-CMU）通过 pip 安装。树形和贴图由本仓库的代码生成，无需下载外部美术资源。

更大范围的植被风场与分块绘制优化仍可另行试验。草地篇采用局部柔和稻浪。
