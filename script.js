const certificateDialog = document.querySelector('.certificate-dialog');
if (certificateDialog) {
  const certificateImage = certificateDialog.querySelector('img');
  const certificateTitle = certificateDialog.querySelector('.dialog-title');
  const closeButton = certificateDialog.querySelector('.dialog-close');
  let loadToken = 0;

  const revealImage = (token) => {
    if (token === loadToken) {
      certificateImage.classList.remove('is-loading');
    }
  };

  document.querySelectorAll('[data-certificate]').forEach((button) => {
    button.addEventListener('click', () => {
      const token = ++loadToken;
      certificateImage.classList.add('is-loading');
      certificateImage.onload = () => revealImage(token);
      certificateImage.onerror = () => revealImage(token);
      certificateImage.src = button.dataset.certificate;
      certificateImage.alt = button.dataset.title || '';
      certificateTitle.textContent = button.dataset.title || '';
      if (certificateImage.complete && certificateImage.naturalWidth > 0) {
        revealImage(token);
      }
      certificateDialog.showModal();
    });
  });

  if (closeButton) {
    closeButton.addEventListener('click', () => certificateDialog.close());
  }

  certificateDialog.addEventListener('click', (event) => {
    if (event.target === certificateDialog) certificateDialog.close();
  });

  certificateDialog.addEventListener('close', () => {
    loadToken += 1;
    certificateImage.onload = null;
    certificateImage.onerror = null;
    certificateImage.classList.remove('is-loading');
    certificateImage.removeAttribute('src');
    certificateImage.alt = '';
  });
}

const honorsMore = document.querySelector('.honors-more');
const honorsToggle = document.querySelector('.honors-toggle');
if (honorsMore && honorsToggle) {
  const label = honorsToggle.querySelector('.honors-toggle-label');
  const closedText = label ? label.textContent : '';
  honorsMore.hidden = true;
  honorsToggle.hidden = false;
  honorsToggle.addEventListener('click', () => {
    const willOpen = honorsMore.hidden;
    honorsMore.hidden = !willOpen;
    honorsToggle.setAttribute('aria-expanded', String(willOpen));
    if (label) {
      label.textContent = willOpen ? '收起' : closedText;
    }
  });
}

const copyStatus = document.getElementById('copy-status');

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for file:// or restricted contexts
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

document.querySelectorAll('[data-copy-email]').forEach((button) => {
  const defaultLabel = button.textContent.trim();
  let resetTimer = null;

  button.addEventListener('click', async () => {
    const email = button.dataset.copyEmail;
    if (!email) return;
    const copied = await copyText(email);
    if (!copied) return;
    if (resetTimer) clearTimeout(resetTimer);
    button.textContent = '已复制 ✓';
    button.classList.add('is-copied');
    if (copyStatus) {
      copyStatus.textContent = `已复制邮箱 ${email}`;
    }
    resetTimer = window.setTimeout(() => {
      button.textContent = defaultLabel;
      button.classList.remove('is-copied');
      resetTimer = null;
    }, 2000);
  });
});

const navLinks = Array.from(document.querySelectorAll('.site-header nav a[href^="#"]'));
const sections = navLinks
  .map((link) => {
    const target = document.querySelector(link.getAttribute('href'));
    return target ? { link, target } : null;
  })
  .filter(Boolean);

if (sections.length) {
  const setActiveLink = (activeLink) => {
    sections.forEach(({ link }) => {
      const isMatch = link === activeLink;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const visibleSections = new Map();
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visibleSections.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
        });
        if (window.scrollY < 160) {
          setActiveLink(null);
          return;
        }
        let best = null;
        let bestRatio = 0;
        sections.forEach((item) => {
          const ratio = visibleSections.get(item.target) || 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = item.link;
          }
        });
        if (best) {
          setActiveLink(best);
        }
      },
      { rootMargin: '-22% 0px -55% 0px', threshold: [0, 0.15, 0.35, 0.6] }
    );
    sections.forEach(({ target }) => observer.observe(target));
  }

  window.addEventListener(
    'scroll',
    () => {
      if (window.scrollY < 160) {
        setActiveLink(null);
      } else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48) {
        setActiveLink(sections[sections.length - 1].link);
      }
    },
    { passive: true }
  );
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const themeToggle = document.querySelector('[data-theme-toggle]');

function applyTheme(theme, persist = false) {
  const dark = theme === 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#070a10' : '#f5f8fc';
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeToggle.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
  themeToggle.querySelector('.theme-label').textContent = dark ? '浅色' : '深色';
  if (persist) {
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* Preferences may be blocked. */ }
  }
  window.dispatchEvent(new Event('portfolio-theme'));
}

function toggleTheme() {
  applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
}

applyTheme(root.dataset.theme);
themeToggle.hidden = false;
themeToggle.addEventListener('click', toggleTheme);
window.addEventListener('storage', (event) => {
  if (event.key === 'theme' || event.key === null) applyTheme(event.newValue);
});

const highlights = new WeakMap();
function jumpTo(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  const heading = target.querySelector('h1, h2, h3') || target;
  heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
  try { history.replaceState(null, '', hash); } catch { location.hash = hash; }
  target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
  clearTimeout(highlights.get(target));
  target.classList.add('is-flash');
  highlights.set(target, setTimeout(() => target.classList.remove('is-flash'), 1400));
}

document.querySelectorAll('[data-jump]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    jumpTo(link.dataset.jump);
  });
});
document.querySelector('[data-print-page]').addEventListener('click', () => window.print());

const cmdDialog = document.querySelector('.cmd-dialog');
if (typeof cmdDialog.showModal === 'function') {
  const trigger = document.querySelector('.cmd-trigger');
  const input = document.getElementById('cmd-input');
  const list = document.getElementById('cmd-list');
  const empty = cmdDialog.querySelector('.cmd-empty');
  const copyAction = async (value, label) => {
    const ok = await copyText(value);
    copyStatus.textContent = ok ? `已复制${label}` : `无法复制${label}`;
  };
  const index = [
    ['DEIMv2-X 量化与 TensorRT 部署', '项目', 'int8 fp16 onnx modelopt smoothquant dinov3 量化', '#deimv2-trt'],
    ['DIP 缺陷检测与域适应', '项目', 'yolov13 dann grl p2 pytorch 漏检 tensorrt', '#dip'],
    ['AI Sorting 历史图像筛查', '项目', 'dinov2 opencv 复判 roi 解码', '#ai-sorting'],
    ['检测工作台', '项目', 'deimv2 标注 训练 数据集 版本 tensorrt', '#workbench'],
    ['SAM 3 自动标注与智能体', '项目', 'sam3 agent skills 多模态 工具编排', '#autolabel'],
    ['体育赛事多目标追踪', '竞赛', 'ikcest ocr detr 球衣', '#competitions'],
    ['工作与实习经历', '板块', '真目 苏州 浙大 ros1 orb-slam3 ego-planner 无人机 机器人 视觉重定位', '#experience'],
    ['能力与工具', '板块', 'skill python c++ cmake linux git tensorrt 部署', '#skills'],
    ['竞赛与荣誉', '板块', '证书 奖项 awards', '#honors'],
    ['页面规格', '板块', '性能 源码 体积 specs', '#site-specs'],
    ['联系我', '板块', '邮箱 联系 contact', '#contact'],
    ['复制邮箱', '操作', 'email copy mail', () => copyAction('3078388291@qq.com', '邮箱')],
    ['复制主页链接', '操作', '网页 网址 url link', () => copyAction('https://258863.github.io/', '主页链接')],
    ['切换浅色 / 深色模式', '操作', 'dark light theme 主题', toggleTheme],
    ['打印 / 导出 PDF', '操作', 'print pdf 下载', () => window.print()],
  ];
  let results = [];
  let active = 0;
  function select(i, scroll = false) {
    active = i;
    const option = list.children[i];
    if (option) input.setAttribute('aria-activedescendant', option.id);
    else input.removeAttribute('aria-activedescendant');
    Array.from(list.children).forEach((item, n) => {
      item.classList.toggle('is-active', n === i);
      item.setAttribute('aria-selected', String(n === i));
    });
    if (scroll) option?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function activate(i) {
    const result = results[i];
    if (!result) return;
    cmdDialog.close();
    const action = result[3];
    if (typeof action === 'function') action();
    else jumpTo(action);
  }
  function render() {
    const tokens = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    results = index.filter(([title, group, keywords]) => tokens.every((token) => `${title} ${group} ${keywords}`.toLowerCase().includes(token)));
    list.replaceChildren(...results.map(([title, group], i) => {
      const item = document.createElement('div');
      item.className = 'cmd-item';
      item.id = `cmd-option-${i}`;
      item.setAttribute('role', 'option');
      const text = document.createElement('span');
      const badge = document.createElement('small');
      text.textContent = title;
      badge.textContent = group;
      item.append(text, badge);
      item.addEventListener('pointerenter', () => select(i));
      item.addEventListener('click', () => activate(i));
      return item;
    }));
    empty.hidden = results.length > 0;
    list.scrollTop = 0;
    select(0);
  }
  function open() {
    if (cmdDialog.open || certificateDialog?.open) return;
    input.value = '';
    render();
    input.setAttribute('aria-expanded', 'true');
    cmdDialog.showModal();
  }
  trigger.hidden = false;
  trigger.addEventListener('click', open);
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      open();
    }
  });
  cmdDialog.addEventListener('close', () => input.setAttribute('aria-expanded', 'false'));
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = ({ clientX, clientY }) => {
      const { left, right, top, bottom } = cmdDialog.getBoundingClientRect();
      return clientX < left || clientX > right || clientY < top || clientY > bottom;
    };
    let startedOutside;
    cmdDialog.addEventListener('pointerdown', (event) => { startedOutside = outside(event); });
    cmdDialog.addEventListener('pointerup', (event) => { if (startedOutside && outside(event)) cmdDialog.close(); });
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', (event) => {
    if (event.isComposing || event.keyCode === 229 || !results.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      select((active + step + results.length) % results.length, true);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      activate(active);
    }
  });
}

const cloud = document.getElementById('slam-canvas');
const ctx = cloud.getContext('2d');
if (ctx) {
  const stage = cloud.parentElement;
  stage.hidden = false;
  let seed = 3847;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const points = Array.from({ length: 1800 }, () => {
    const x = 2 * random() - 1;
    const z = 2 * random() - 1;
    const y = .24 * Math.sin(5 * x + 2 * z) + .15 * Math.cos(7 * z - 3 * x) + .22 * Math.exp(-8 * (x * x + z * z));
    return { x, y, z, group: Math.floor(random() * 3) };
  });
  let width, height, time = 0, lastTime = 0, frame = 0, visible = true, pointer = null;
  let tiltX = 0, tiltY = 0;
  function draw() {
    const dark = root.dataset.theme === 'dark';
    ctx.clearRect(0, 0, width, height);
    const scale = Math.min(width * .32, height * .63);
    const yaw = .42 + Math.sin(time * .33) * .28 + tiltX * .24;
    const pitch = .59 + tiltY * .15;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    function project(x, y, z) {
      const depth = z * cy - x * sy;
      const perspective = 1 / (1 + depth * .11);
      return [(x * cy + z * sy) * perspective, (depth * sp - y * cp) * perspective];
    }
    const colors = dark ? ['#438dfb66', '#54bbffae', '#9fe7ffcc'] : ['#4a80af66', '#3f72a6a0', '#2d619bbe'];
    const paths = colors.map(() => new Path2D());
    for (const { x, y, z, group } of points) {
      const [u, v] = project(x, y + .026 * Math.sin(time * 1.7 + 3 * x + 3 * z), z);
      let px = width * .52 + u * scale;
      let py = height * .49 + v * scale;
      if (pointer) {
        const dx = px - pointer.x, dy = py - pointer.y;
        const d = Math.hypot(dx, dy);
        const push = Math.max(0, 1 - d / 58) * .42;
        px += dx * push;
        py += dy * push;
      }
      const radius = .62 + group * .32;
      paths[group].moveTo(px + radius, py);
      paths[group].arc(px, py, radius, 0, 2 * Math.PI);
    }
    paths.forEach((path, i) => { ctx.fillStyle = colors[i]; ctx.fill(path); });
    ctx.lineWidth = 1;
    ctx.strokeStyle = ctx.fillStyle = dark ? '#88a8cd' : '#52677d';
    ctx.font = '9px monospace';
    const ox = 30, oy = height - 21;
    for (const [name, x, y, z] of [['X', 1, 0, 0], ['Y', 0, 1, 0], ['Z', 0, 0, -1]]) {
      const [u, v] = project(x, y, z);
      const ax = ox + u * 22, ay = oy + v * 22;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.fillText(name, ax + (u < 0 ? -7 : 2), ay + (v > 0 ? 8 : -2));
    }
  }
  function tick(now) {
    frame = 0;
    if (lastTime) time += Math.min((now - lastTime) / 1000, .05);
    lastTime = now;
    tiltX += ((pointer ? pointer.x / width * 2 - 1 : 0) - tiltX) * .085;
    tiltY += ((pointer ? pointer.y / height * 2 - 1 : 0) - tiltY) * .085;
    draw();
    sync();
  }
  function sync() {
    if (visible && !document.hidden && !reducedMotion.matches) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = lastTime = 0;
    }
  }
  function resize() {
    width = cloud.clientWidth;
    height = cloud.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cloud.width = Math.round(width * dpr);
    cloud.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cloud);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    const bounds = stage.getBoundingClientRect();
    visible = bounds.top < window.innerHeight && bounds.bottom > 0;
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(stage);
  }
  stage.addEventListener('pointermove', (event) => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    const rect = cloud.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  stage.addEventListener('pointerleave', () => { pointer = null; });
  document.addEventListener('visibilitychange', sync);
  reducedMotion.addEventListener('change', () => { pointer = null; tiltX = tiltY = 0; draw(); sync(); });
  window.addEventListener('portfolio-theme', draw);
  resize();
  sync();
}

const bench = document.querySelector('.bento-bench');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  bench.classList.add('bench-animate');
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    bench.classList.add('is-visible');
    observer.disconnect();
  }, { threshold: .2 }).observe(bench);
} else {
  bench.classList.add('is-visible');
}

const card = document.querySelector('.idcard');
card.addEventListener('pointermove', (event) => {
  if (reducedMotion.matches || event.pointerType === 'touch') return;
  const rect = card.getBoundingClientRect();
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const x = clamp((event.clientX - rect.left) / rect.width);
  const y = clamp((event.clientY - rect.top) / rect.height);
  card.style.setProperty('--mx', `${x * 100}%`);
  card.style.setProperty('--my', `${y * 100}%`);
  card.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
  card.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
});
card.addEventListener('pointerleave', () => {
  for (const prop of ['--mx', '--my', '--rx', '--ry']) card.style.removeProperty(prop);
});
window.addEventListener('load', () => {
  const navigation = performance.getEntriesByType('navigation')[0];
  const time = navigation?.domContentLoadedEventEnd;
  if (time > 0) document.getElementById('spec-load').textContent = `${Math.round(time)} ms`;
});
