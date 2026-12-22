/* 声纹图谱 · 交互脚本
   无需构建、无需依赖。所有功能均为渐进增强：
   - 正文与图示在脚本不可用时仍可阅读；
   - 阅读进度与自测最佳成绩只存在本地浏览器；
   - 实验图表使用合成数据，仅作教学示意。 */
'use strict';

(function () {
  // ---------------------------------------------------------------- utilities
  const readStore = (key, fallback) => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  };

  const writeStore = (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  };

  const reducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------- reading progress UI
  function initReadingProgress() {
    const STORAGE_KEY = 'speech-atlas:read-v1';
    const lessons = Array.from(document.querySelectorAll('.lesson[id]'));
    const lessonIds = lessons.map((lesson) => lesson.id);
    const completeButtons = Array.from(document.querySelectorAll('[data-complete]'));
    const railLinks = Array.from(document.querySelectorAll('.rail-link'));
    const doneCount = document.getElementById('done-count');
    const railFill = document.getElementById('rail-bar-fill');
    const resetButton = document.getElementById('reset-progress');
    const progress = document.querySelector('.read-progress');
    const progressBar = document.getElementById('read-progress-bar');
    const toTop = document.getElementById('to-top');

    if (!lessons.length || !completeButtons.length) return;

    let read = readStore(STORAGE_KEY, []);
    if (!Array.isArray(read)) read = [];
    read = read.filter((id, index) => lessonIds.includes(id) && read.indexOf(id) === index);

    const saveRead = () => writeStore(STORAGE_KEY, read);

    const syncReadUI = () => {
      if (doneCount) doneCount.textContent = String(read.length);
      if (railFill) {
        railFill.style.width = `${lessonIds.length ? (read.length / lessonIds.length) * 100 : 0}%`;
      }
      completeButtons.forEach((button) => {
        const isDone = read.includes(button.dataset.complete);
        const label = button.querySelector('.complete-label');
        button.setAttribute('aria-pressed', String(isDone));
        if (label) label.textContent = isDone ? '已读 · 点击取消' : '标记本节已读';
      });
      railLinks.forEach((link) => {
        link.classList.toggle('is-done', read.includes(link.dataset.rail));
      });
      if (resetButton) resetButton.hidden = read.length === 0;
    };

    completeButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.dataset.complete;
        if (!lessonIds.includes(id)) return;
        if (read.includes(id)) {
          read = read.filter((item) => item !== id);
        } else {
          read.push(id);
        }
        saveRead();
        syncReadUI();
      });
    });

    if (resetButton) {
      resetButton.addEventListener('click', () => {
        read = [];
        saveRead();
        syncReadUI();
      });
    }

    // Reading progress bar + current-section highlight + back-to-top visibility.
    let scrollScheduled = false;
    const onScrollFrame = () => {
      scrollScheduled = false;
      const doc = document.documentElement;
      const max = Math.max(0, doc.scrollHeight - window.innerHeight);
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      const percent = Math.round(ratio * 100);
      if (progressBar) progressBar.style.width = `${ratio * 100}%`;
      if (progress) progress.setAttribute('aria-valuenow', String(percent));
      if (toTop) toTop.classList.toggle('is-visible', window.scrollY > 800);

      let activeId = null;
      for (const lesson of lessons) {
        if (lesson.getBoundingClientRect().top <= 170) activeId = lesson.id;
      }
      railLinks.forEach((link) => {
        const active = link.dataset.rail === activeId;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const requestScrollFrame = () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      window.requestAnimationFrame(onScrollFrame);
    };
    window.addEventListener('scroll', requestScrollFrame, { passive: true });
    window.addEventListener('resize', requestScrollFrame, { passive: true });

    syncReadUI();
    onScrollFrame();
  }

  // ------------------------------------------------------------ mobile menu UX
  function initMobileMenu() {
    const menu = document.querySelector('.nav-mobile');
    if (!menu) return;
    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => { menu.open = false; });
    });
    document.addEventListener('click', (event) => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        const summary = menu.querySelector('summary');
        if (summary) summary.focus();
      }
    });
  }

  // ------------------------------------------------------ experiment 01: task
  function initTaskExplorer() {
    const form = document.getElementById('task-form');
    if (!form) return;
    const groups = [
      ['task-speaker', 'speaker'],
      ['task-speech', 'speech'],
      ['task-vocab', 'vocab'],
      ['task-method', 'method']
    ];
    const update = () => {
      groups.forEach(([name, key]) => {
        const chosen = form.querySelector(`input[name="${name}"]:checked`);
        const target = document.querySelector(`#task-summary [data-task="${key}"]`);
        if (chosen && target) target.textContent = chosen.value;
      });
    };
    form.addEventListener('change', update);
    form.addEventListener('submit', (event) => event.preventDefault());
    update();
  }

  // ------------------------------------------------- experiment 02: NLU parser
  const NLU_EXAMPLES = {
    weather: {
      label: '用户说的话',
      utterance: '“帮我查一下明天北京的天气。”',
      asr: null,
      intent: '查询天气',
      code: 'weather.query',
      slots: [
        { name: '时间', value: '明天' },
        { name: '地点', value: '北京' }
      ],
      note: '一个教学例句：把“想做什么”与“需要哪些参数”分开，就是意图识别与槽位填充的常见形式。'
    },
    light: {
      label: '用户说的话',
      utterance: '“把客厅的灯调暗一点。”',
      asr: null,
      intent: '调节设备',
      code: 'device.adjust',
      slots: [
        { name: '设备', value: '客厅的灯' },
        { name: '属性', value: '亮度' },
        { name: '方向', value: '调暗' }
      ],
      note: '同一个“调暗”，既要知道操作对象（设备槽位），也要知道调整的属性和方向。'
    },
    error: {
      label: '用户原本要说',
      utterance: '“帮我订一张去上海的机票。”',
      asr: '“帮我订一张去商海的机票。”',
      intent: '预订机票',
      code: 'flight.book',
      slots: [
        { name: '目的地', value: '上海 → 商海', missing: true },
        { name: '票种', value: '机票' }
      ],
      note: 'ASR 把“上海”听成“商海”，下游的目的地槽位随之出错。这个例子说明：识别不是“前一步做完就结束”，语义系统需要知道上游可能出错。'
    }
  };

  function initNluDemo() {
    const demoTabs = Array.from(document.querySelectorAll('.demo-tabs [data-example]'));
    const output = document.getElementById('nlu-output');
    if (!demoTabs.length || !output) return;

    const utteranceLabel = document.getElementById('nlu-utterance-label');
    const utterance = document.getElementById('nlu-utterance');
    const asrLine = document.getElementById('nlu-asr-line');
    const asrText = document.getElementById('nlu-asr-text');
    const intent = document.getElementById('nlu-intent');
    const intentCode = document.getElementById('nlu-intent-code');
    const slotsBox = document.getElementById('nlu-slots');
    const note = document.getElementById('nlu-note');

    const render = (key) => {
      const example = NLU_EXAMPLES[key];
      if (!example) return;
      if (utteranceLabel) utteranceLabel.textContent = example.label;
      if (utterance) utterance.textContent = example.utterance;
      if (asrLine && asrText) {
        asrLine.hidden = !example.asr;
        asrText.textContent = example.asr || '';
      }
      if (intent) intent.textContent = example.intent;
      if (intentCode) intentCode.textContent = example.code;
      if (slotsBox) {
        slotsBox.replaceChildren();
        example.slots.forEach((slot) => {
          const pill = document.createElement('span');
          pill.className = `slot-pill${slot.missing ? ' is-missing' : ''}`;
          const label = document.createElement('em');
          label.textContent = slot.name;
          const value = document.createElement('b');
          value.textContent = slot.value;
          pill.append(label, value);
          slotsBox.appendChild(pill);
        });
      }
      if (note) note.textContent = example.note;
      output.dataset.example = key;
      demoTabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.example === key)));
    };

    demoTabs.forEach((tab) => {
      tab.addEventListener('click', () => render(tab.dataset.example));
    });
    render('weather');
  }

  // ------------------------------------------------------ experiment 03: Mel lab
  function initMelLab() {
    const input = document.getElementById('mel-freq');
    const svg = document.getElementById('mel-chart');
    if (!input || !svg) return;

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const M = 24;
    const F_MIN = 100;
    const F_MAX = 8000;
    const VIEW_W = 1000;
    const VIEW_H = 260;
    const BASELINE = 243;
    const TOP_Y = 16;
    const FALLBACK_TOP = 70;

    const hzToMel = (hz) => 1127 * Math.log(1 + hz / 700);
    const melToHz = (mel) => 700 * (Math.exp(mel / 1127) - 1);
    const melMin = hzToMel(F_MIN);
    const melMax = hzToMel(F_MAX);

    // M filters need M + 2 boundaries: each filter i spans edge[i]..edge[i+2].
    const edges = [];
    for (let i = 0; i < M + 2; i += 1) {
      edges.push(melToHz(melMin + ((melMax - melMin) * i) / (M + 1)));
    }
    const xOfHz = (hz) => (hz / F_MAX) * VIEW_W;
    const makeSvg = (tag, attributes) => {
      const node = document.createElementNS(SVG_NS, tag);
      Object.keys(attributes).forEach((key) => node.setAttribute(key, String(attributes[key])));
      return node;
    };

    const titleNode = makeSvg('title', {});
    titleNode.textContent = 'Mel 三角滤波器组';
    svg.appendChild(titleNode);

    // Faint vertical guides at every 1 kHz.
    for (let hz = 1000; hz < F_MAX; hz += 1000) {
      const x = xOfHz(hz).toFixed(1);
      svg.appendChild(makeSvg('line', { class: 'mel-grid-line', x1: x, y1: TOP_Y, x2: x, y2: BASELINE }));
    }
    // A soft guide at the maximum triangular-filter height.
    [0.5, 1].forEach((level) => {
      const y = (BASELINE - (BASELINE - FALLBACK_TOP) * 0.82 * level).toFixed(1);
      svg.appendChild(makeSvg('line', { class: 'mel-grid-line', x1: 0, y1: y, x2: VIEW_W, y2: y }));
    });
    svg.appendChild(makeSvg('line', { class: 'mel-baseline', x1: 0, y1: BASELINE, x2: VIEW_W, y2: BASELINE }));

    const filters = [];
    for (let i = 0; i < M; i += 1) {
      const left = xOfHz(edges[i]);
      const center = xOfHz(edges[i + 1]);
      const right = xOfHz(edges[i + 2]);
      const path = makeSvg('path', {
        class: 'mel-filter',
        d: `M ${left.toFixed(2)} ${BASELINE} L ${center.toFixed(2)} ${FALLBACK_TOP} L ${right.toFixed(2)} ${BASELINE} Z`
      });
      svg.appendChild(path);
      filters.push({ path, leftHz: edges[i], centerHz: edges[i + 1], rightHz: edges[i + 2] });
    }

    const marker = makeSvg('line', {
      class: 'mel-marker', x1: 0, y1: 8, x2: 0, y2: BASELINE + 1
    });
    svg.appendChild(marker);

    const readoutHz = document.getElementById('mel-readout-hz');
    const readoutMel = document.getElementById('mel-readout-mel');
    const readoutActive = document.getElementById('mel-readout-active');
    const fallback = document.getElementById('mel-fallback');
    if (fallback) fallback.hidden = true;
    svg.setAttribute('aria-hidden', 'false');

    const formatHz = (hz) => `${Math.round(hz).toLocaleString('en-US')} Hz`;
    const activeLabel = (indices) => {
      if (!indices.length) return '位于滤波器边缘';
      const ranges = [];
      let start = indices[0];
      let previous = indices[0];
      for (let i = 1; i < indices.length; i += 1) {
        if (indices[i] === previous + 1) {
          previous = indices[i];
        } else {
          ranges.push([start, previous]);
          start = indices[i];
          previous = indices[i];
        }
      }
      ranges.push([start, previous]);
      return ranges
        .map(([a, b]) => (a === b ? `#${a}` : `#${a} – #${b}`))
        .join('、');
    };

    const update = () => {
      const value = Math.min(F_MAX, Math.max(F_MIN, Number(input.value) || 1700));
      const x = xOfHz(value);
      const activeIndices = [];

      filters.forEach((filter, index) => {
        let weight = 0;
        if (value > filter.leftHz && value <= filter.centerHz) {
          weight = (value - filter.leftHz) / (filter.centerHz - filter.leftHz);
        } else if (value > filter.centerHz && value < filter.rightHz) {
          weight = (filter.rightHz - value) / (filter.rightHz - filter.centerHz);
        }
        const isOn = weight > 0.0005;
        filter.path.classList.toggle('is-active', isOn);
        filter.path.style.fillOpacity = isOn ? String(0.14 + 0.74 * weight) : '1';
        filter.path.style.strokeOpacity = isOn ? String(0.64 + 0.36 * Math.min(1, weight * 1.6)) : '1';
        if (isOn) activeIndices.push(index + 1);
      });

      marker.setAttribute('x1', x.toFixed(2));
      marker.setAttribute('x2', x.toFixed(2));

      const pct = ((value - Number(input.min)) / (Number(input.max) - Number(input.min))) * 100;
      input.style.setProperty('--range', `${Math.max(0, Math.min(100, pct))}%`);
      if (readoutHz) readoutHz.textContent = formatHz(value);
      const freqOut = document.getElementById('mel-freq-out');
      if (freqOut) freqOut.textContent = formatHz(value);
      if (readoutMel) readoutMel.textContent = `≈ ${Math.round(hzToMel(value)).toLocaleString('en-US')} mel`;
      if (readoutActive) readoutActive.textContent = activeLabel(activeIndices);

      const aria = `Mel 三角滤波器组。当前频率 ${formatHz(value)}，位于 Mel 刻度 ${Math.round(hzToMel(value))}，点亮滤波器 ${activeLabel(activeIndices)}。`;
      svg.setAttribute('aria-label', aria);
    };

    input.addEventListener('input', update);
    document.querySelectorAll('[data-preset]').forEach((button) => {
      button.addEventListener('click', () => {
        const preset = Number(button.dataset.preset);
        if (!Number.isFinite(preset)) return;
        input.value = String(Math.min(Number(input.max), Math.max(Number(input.min), preset)));
        update();
      });
    });

    update();
  }

  // --------------------------------------------------------------- quiz logic
  const QUIZ = [
    {
      question: '按教材的分类，下列哪一组通常被认为是最复杂的识别任务？',
      options: [
        '特定说话人、小词汇量、孤立词',
        '非特定说话人、大词汇量、连续语音',
        '特定说话人、大词汇量、关键词检出',
        '非特定说话人、小词汇量、孤立词'
      ],
      answer: 1,
      explanation: '教材 p.156 给出了一组明确的难度坐标：最简单的是特定说话人、小词汇量、孤立词；最复杂的是非特定说话人、大词汇量、连续语音。',
      source: '教材 p.156',
      section: 'm3',
      sectionLabel: '回看第 03 节'
    },
    {
      question: '在采样前做防混叠滤波，教材给出的主要目的是什么？',
      options: [
        '补偿语音高频端的衰减',
        '抑制 50 Hz 的工频干扰',
        '限制信号带宽，避免采样率不足时发生频谱混叠',
        '把连续时间的幅度转换成离散采样点'
      ],
      answer: 2,
      explanation: '教材 p.157：防混叠滤波限制信号带宽，滤除高于 1/2 采样频率的成分或噪声；如果采样率不足，就会发生频谱混叠，使高频成分失真。工频干扰滤波是另一项处理。',
      source: '教材 p.157',
      section: 'm4',
      sectionLabel: '回看第 04 节'
    },
    {
      question: '关于预加重，下列哪项最符合教材的表述？',
      options: [
        '在压缩音频之后去除环境噪声',
        '补偿语音高频端约 −6 dB/倍频程的衰减，使频谱更平坦',
        '把连续时间离散成采样点',
        '只用于语音合成，不影响语音识别'
      ],
      answer: 1,
      explanation: '教材 p.158：语音平均功率谱的高频端（约 800 Hz 以上）按 −6 dB/倍频程跌落，预加重的目的是提升高频，使频谱平坦，便于频谱分析或声道参数分析。',
      source: '教材 p.158',
      section: 'm4',
      sectionLabel: '回看第 04 节'
    },
    {
      question: '一帧长 20 ms、帧移 10 ms，相邻两帧的重叠部分是多少？',
      options: [
        '0 ms，完全不重叠',
        '5 ms，帧长的四分之一',
        '10 ms，恰好是帧长的一半',
        '20 ms，完全重叠'
      ],
      answer: 2,
      explanation: '帧移是相邻两帧起始位置之差：重叠 = 帧长 − 帧移 = 20 − 10 = 10 ms，正好是半帧。教材 p.160 提到帧移常取帧长的一半或固定 10 ms。',
      source: '教材 p.160',
      section: 'm5',
      sectionLabel: '回看第 05 节'
    },
    {
      question: '教材指出，Mel 尺度三角滤波器组的主要作用之一是？',
      options: [
        '把连续语音切成一个个短时帧',
        '平滑频谱、抑制谐波并突出共振峰，同时降低特征维度',
        '给候选词序列计算语言模型概率',
        '保留频谱的相位信息'
      ],
      answer: 1,
      explanation: '教材 p.162 列出两个主要目的：一是对频谱平滑、消除谐波作用，突出原始语音的共振峰；二是在保留需要的信息的同时，把一帧压缩成较低维的向量，降低运算量。',
      source: '教材 p.162',
      section: 'm5',
      sectionLabel: '回看第 05 节'
    },
    {
      question: '下列哪一条是教材图 5-10 所示 MFCC 流程的正确顺序？',
      options: [
        '预加重/分帧/加窗 → FFT → 取绝对值或平方 → Mel 滤波 → 取对数 → DCT → 动态特征',
        'FFT → 分帧/加窗 → Mel 滤波 → DCT → 取对数 → 预加重 → 动态特征',
        '分帧/加窗 → 语言模型 → FFT → Mel 滤波 → 取对数 → DCT → 动态特征',
        'Mel 滤波 → FFT → 取绝对值或平方 → 取对数 → 加窗 → DCT → 动态特征'
      ],
      answer: 0,
      explanation: '按教材 p.161 的图 5-10：输入先预加重、分帧、加窗，再做 FFT；对结果取绝对值或平方后经过 Mel 滤波，接着取对数、DCT，最后加入动态特征。',
      source: '教材 p.161',
      section: 'm5',
      sectionLabel: '回看第 05 节'
    },
    {
      question: '用户说：“把客厅的灯调暗一点。”系统输出“意图=调节灯光；设备=客厅的灯；方向=调暗”。这最直接属于哪类任务？',
      options: [
        '声学模型训练',
        '意图识别与槽位填充（SLU / NLU）',
        '语音合成中的波形拼接',
        'Mel 三角滤波'
      ],
      answer: 1,
      explanation: '判断意图，并找出完成意图所需的参数，正是口语理解中最常见的意图预测与槽位填充任务；这部分不是教材照片里的内容，属于补充 S2。',
      source: '补充 S2 §3.2',
      section: 'm7',
      sectionLabel: '回看第 07 节'
    },
    {
      question: '参考文本共 4 个词，系统输出相对它有 1 个替换、0 个删除、0 个插入。按 WER 公式，词错率是多少？',
      options: ['0%', '20%', '25%', '100%'],
      answer: 2,
      explanation: 'WER = (S + D + I) / N × 100% = (1 + 0 + 0) / 4 × 100% = 25%。WER 是教材外的补充，公式见 SLP3 §16.6。',
      source: '补充 S1 §16.6',
      section: 'm7',
      sectionLabel: '回看第 07 节'
    },
    {
      question: '在教材介绍的经典语音识别系统中，语言模型的主要作用是？',
      options: [
        '把声音的连续时间离散化',
        '给候选词序列打分，约束搜索，帮助区分同音词',
        '直接保存语音合成用的波形基元',
        '把输入语音的采样率提高到两倍'
      ],
      answer: 1,
      explanation: '教材 pp.163–164：语言模型用来约束单词搜索，评估词序列的可能性，从而排除不合理的候选，帮助在同音词中作选择。SLP3 第 3 章也把语言模型定义为对下一词概率建模。',
      source: '教材 pp.163–164；补充 S1 第 3 章',
      section: 'm6',
      sectionLabel: '回看第 06 节'
    },
    {
      question: '关于 CTC，下列哪项正确？',
      options: [
        '它要求每个输入帧都有人工标注的字符',
        '它引入空白符，使模型可以建模未分段的输入–输出序列，并对多种对齐路径的概率求和',
        '它是把倒谱系数拼接成语音波形的合成方法',
        '它规定 Mel 滤波器只能有 26 个'
      ],
      answer: 1,
      explanation: 'CTC 在输出词表中加入空白符，并允许同一标签重复；它把所有能折叠成同一文本的对齐路径的概率相加，因此不要求逐帧对齐标注。见补充 S1 §16.5。',
      source: '补充 S1 §16.5',
      section: 'm6',
      sectionLabel: '回看第 06 节'
    }
  ];

  function initQuiz() {
    const form = document.getElementById('quiz-form');
    const mount = document.getElementById('quiz-mount');
    if (!form || !mount) return;

    const submitButton = document.getElementById('quiz-submit');
    const resetButton = document.getElementById('quiz-reset');
    const status = document.getElementById('quiz-status');
    const result = document.getElementById('quiz-result');
    const bestLine = document.getElementById('quiz-best');
    const BEST_KEY = 'speech-atlas:quiz-best-v1';
    const LETTERS = ['A', 'B', 'C', 'D'];
    let graded = false;

    const radioName = (index) => `quiz-q-${index}`;

    // Build accessible fieldsets from the question bank.
    QUIZ.forEach((item, qIndex) => {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'quiz-q';
      fieldset.dataset.q = String(qIndex);
      const legend = document.createElement('legend');
      const number = document.createElement('span');
      number.className = 'quiz-q-no';
      number.textContent = String(qIndex + 1).padStart(2, '0');
      const text = document.createElement('span');
      text.className = 'quiz-q-text';
      text.textContent = item.question;
      legend.append(number, text);

      const options = document.createElement('div');
      options.className = 'quiz-options';
      item.options.forEach((optionText, oIndex) => {
        const label = document.createElement('label');
        label.className = 'quiz-option';
        const radio = document.createElement('input');
        radio.className = 'quiz-radio';
        radio.type = 'radio';
        radio.name = radioName(qIndex);
        radio.value = String(oIndex);
        radio.id = `quiz-q-${qIndex}-opt-${oIndex}`;
        const mark = document.createElement('span');
        mark.className = 'quiz-option-mark';
        mark.textContent = LETTERS[oIndex];
        const value = document.createElement('span');
        value.className = 'quiz-option-text';
        value.textContent = optionText;
        const indicator = document.createElement('span');
        indicator.className = 'quiz-option-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        label.append(radio, mark, value, indicator);
        options.appendChild(label);
      });

      const feedback = document.createElement('div');
      feedback.className = 'quiz-feedback';
      feedback.id = `quiz-feedback-${qIndex}`;
      feedback.hidden = true;
      fieldset.append(legend, options, feedback);
      mount.appendChild(fieldset);
    });

    const selectedAnswer = (qIndex) => {
      const chosen = form.querySelector(`input[name="${radioName(qIndex)}"]:checked`);
      return chosen ? Number(chosen.value) : -1;
    };
    const answeredCount = () =>
      QUIZ.reduce((count, _item, qIndex) => count + (selectedAnswer(qIndex) >= 0 ? 1 : 0), 0);
    const refreshStatus = () => {
      if (status) status.textContent = `已答 ${answeredCount()} / ${QUIZ.length}`;
    };
    const setBestLine = (best) => {
      if (!bestLine) return;
      if (Number.isFinite(best) && best > 0) {
        bestLine.hidden = false;
        bestLine.textContent = `历史最佳：${best} / ${QUIZ.length}`;
      } else {
        bestLine.hidden = true;
      }
    };

    const bestSaved = readStore(BEST_KEY, 0);
    setBestLine(typeof bestSaved === 'number' ? bestSaved : 0);

    form.addEventListener('change', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || !target.classList.contains('quiz-radio')) return;
      const fieldset = target.closest('.quiz-q');
      if (fieldset) {
        fieldset.classList.remove('needs-answer');
        fieldset.querySelectorAll('.quiz-option').forEach((label) => {
          const input = label.querySelector('.quiz-radio');
          label.classList.toggle('is-selected', Boolean(input && input.checked));
        });
      }
      refreshStatus();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (graded) return;

      const missing = [];
      QUIZ.forEach((_item, qIndex) => {
        if (selectedAnswer(qIndex) < 0) missing.push(qIndex);
      });
      if (missing.length) {
        QUIZ.forEach((_item, qIndex) => {
          const fieldset = mount.querySelector(`.quiz-q[data-q="${qIndex}"]`);
          if (fieldset) fieldset.classList.toggle('needs-answer', selectedAnswer(qIndex) < 0);
        });
        if (status) status.textContent = `还剩 ${missing.length} 题未作答`;
        const firstFieldset = mount.querySelector(`.quiz-q[data-q="${missing[0]}"]`);
        if (firstFieldset) {
          firstFieldset.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
          const firstRadio = firstFieldset.querySelector('.quiz-radio');
          if (firstRadio) firstRadio.focus({ preventScroll: true });
        }
        return;
      }

      graded = true;
      let score = 0;

      QUIZ.forEach((item, qIndex) => {
        const fieldset = mount.querySelector(`.quiz-q[data-q="${qIndex}"]`);
        if (!fieldset) return;
        const chosenIndex = selectedAnswer(qIndex);
        const isCorrect = chosenIndex === item.answer;
        if (isCorrect) score += 1;
        fieldset.classList.remove('needs-answer');
        fieldset.classList.add('is-graded');

        fieldset.querySelectorAll('.quiz-option').forEach((label, oIndex) => {
          const radio = label.querySelector('.quiz-radio');
          label.classList.remove('is-selected');
          label.classList.toggle('is-correct', oIndex === item.answer);
          label.classList.toggle('is-wrong', oIndex === chosenIndex && !isCorrect);
          if (radio) radio.disabled = true;
        });

        const feedback = document.getElementById(`quiz-feedback-${qIndex}`);
        if (feedback) {
          feedback.hidden = false;
          feedback.className = `quiz-feedback ${isCorrect ? 'is-ok' : 'is-miss'}`;
          feedback.replaceChildren();
          const heading = document.createElement('b');
          heading.textContent = isCorrect ? '答对了。' : `正确答案：${LETTERS[item.answer]}。`;
          const explanation = document.createElement('span');
          explanation.textContent = item.explanation;
          const meta = document.createElement('span');
          meta.className = 'fb-src';
          meta.append(document.createTextNode(`依据：${item.source} · `));
          const link = document.createElement('a');
          link.href = `#${item.section}`;
          link.textContent = `${item.sectionLabel} →`;
          meta.appendChild(link);
          feedback.append(heading, explanation, meta);
        }
      });

      let best = readStore(BEST_KEY, 0);
      if (typeof best !== 'number' || !Number.isFinite(best)) best = 0;
      if (score > best) {
        best = score;
        writeStore(BEST_KEY, best);
      }
      setBestLine(best);

      let title = '';
      let comment = '';
      if (score === QUIZ.length) {
        title = '满分，链路讲通了。';
        comment = '从信号、特征到模型与理解，你都能给出有依据的解释。可以回到来源页，随手读一篇原始文献。';
      } else if (score >= 8) {
        title = '主线很稳，只剩几处细节。';
        comment = '先看错题的解析，再回对应小节核对；尤其留意“方法—作用”的对应关系。';
      } else if (score >= 6) {
        title = '基本盘有了，再把断点补上。';
        comment = '跟着错题解析回到对应小节，把每个名词放回流程中的位置，然后再测一次。';
      } else {
        title = '别急，先回到地图。';
        comment = '先读一遍速查卡，再带着问题重看第 04–06 节。把一条链路讲顺，比背十个名词更重要。';
      }

      if (result) {
        result.hidden = false;
        result.replaceChildren();
        const head = document.createElement('div');
        head.className = 'quiz-result-head';
        const strong = document.createElement('strong');
        strong.textContent = `${score} / ${QUIZ.length}`;
        const span = document.createElement('span');
        span.textContent = title;
        head.append(strong, span);
        const para = document.createElement('p');
        para.textContent = comment;
        result.append(head, para);
      }
      if (status) status.textContent = `得分 ${score} / ${QUIZ.length}`;
      if (submitButton) submitButton.hidden = true;
      if (resetButton) resetButton.hidden = false;
      if (result) result.focus({ preventScroll: true });
    });

    if (resetButton) {
      resetButton.addEventListener('click', () => {
        graded = false;
        form.reset();
        mount.querySelectorAll('.quiz-q').forEach((fieldset) => {
          fieldset.classList.remove('needs-answer', 'is-graded');
          fieldset.querySelectorAll('.quiz-option').forEach((label) => {
            label.classList.remove('is-selected', 'is-correct', 'is-wrong');
            const radio = label.querySelector('.quiz-radio');
            if (radio) radio.disabled = false;
          });
        });
        mount.querySelectorAll('.quiz-feedback').forEach((feedback) => {
          feedback.hidden = true;
          feedback.replaceChildren();
          feedback.className = 'quiz-feedback';
        });
        if (result) {
          result.hidden = true;
          result.replaceChildren();
        }
        if (submitButton) {
          submitButton.hidden = false;
          submitButton.focus({ preventScroll: true });
        }
        resetButton.hidden = true;
        refreshStatus();
      });
    }

    refreshStatus();
  }

  // ---------------------------------------------------------------------- init
  function init() {
    document.documentElement.classList.add('js');
    initReadingProgress();
    initMobileMenu();
    initTaskExplorer();
    initNluDemo();
    initMelLab();
    initQuiz();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
