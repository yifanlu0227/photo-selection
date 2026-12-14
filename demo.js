(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const zh = document.documentElement.lang.startsWith('zh');
  const demo = $('#demo');
  const groupButtons = all('.group');
  const frames = all('.frame');
  const formats = ['ARW', 'CR3', 'RAF'];
  const selected = new Set([1]);
  const history = [1, 0, 1];
  let group = 0;
  let pinned = null;

  const id = number => group * 3 + number;
  const name = number => 'DSC0' + (125 + id(number));
  const isPicked = number => selected.has(id(number));
  function photo(button, number) {
    const item = button.querySelector('.photo');
    item.className = 'photo row' + group + ' col' + number;
    button.classList.toggle('picked', isPicked(number));
  }

  function present(button, number) {
    photo(button, number);
    button.setAttribute('aria-pressed', isPicked(number));
    button.setAttribute('aria-label', name(number) + (zh ? ' · 勾选或取消' : ' · Pick or unpick'));
  }

  function draw() {
    const current = history[group];
    const compare = pinned !== null;
    const count = selected.size;
    groupButtons.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === group);
      button.classList.toggle('has-picks', [...selected].some(j => Math.floor(j / 3) === i));
    });
    frames.forEach((button, i) => {
      photo(button, i);
      button.setAttribute('aria-current', i === current);
      button.classList.toggle('pinned', i === pinned);
      button.setAttribute('aria-label', name(i) + (isPicked(i) ? (zh ? ' 已选' : ' picked') : ''));
    });
    $('#compare').setAttribute('aria-pressed', compare);
    $('#compare span').textContent = compare ? (zh ? '单张' : 'Single') : (zh ? '对比' : 'Compare');
    $('#pin').hidden = !compare;
    if (compare) present($('#pin'), pinned);
    present($('#active'), current);
    $('#filename').textContent = (compare ? name(pinned) + ' / ' : '') + name(current);
    $('#formats').textContent = 'JPG + ' + formats[group];
    $('#total').textContent = zh ? '已选 ' + count + ' 张' : count + ' picked';
    $('#status').textContent = [groupButtons[group].getAttribute('aria-label'), name(current),
      isPicked(current) ? (zh ? '已勾选' : 'Picked') : (zh ? '未勾选' : 'Not picked'), $('#total').textContent].join(', ');
  }

  function pick(number) {
    const photoID = id(number);
    if (selected.has(photoID)) selected.delete(photoID);
    else selected.add(photoID);
    draw();
  }
  function changeGroup(index) {
    if (index < 0 || index >= groupButtons.length || index === group) return;
    group = index;
    pinned = null;
    draw();
  }
  function nextFrame(delta) {
    do { history[group] = (history[group] + delta + 3) % 3; }
    while (history[group] === pinned);
    draw();
  }
  function compare() {
    if (pinned === null) {
      pinned = history[group];
      nextFrame(1);
    } else {
      pinned = null;
      draw();
    }
  }

  groupButtons.forEach((button, i) => button.onclick = () => changeGroup(i));
  frames.forEach((button, i) => button.onclick = () => {
    if (i === pinned) pinned = history[group];
    history[group] = i;
    draw();
  });
  $('#active').onclick = () => pick(history[group]);
  $('#pin').onclick = () => pick(pinned);
  $('#compare').onclick = compare;
  $('#prev').onclick = () => nextFrame(-1);
  $('#next').onclick = () => nextFrame(1);
  // Use a separate keyboard focus for pointer users so Return always toggles
  // the current photo after a click. Keep the usual Tab and button behavior.
  demo.addEventListener('click', e => {
    if (e.detail > 0) demo.focus({preventScroll:true});
  });
  $('nav a[href="#demo"]').onclick = () => demo.focus({preventScroll:true});
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
    const target = document.activeElement;
    if (!demo.contains(target) && target !== document.body) return;
    if (target === document.body) {
      const box = demo.getBoundingClientRect();
      if (box.top < 0 || box.bottom > window.innerHeight + 30) return;
      // Once we reach the edge of the sample groups, let the page scroll.
      if ((e.key === 'ArrowDown' && group === groupButtons.length - 1) ||
          (e.key === 'ArrowUp' && group === 0)) return;
    }
    if (target.tagName === 'BUTTON' && e.key === 'Enter') return;
    const actions = {
      ArrowRight: () => nextFrame(1), ArrowLeft: () => nextFrame(-1),
      ArrowUp: () => changeGroup(group - 1), ArrowDown: () => changeGroup(group + 1),
      Enter: () => pick(history[group]), c: compare, C: compare,
      Escape: () => { pinned = null; draw(); target.blur(); }
    };
    if (!Object.hasOwn(actions, e.key)) return;
    e.preventDefault();
    if (!e.repeat || e.key.startsWith('Arrow')) actions[e.key]();
  });
  draw();
})();
