# 骨见 · BoneSight

3D 交互式腰骶骨骼解剖图谱 Web 应用，聚焦 **腰椎 L1–L5**、**骶骨 S1–S5** 独立节段，向上延伸至 **下胸椎 T11–T12（含浮肋）**，向下延伸至 **尾骨与完整骨盆环（左右髂骨、坐骨、耻骨、骶髂关节与耻骨联合）**。

## 核心特性

- **教科书级 3D 解剖模型**：基于开放医学数据库 **BodyParts3D (DBCLS · CC BY-SA 2.1 JP)** 真实人体 CT/MRI 骨骼网格构建，经保体积 Taubin 平滑与多尺度烘焙环境光遮蔽（AO）处理，并精准分区为 29 个可独立点击高亮的解剖结构（含 S1–S5 独立节段）。
- **读音与临床科普卡片**：点击任意骨骼、椎间盘或关节平滑聚焦，展示中文名、带声调汉语拼音、易错字正音（如 `骶 dǐ`、`髂 qià`）、一键语音朗读、骨性标志与临床压痛关联。
- **腰椎屈曲生物力学模拟**：拖动或播放「站立中立位 ↔ 弯腰屈曲位」，实时演示 L5→T11 节段前屈及 L4–S1 椎间盘后缘受压高亮与盘压变化。
- **图层控制与外部模型导入**：支持防重叠 SVG 引线标注、骨盆半透明透视、常见腰臀痛热区（左骶髂关节与 L4–S1）、浅灰/深空暗黑主题切换，并支持导入外部 `.glb / .gltf` 高精度解剖模型。

## 本地开发

```bash
npm install
npm run dev
```

## 开源许可与医学模型署名

- 解剖网格来源：*BodyParts3D, © The Database Center for Life Science*, licensed under [CC Attribution-Share Alike 2.1 Japan](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html).
