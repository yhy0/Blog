# fireline-blog · 视觉宪章与 AI 生成控制规范 (`DESIGN_SYSTEM.md`)

> 定位：**个人审美 × AI 工程炫技**。克制、有物理重量感、去塑料化，拒绝廉价紫粉 AI 霓虹与无意义假 HUD 装饰。

---

## 1. 三套心境色盘（单光谱克制 · 60-30-10 法则）

| 意境 | 视觉关键词 | 底色 `--paper` | 主强调色 `--accent` | 材质隐喻 |
| --- | --- | --- | --- | --- |
| **暗夜剑境 (`dusk`)** | 低调明度键 · 电影青橙微偏 · 暗黑海拔提亮 | `#0c0d10` | `#f09c52`（鎏金） | 阳极氧化暗金属 + 蓝宝石液态玻璃 + 胶片微颗粒 |
| **寒霜剑意 (`sumi`)** | 高调明度键 · 瑞士极简 · 冷冽留白 | `#f6f7f9` | `#2563eb`（霜蓝） | 喷砂微哑陶瓷 + 清冷磨砂半透 |
| **宣纸青锋 (`celadon`)** | 极简侘寂 · 宋韵宣纸 · 墨锋朱砂 | `#faf8f3` | `#b83b26`（朱砂） | 温润宣纸纤维颗粒 + 陶瓷釉面柔光 |

- **语义色唯一例外**：实时在线 / 脉冲指示器使用翠绿 `#22c55e / #34d399`，严禁在装饰元素中混入多余霓虹色。
- **暗黑海拔提亮（`dusk`）**：页面底色 `L0 (#0c0d10)` → 玻璃卡片 `L1 (--surface-l1)` → 悬浮提示/弹窗 `L2 (--surface-l2)`，依靠微弱表面明度阶梯而非厚重黑影分层。

---

## 2. 光学、材质与去塑料化（CMF）

- **光源方向锁定**：统一锁定 **左上 135° 主光**。所有 `.mac-glass` / `.blade-card` 描边（`--glass-rim`）在左上角呈现锐利 **CNC 倒角高光**，沿对角线自然衰减，右下角仅留极弱菲涅尔回弹。
- **胶片微颗粒（Film Grain）**：全局通过 `body::after` 叠加 2%–3.2% 透明度的 SVG `feTurbulence` 噪点（`--grain-opacity`），消除纯色渐变与高斯模糊的数码塑料感。
- **去装饰化 / 零画布角标**：仅保留真正承载实时状态或交互信息的指示器（如 `LIVE` 脉冲、数据源标签、微型火花线），不堆砌无功能的假坐标水印。

---

## 3. 排版与瑞士网格

- **字体配对**：
  - 展示/标题：`--print`（宋体/思源宋体，强化东方剑意与出版物呼吸感）
  - 导语/摘要：`--hand`（霞鹜文楷/楷体）
  - 数据/遥测/时间戳：`font-mono tabular-nums`（强制等宽数字，配合 `RollingNumber` 滚轮动画无横向抖动）
- **字距与留白**：大标题紧凑有力，英文微型标签全大写配 `tracking-[0.14em..0.22em]`；卡片外留足负空间，避免信息窒息。

---

## 4. 动效物理（Motion Physics）

- **滚轮数字（`RollingNumber`）**：GPU 合成 `translate3d` 纵向机械计数滚轮，支持视口重播与数值变动平滑滚动，兼容 `prefers-reduced-motion`。
- **空间转场**：
  - 路由切换：光学镜头推拉（`OpticalLensLoader`：`push-in` / `pull-out` / `shift`）。
  - 意境切换：「一剑换天地」对角剑光 + 原生 View Transitions API 切界。
- **物理曲线**：优先使用五次缓动 `cubic-bezier(0.22, 1, 0.36, 1)` 与克制微浮起，拒绝廉价弹跳和拖沓线性动画。

---

## 5. 数据可视化规范（博朗功能风）

- **高数据墨水比**：弱化辅助网格线，把视觉重心留给曲线、热力节点与核心指标。
- **微型火花线（Sparkline）**：在概览卡片（如首页 Signal Hub「全网阅读」）中嵌入极简趋势折线，作为进入深度看板（`/telemetry`）的视觉线索。
- **异常值凸显**：在趋势图中自动标记峰值日（Peak），并支持全列热区吸附的鼠标悬停精确读数。

---

## 6. AI 视觉与代码生成约束 Prompt（可直接复用）

在用 AI 生成新页面、封面图或 WebGL Shader 时，附带以下硬约束：

> 遵循 `DESIGN_SYSTEM.md`：低调明度键（暗夜剑境 `#0c0d10` + 鎏金 `#f09c52`）或宣纸侘寂（`#faf8f3` + 朱砂 `#b83b26`）；左上 135° 锁定光源与 CNC 倒角高光；叠加 2.5% 胶片微颗粒去塑料化；瑞士网格对齐与大面积负空间；数据区遵循博朗功能风与高数据墨水比；**严禁**廉价紫粉 AI 霓虹渐变、杂乱假 HUD 水印、3D 图表垃圾与刺眼纯白描边。

---

## 7. 进阶工程与交互质感（5 大领域）

- **实时图形与 Shader 光学**（`CinemaWorld.tsx`）：2D **Curl Noise** 无散度旋度流场、指针 **SDF + Fresnel Rim** 菲涅尔边缘光、暗夜模式 **Selective Bloom Threshold + 次表面散射微光**。
- **程序化声景与交互音频**（`soundscape.ts`）：1.8s 立体声 **Convolution Reverb** 空间混响卷积、**ADSR + 低通滤波扫频**五声磬音与剑鸣、机械快门 Earcon（`playShutterClick`）与微交互阻尼刻度音（`playTick`）。
- **中文微观排版学**（`globals.css`）：标题 `text-wrap: balance`，正文 `max-width: 42em` 黄金阅读行长、`line-break: strict`（避头尾）、`hanging-punctuation`（标点悬挂）、`text-autospace: normal`（盘古之白）与等宽数字。
- **空间叙事与物理交互**（`RouteTransitionProvider.tsx` + `globals.css`）：原生 **View Transitions API** 光学镜头淡切 + Lenis 速度惯性倾斜 + 指针磁力场。
- **AI 时代交互范式**（`AiOracleModal.tsx` + `/api/md` + `/llms.txt`）：**Streaming Layout Stability** 防抖动流式渲染、行内 `[1][2]` **Citation Anchoring** 双向高亮溯源锚定与全站机器可读 Markdown 双层架构。
