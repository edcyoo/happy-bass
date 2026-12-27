'use strict';

(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // Original silhouettes reflecting each species' body proportions, fins, jaw and tail.
  const FISH_PATHS = Object.freeze({
    bass:
      'M 4 6.2 Q 9.2 13 4 19.8 Q 10.5 18.8 14.5 16.4 L 18.5 21.2 Q 23.2 21.5 26 18.4 ' +
      'Q 31 19.8 34.5 19.8 L 36.5 22.4 L 39.2 19.3 Q 46 18.8 52.8 15.6 L 46.8 14.1 L 52.6 12.1 ' +
      'Q 47 8.4 39.5 6.8 L 36.8 3.2 L 34.6 5.8 L 32.1 2.8 L 30 5.8 L 27.6 3.5 L 25.5 6.3 ' +
      'Q 21.5 3.6 17.5 5.4 Q 15.6 7.4 14.5 9.6 Q 10.5 7.4 4 6.2 Z ' +
      'M 44.95 11.1 a 1.25 1.25 0 1 0 2.5 0 a 1.25 1.25 0 1 0 -2.5 0 Z',
    smallmouth:
      'M 4.5 6.6 Q 8.6 13 4.5 19.4 Q 11.2 18.5 15.2 16.5 L 19.2 20.8 Q 23.8 20.8 26.2 18.4 ' +
      'Q 32 20.4 36.2 20.2 L 38 22.2 L 40 19.4 Q 45.8 18.2 51.2 14.6 L 47.6 13.7 L 51.4 12.4 ' +
      'Q 45.5 7.4 37.5 5.6 L 34.8 3.3 Q 29.8 3.8 26.2 5.4 Q 21.5 3.8 17.5 6.2 Q 16 7.8 15.2 9.5 ' +
      'Q 11.2 7.5 4.5 6.6 Z ' +
      'M 44 11 a 1.2 1.2 0 1 0 2.4 0 a 1.2 1.2 0 1 0 -2.4 0 Z',
    salmon:
      'M 3 5.4 L 9.8 13 L 3 20.6 Q 9.5 18 14.8 15.2 L 18.8 19.2 L 23.8 16.8 ' +
      'Q 31 18.6 35.5 18.2 L 37.2 20.3 L 39 17.8 Q 46 17.4 52.4 14.8 L 48.2 13.7 L 53.4 12.2 ' +
      'Q 47 8.4 37.5 7.2 L 33.2 7.2 L 29.4 3.1 L 25.2 7.6 L 20.2 8.4 Q 18.4 6.6 17.2 8.8 ' +
      'L 14.8 10.6 Q 9.5 8 3 5.4 Z ' +
      'M 46.05 11.3 a 1.15 1.15 0 1 0 2.3 0 a 1.15 1.15 0 1 0 -2.3 0 Z',
    culter:
      'M 2.2 4.6 L 10.8 13 L 2.2 21.4 Q 9 18 14.5 15 L 17 19.4 Q 23.5 19.2 29.5 17.2 ' +
      'Q 38 17.6 45.2 15.6 Q 50.5 13.8 54 9.6 L 49.6 10.7 L 52.2 8.8 Q 45.5 9.6 35.5 9.0 ' +
      'L 31.2 9.0 L 28.4 3.2 L 24.4 9.2 Q 18.5 9.8 14.5 10.8 Q 9 8 2.2 4.6 Z ' +
      'M 45.45 11.2 a 1.15 1.15 0 1 0 2.3 0 a 1.15 1.15 0 1 0 -2.3 0 Z',
    snakehead:
      'M 12.2 9.2 C 5.8 7.2 2.5 9.4 2.5 13 C 2.5 16.6 5.8 18.8 12.2 16.8 ' +
      'L 14.5 19.4 Q 23.5 19.8 32.5 19.2 L 34.8 17.0 Q 41.5 17.2 46.5 16.4 ' +
      'L 53.4 14.7 L 48.2 13.6 L 53.5 12.2 Q 48 9.8 41.5 9.4 L 39.2 6.8 Q 27 6.5 14.8 7.1 Z ' +
      'M 46.7 11.4 a 1.1 1.1 0 1 0 2.2 0 a 1.1 1.1 0 1 0 -2.2 0 Z',
    mandarin: 'M12 11 Q1 2 2 13 Q1 24 12 15 L15 20 Q20 24 23 19 Q30 22 36 21 L39 24 L41 20 Q47 19 54 15 L48 14 L53 12 Q47 10 41 7 L38 3 L37 6 L35 1 L34 5 L31 1 L30 5 L27 2 L26 6 L23 4 L23 7 Q16 2 14 10 Z M44 12 a1.15 1.15 0 1 0 2.3 0 a1.15 1.15 0 1 0 -2.3 0 Z',
    fallback:
      'M 4 6.5 L 11 13 L 4 19.5 Q 11 18 16 16 Q 28 20.5 41 18 Q 48 16.5 52 13 ' +
      'Q 48 9.5 41 8 Q 28 5.5 16 10 Q 11 8 4 6.5 Z ' +
      'M 44.3 11.4 a 1.2 1.2 0 1 0 2.4 0 a 1.2 1.2 0 1 0 -2.4 0 Z',
  });

  const listEl = document.getElementById('fish-list');
  const countEl = document.getElementById('selection-count');
  const feedbackEl = document.getElementById('feedback');
  const selectAllBtn = document.getElementById('select-all-btn');
  const onlyActiveBtn = document.getElementById('only-active-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  const applyBtn = document.getElementById('apply-btn');
  const closeBtn = document.getElementById('close-btn');

  let speciesList = [];
  let activeSpecies = '';
  let selected = new Set();
  let rowsById = new Map();
  let ready = false;
  let submitting = false;
  let errorMessage = '';

  function createSvg(viewBox, pathData, fillRule) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', viewBox);
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathData);
    if (fillRule) path.setAttribute('fill-rule', fillRule);
    svg.append(path);
    return svg;
  }

  function closeWindow() {
    if (window.fishPicker && typeof window.fishPicker.close === 'function') {
      window.fishPicker.close();
    }
  }

  function syncUI() {
    const total = speciesList.length;
    const count = selected.size;

    countEl.textContent = `已选 ${count} / ${total || 6} 条`;
    countEl.classList.toggle('is-empty', ready && count === 0);

    for (const { id } of speciesList) {
      const entry = rowsById.get(id);
      if (!entry) continue;
      const checked = selected.has(id);
      entry.input.checked = checked;
      entry.input.disabled = submitting;
      entry.row.classList.toggle('is-selected', checked);
      entry.row.classList.toggle('is-disabled', submitting);
    }

    selectAllBtn.disabled = !ready || submitting || count === total;
    onlyActiveBtn.disabled = !ready || submitting || !activeSpecies || (count === 1 && selected.has(activeSpecies));
    applyBtn.disabled = !ready || submitting || count === 0;
    applyBtn.textContent = submitting ? '应用中…' : '应用';

    feedbackEl.classList.remove('is-warn', 'is-error');
    if (errorMessage) {
      feedbackEl.textContent = errorMessage;
      feedbackEl.classList.add('is-error');
    } else if (ready && count === 0) {
      feedbackEl.textContent = '请至少选择 1 条鱼。';
      feedbackEl.classList.add('is-warn');
    } else {
      feedbackEl.textContent = '';
    }
  }

  function renderList() {
    rowsById = new Map();
    const fragment = document.createDocumentFragment();

    for (const { id, name } of speciesList) {
      const row = document.createElement('label');
      row.className = 'fish-row';
      row.dataset.species = id;

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.className = 'fish-checkbox';
      input.value = id;
      input.addEventListener('change', () => {
        if (submitting) return;
        if (input.checked) selected.add(id);
        else selected.delete(id);
        errorMessage = '';
        syncUI();
      });

      const checkBox = document.createElement('span');
      checkBox.className = 'check-box';
      checkBox.setAttribute('aria-hidden', 'true');
      checkBox.append(createSvg('0 0 12 12', 'M 2.3 6.2 4.8 8.7 9.7 3.5'));

      const icon = document.createElement('span');
      icon.className = 'fish-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.append(createSvg('0 0 56 26', FISH_PATHS[id] || FISH_PATHS.fallback, 'evenodd'));

      const labelText = document.createElement('span');
      labelText.className = 'fish-name';
      labelText.textContent = name;

      row.append(input, checkBox, icon, labelText);

      if (id === activeSpecies) {
        const badge = document.createElement('span');
        badge.className = 'active-badge';
        badge.textContent = '当前';
        row.append(badge);
      }

      rowsById.set(id, { row, input });
      fragment.append(row);
    }

    listEl.replaceChildren(fragment);
  }

  function selectAll() {
    if (!ready || submitting) return;
    selected = new Set(speciesList.map((item) => item.id));
    errorMessage = '';
    syncUI();
  }

  function keepOnlyActive() {
    if (!ready || submitting || !activeSpecies) return;
    selected = new Set([activeSpecies]);
    errorMessage = '';
    syncUI();
  }

  async function applySelection() {
    if (!ready || submitting || selected.size === 0) return;
    if (!window.fishPicker || typeof window.fishPicker.apply !== 'function') {
      errorMessage = '无法连接主进程，请关闭窗口后重试。';
      syncUI();
      return;
    }

    const orderedIds = speciesList.map((item) => item.id).filter((id) => selected.has(id));
    submitting = true;
    errorMessage = '';
    syncUI();

    try {
      const result = await window.fishPicker.apply(orderedIds);
      if (result === true) return;
      errorMessage =
        result && typeof result === 'object' && typeof result.error === 'string' && result.error.trim()
          ? result.error.trim()
          : '应用失败，请稍后重试。';
    } catch (err) {
      const detail = err && typeof err.message === 'string' ? err.message.trim() : '';
      errorMessage = detail ? `应用失败：${detail}` : '应用失败，请稍后重试。';
    }

    submitting = false;
    syncUI();
  }

  function moveCheckboxFocus(current, delta) {
    const inputs = speciesList
      .map((item) => rowsById.get(item.id)?.input)
      .filter(Boolean);
    const index = inputs.indexOf(current);
    if (index === -1 || inputs.length === 0) return;
    let nextIndex;
    if (delta === 'start') nextIndex = 0;
    else if (delta === 'end') nextIndex = inputs.length - 1;
    else nextIndex = Math.max(0, Math.min(inputs.length - 1, index + delta));
    inputs[nextIndex].focus();
  }

  selectAllBtn.addEventListener('click', selectAll);
  onlyActiveBtn.addEventListener('click', keepOnlyActive);
  cancelBtn.addEventListener('click', closeWindow);
  closeBtn.addEventListener('click', closeWindow);
  applyBtn.addEventListener('click', applySelection);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeWindow();
      return;
    }

    const target = event.target;
    if (target instanceof HTMLInputElement && target.classList.contains('fish-checkbox')) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveCheckboxFocus(target, 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveCheckboxFocus(target, -1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        moveCheckboxFocus(target, 'start');
      } else if (event.key === 'End') {
        event.preventDefault();
        moveCheckboxFocus(target, 'end');
      } else if (event.key === 'Enter') {
        event.preventDefault();
        applySelection();
      }
    }
  });

  async function init() {
    if (!window.fishPicker || typeof window.fishPicker.read !== 'function') {
      errorMessage = '未能加载鱼群配置接口，请关闭窗口后重试。';
      syncUI();
      return;
    }

    try {
      const data = await window.fishPicker.read();
      if (!data || typeof data !== 'object' || !data.species || typeof data.species !== 'object') {
        throw new Error('返回数据无效');
      }

      const entries = Object.entries(data.species).filter(
        ([id, name]) => typeof id === 'string' && id.length > 0 && typeof name === 'string' && name.length > 0
      );
      if (entries.length === 0) {
        throw new Error('鱼种列表为空');
      }

      speciesList = entries.map(([id, name]) => ({ id, name }));
      const validIds = new Set(speciesList.map((item) => item.id));
      activeSpecies =
        typeof data.activeSpecies === 'string' && validIds.has(data.activeSpecies)
          ? data.activeSpecies
          : speciesList[0].id;

      const visible = Array.isArray(data.visibleSpecies)
        ? data.visibleSpecies.filter((id) => typeof id === 'string' && validIds.has(id))
        : [];
      selected = new Set(visible);
      ready = true;
      errorMessage = '';
      renderList();
    } catch (err) {
      const detail = err && typeof err.message === 'string' ? err.message.trim() : '';
      errorMessage = detail ? `读取鱼群配置失败：${detail}` : '读取鱼群配置失败，请关闭窗口后重试。';
    }

    syncUI();
  }

  init();
})();
