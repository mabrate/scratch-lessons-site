import { el, icon, list } from './elements.js';

function control(symbol, label, className = 'button button-quiet') {
  return el('button', { type: 'button', class: className, disabled: true }, icon(symbol), el('span', {}, label));
}

export function demoPanel(lesson) {
  const stage = el('div', { class: 'stage', 'data-playing': 'false', 'aria-label': lesson.title + ' Scratch stage', role: 'group' });
  const loading = el('p', { class: 'stage-message' }, 'Preparing the demo…');
  stage.append(loading);
  const flag = control('flag', 'Start', 'button button-play');
  const stop = control('stop', 'Stop');
  const restart = control('restart', 'Restart');
  const fullscreen = control('fullscreen', 'Fullscreen');
  fullscreen.hidden = !document.fullscreenEnabled || typeof stage.requestFullscreen !== 'function';

  const actions = (lesson.demo.actions ?? []).map(action => ({
    ...action,
    button: el('button', { type: 'button', class: 'button button-quiet', disabled: true }, action.label),
  }));
  const toolbar = el('div', { class: 'player-toolbar', role: 'group', 'aria-label': 'Playback controls' },
    flag, stop, restart, fullscreen);
  const group = el('div', { class: 'player' }, stage, toolbar);
  const status = el('span', { class: 'player-status', role: 'status' }, 'Loading');
  const panel = el('section', { class: 'panel demo-panel', id: 'demo', 'aria-labelledby': 'demo-heading' },
    el('div', { class: 'panel-heading' }, el('h2', { id: 'demo-heading' }, 'Try the demo'), status),
    group,
    actions.length ? el('div', { class: 'stage-actions', role: 'group', 'aria-label': 'Stage actions' },
      ...actions.map(action => action.button)) : '',
    el('div', { class: 'explore' }, icon('prompt'), el('p', {}, lesson.demo.explorationPrompt)),
    el('details', { class: 'simple-details' }, el('summary', {}, 'How to play'), list('ol', lesson.demo.controls)),
  );

  if (lesson.demo.scratchId) {
    const link = el('a', { href: `https://scratch.mit.edu/projects/${lesson.demo.scratchId}/`,
      target: '_blank', rel: 'noopener noreferrer', class: 'button button-quiet' },
      'Play demo on Scratch', icon('external'));
    link.addEventListener('click', stopPlayback);
    panel.append(link);
  }

  let runner;
  function setRunning(running, message) {
    stage.dataset.playing = String(running);
    stop.disabled = !running;
    for (const action of actions) action.button.disabled = !running;
    status.textContent = message;
  }

  function stopPlayback() {
    if (stage.dataset.playing !== 'true') return;
    runner.stopAll();
    setRunning(false, 'Stopped');
  }

  async function load() {
    status.textContent = 'Loading';
    loading.replaceChildren('Preparing the demo…');
    try {
      const [response] = await Promise.all([fetch(lesson.demo.file), import('./vendor/scaffolding.js')]);
      if (!response.ok) throw new Error('Could not fetch the Scratch demo.');

      const bytes = await response.arrayBuffer();
      if (!runner) {
        const engine = new window.Scaffolding.Scaffolding();
        engine.shouldConnectPeripherals = false;
        engine.setup();
        engine.vm.setCompilerOptions?.({ enabled: false });
        runner = engine;
        // Scratch projects can end a round with their own stop-all block.
        engine.vm.runtime.on('PROJECT_STOP_ALL', () => {
          if (stage.dataset.playing === 'true') setRunning(false, 'Stopped');
        });
      }
      await runner.loadProject(bytes);
      runner.appendTo(stage);
      loading.remove();

      // Scaffolding caches viewport coordinates. Scrolling can move the stage
      // without resizing it, so refresh before the canvas handles the press.
      const refreshInputBounds = () => runner.relayout();
      stage.addEventListener('mousedown', refreshInputBounds, { capture: true });
      stage.addEventListener('touchstart', refreshInputBounds, { capture: true, passive: true });

      flag.disabled = false;
      restart.disabled = false;
      fullscreen.disabled = false;
      const spaceAction = actions.find(action => action.key === 'space');
      const actionRow = spaceAction?.button.parentElement;
      function start() {
        runner.greenFlag();
        setRunning(true, 'Playing');
        // Let the next Space press play the game without reactivating Start.
        spaceAction?.button.focus({ preventScroll: true });
      }
      flag.addEventListener('click', start);
      restart.addEventListener('click', start);
      stop.addEventListener('click', stopPlayback);
      for (const action of actions) {
        action.button.addEventListener('click', () => {
          const target = runner.vm.runtime.getSpriteTargetByName(action.sprite);
          if (!target) return;
          if (action.key) {
            runner.vm.runtime.startHats('event_whenkeypressed', { KEY_OPTION: action.key }, target);
          } else {
            runner.vm.runtime.startHats('event_whenthisspriteclicked', null, target);
          }
        });
      }

      // Scaffolding handles keys on the document body, but Start keeps focus.
      panel.addEventListener('keydown', event => {
        if (stage.dataset.playing !== 'true' || event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === ' ' && event.target === spaceAction?.button) {
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) spaceAction.button.click();
          return;
        }
        const key = { ArrowLeft: 'left arrow', ArrowRight: 'right arrow' }[event.key];
        if (!key || !actions.some(action => action.key === key)) return;
        event.preventDefault();
        runner.vm.postIOData('keyboard', { key: event.key, keyCode: event.keyCode, isDown: true });
      });

      fullscreen.addEventListener('click', async () => {
        try {
          if (document.fullscreenElement === group) await document.exitFullscreen();
          else await group.requestFullscreen();
        } catch {
          status.textContent = 'Fullscreen unavailable';
        }
      });
      document.addEventListener('fullscreenchange', () => {
        const expanded = document.fullscreenElement === group;
        fullscreen.lastElementChild.textContent = expanded ? 'Exit fullscreen' : 'Fullscreen';
        // Controls outside the fullscreen element cannot receive focus.
        if (spaceAction) {
          if (expanded) toolbar.insertBefore(spaceAction.button, fullscreen);
          else actionRow.append(spaceAction.button);
          if (stage.dataset.playing === 'true') spaceAction.button.focus({ preventScroll: true });
        }
        runner.relayout();
      });
      const resize = new ResizeObserver(() => runner.relayout());
      resize.observe(stage);
      status.textContent = 'Ready';
    } catch (error) {
      console.error(error);
      status.textContent = 'Unavailable';
      const retry = el('button', { class: 'button button-quiet', type: 'button' }, 'Try again');
      retry.addEventListener('click', load, { once: true });
      loading.replaceChildren('The demo could not load. ', retry);
    }
  }

  return { panel, load, stop: stopPlayback };
}
