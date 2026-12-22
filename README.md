# 声纹图谱 · Speech Atlas

**从一段声波，到一句被理解的话。**  
一个以教材第 5 章为主轴、带出处、可动手的 AI 语音识别与语音理解学习网页。

[**在线访问 →**](https://dgbb61.github.io/speech-atlas/) · [查看来源说明](https://dgbb61.github.io/speech-atlas/#sources)

![声纹图谱首页预览](docs/preview.png)

## 这是什么

这不是把书页拍照搬上网，而是一份**重新组织的学习手册**：

- **教材主线**：依据用户提供的 7 张教材照片（第 5 章 pp.152–165），整理 ASR 的定义、发展、分类、流程、信号分析、MFCC、经典识别模型、端到端方向与语音合成。
- **必要的补充**：用 Jurafsky & Martin 的 SLP Draft、Faruqui & Hakkani-Tür (2022) 及若干原始论文，补上 Mel 公式、现代 ASR 路线、语音理解（意图 + 槽位）、WER 与文化边界；所有补充都单独标注。
- **原创教学设计**：3 个互动实验、10 道带解析的自测题、7 张速查卡、重绘的波形 / 频谱示意图和一张学习路线图。

> 学习整理，非官方教材配套资料。本仓库不收录教材照片，也不复制教材或论文中的大段原文。

## 内容结构

| 模块 | 你会学到 | 依据 |
| --- | --- | --- |
| 01 定位 | ASR、NLU / SLU、TTS 的区别；应用领域 | 教材 p.153、p.165；补充 S2 |
| 02 历史 | 1952 → 今天的技术演进；中国 863 坐标 | 教材 pp.154–156；补充 S1、S3–S6 |
| 03 分类 | 发音方式、词汇量、方法、说话人四个维度 | 教材 pp.155–156 |
| 04 流程与数字化 | 预处理、抗混叠、预加重、采样 / 量化 / 编码 | 教材 pp.156–159 |
| 05 特征 | 短时分析、加窗、频谱包络、Mel 滤波、MFCC | 教材 pp.159–163；补充 S1 §15 |
| 06 识别 | HMM 路线、声学模型、语言模型、解码、CTC、编码器–解码器、自监督 | 教材 pp.161–164；补充 S1 §16 |
| 07 语音理解 | 意图识别、槽位填充、口语难点、WER 与 ASR–NLU 边界 | 补充 S1 §16.6、S2（**教材未展开**） |
| 08 语音合成 | 分析—存储—合成、波形合成、参数合成、应用 | 教材 p.165 可见部分 |

## 互动设计

1. **识别任务坐标**：点选四个分类维度，拼出当前识别任务的配置。
2. **NLU 语义拆解**：在“查天气 / 调灯光 / 识别出错”三个例句间切换，观察意图、槽位以及 ASR 错误如何向下游传播。
3. **Mel 频率实验室**：拖动频率滑块或点快速预设，实时查看哪些三角滤波器被点亮、对应 Mel 刻度及编号。
4. **10 题自测**：即时判分、逐题解析、回到对应小节；可重做，历史最佳只保存在本机。

所有实验均为**合成示意**，不是真实语音识别系统的输出或实测性能。

## 稳定性、可访问性与隐私

- **零外部依赖**：纯 HTML + CSS + JavaScript，无框架、无构建步骤、无 CDN、无外部字体请求、无统计 / 追踪脚本。
- **渐进增强**：脚本不可用时，正文、图示与速查卡仍可读，自测区域显示明确提示；页面仍没有横向滚动。
- **响应式**：在 1440 / 1280 / 1024 / 768 / 390 px 视口测试；小屏导航关闭后不遮挡内容，Mel 实验在窄屏改为上下布局。
- **本地状态**：已读进度（`speech-atlas:read-v1`）与自测最高分（`speech-atlas:quiz-best-v1`）只写入 `localStorage`；无登录、无上传。
- **可访问性**：语义大纲、跳转正文链接、可见焦点、原生单选组、状态播报、`prefers-reduced-motion` 降级与基础打印样式。
- **图片说明**：正文中的两幅图是带 `<title>` / `<desc>` 的 SVG；在页面里也有替代文本与图注。

## 本地预览

仓库根目录就是站点根目录，不需要安装依赖：

```bash
python -m http.server 8000
# 打开 http://localhost:8000/
```

也可以直接双击 `index.html` 浏览全部正文；通过本地 HTTP 服务访问时，本地存储与字体加载行为最接近线上环境。

## 目录

```text
.
├── index.html                  # 全部正文与语义结构
├── assets/
│   ├── styles.css              # 设计系统、响应式与打印样式
│   ├── app.js                  # 阅读进度、3 个互动实验、自测
│   ├── favicon.svg
│   ├── og-card.png             # 1200×630 分享封面
│   └── figures/
│       ├── framing.svg         # 原创：取帧与加窗示意
│       └── spectrum.svg        # 原创：频谱细结构与包络示意
├── docs/preview.png
├── .nojekyll                   # GitHub Pages：跳过 Jekyll
├── LICENSE
└── README.md
```

## 发布到 GitHub Pages

1. 把本目录推送到 GitHub 仓库的 `main` 分支。
2. 在仓库 **Settings → Pages → Build and deployment** 选择 **Deploy from a branch**，分支选 `main`、目录选 `/ (root)`。
3. 页面构建完成后即可访问 `https://<用户名>.github.io/speech-atlas/`。

页面使用相对路径，无需改仓库名即可在任意子路径下工作；Open Graph 中的绝对地址目前按 `https://dgbb61.github.io/speech-atlas/` 填写。

## 来源与证据口径

完整条目、章节 / 页码与访问日期都在网页的[来源与说明](https://dgbb61.github.io/speech-atlas/#sources)中：

- **教材**：赵克玲, 瞿新吉, 任燕. 人工智能概论——基础理论、编程语言及应用技术（第2版·微课视频版）. 清华大学出版社, 2025. ISBN 9787302686309. 本页依据的页码范围 pp.152–165。
- **S1**：Jurafsky & Martin, *Speech and Language Processing* (3rd ed. draft, 2026-08-19), chapters 3, 15, 16, 17, Appendix A.
- **S2**：Faruqui & Hakkani-Tür (2022), *Revisiting the Boundary between ASR and NLU in the Age of Conversational Dialog Systems*, Computational Linguistics 48(1), 221–232. DOI: 10.1162/coli_a_00430.
- **S3–S6**：Transformer (2017)、Deep Speech 2 (arXiv 2015 / ICASSP 2016)、wav2vec 2.0 (2020)、Whisper (arXiv 2022 / ICML 2023)。

几点约定：

- 教材内容为**转述**，不是逐字转录；关键数值与术语以照片为准。
- 不在教材照片中的定义、公式、模型与评测都标了“补充”并给出来源。
- 示意图、互动实验参数、教学例句和自测题是为教学构造的，不代表真实录音、产品或测量结果。
- SLP3 是在线草稿，章节编号可能更新；本页固定引用 2026-08-19 版本。
- 发现转述偏差，欢迎在 [Issues](https://github.com/DGBB61/speech-atlas/issues) 指出；以原始文献为准。

## License

[MIT](LICENSE) © 2026 DGBB61。教材、论文与其中内容的知识产权归原作者及出版方；本项目仅作学习整理与引用说明，不包含教材照片或论文原文。
