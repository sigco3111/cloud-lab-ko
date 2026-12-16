// 작은 UI 유틸: 슬라이더 행 생성, 시트 토글, 토스트.
export function sliderRow(def, get, set) {
  const [key, label, min, max, step] = def;
  const row = document.createElement('div');
  row.className = 'row';
  const lab = document.createElement('label');
  lab.textContent = label;
  lab.htmlFor = 'sl-' + key;
  const range = document.createElement('input');
  range.type = 'range';
  range.id = 'sl-' + key;
  Object.assign(range, { min, max, step });
  const num = document.createElement('input');
  num.type = 'number';
  Object.assign(num, { min, max, step });
  num.setAttribute('aria-label', label + ' 값');
  const sync = (v) => { range.value = v; num.value = Math.round(v * 1000) / 1000; };
  sync(get());
  range.addEventListener('input', () => { const v = parseFloat(range.value); num.value = range.value; set(v); });
  num.addEventListener('change', () => {
    let v = parseFloat(num.value);
    if (!Number.isFinite(v)) v = get();
    v = Math.min(max, Math.max(min, v));
    sync(v);
    set(v);
  });
  row.append(lab, range, num);
  row.sync = sync;
  return row;
}

export function buildSliders(container, defs, get, set) {
  const rows = {};
  for (const def of defs) {
    const row = sliderRow(def, () => get(def[0]), (v) => set(def[0], v));
    rows[def[0]] = row;
    container.append(row);
  }
  return rows;
}

export function toast(message, ms = 2200) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), ms);
}

// 시트(하단 패널) 열기/닫기 관리. 한 번에 하나만 연다.
export function makeSheets(toggles) {
  const names = Object.keys(toggles);
  function open(name) {
    for (const n of names) {
      const { panel, button } = toggles[n];
      const on = n === name;
      panel.classList.toggle('open', on);
      if (button) button.setAttribute('aria-pressed', String(on));
    }
  }
  function current() {
    return names.find((n) => toggles[n].panel.classList.contains('open')) || null;
  }
  function toggle(name) {
    open(current() === name ? null : name);
  }
  for (const n of names) {
    const { panel, button } = toggles[n];
    if (button) button.addEventListener('click', () => toggle(n));
    panel.querySelector('.close')?.addEventListener('click', () => open(null));
  }
  return { open, current, toggle };
}
