import { scratchDiagram } from './blocks.js';
import { el, icon, list } from './elements.js';
import { referenceLink } from './navigation.js';

export async function loadTopics() {
  const response = await fetch('./reference.json');
  if (!response.ok) throw new Error('Reference unavailable');
  return response.json();
}

function words(value) {
  return value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function matchTopic(topic, search) {
  const index = words([topic.title, topic.summary, topic.category, ...topic.terms].join(' '));
  return words(search).every(term => index.some(word => word.startsWith(term)));
}

function regularClick(event) {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

export function referenceLibrary(topics, { topicId = '', search = '', navigate = () => {} } = {}) {
  const body = el('div', { class: 'reference-body' });
  const input = el('input', {
    id: 'reference-search', type: 'search', placeholder: 'Try “costume” or “score”',
    autocomplete: 'off', value: search,
  });
  const clear = el('button', { type: 'button', class: 'button button-quiet' }, 'Clear');
  const count = el('p', { class: 'section-count', role: 'status' });
  const results = el('ul', { class: 'reference-results' });
  const index = el('div', { class: 'reference-index' },
    el('div', { class: 'reference-search' }, el('label', { for: input.id }, 'Find a topic'),
      el('div', { class: 'reference-search-row' }, icon('search'), input, clear)),
    count, results);
  let focusTarget = input;

  function showIndex(focus = false) {
    body.replaceChildren(index);
    renderResults();
    focusTarget = input;
    if (focus) input.focus();
  }

  function renderResults() {
    const matches = topics.filter(topic => matchTopic(topic, input.value));
    count.textContent = matches.length ? matches.length + (matches.length === 1 ? ' topic' : ' topics')
      : 'No topics found. Try a different word.';
    clear.hidden = !input.value;
    results.replaceChildren(...matches.map(topic => {
      const link = el('a', { class: 'reference-result', href: referenceLink(topic.id, input.value) },
        el('div', {}, el('h3', {}, topic.title), el('p', {}, topic.summary)),
        el('span', { class: 'reference-category' }, topic.category), icon('right'));
      link.addEventListener('click', event => {
        if (!regularClick(event)) return;
        event.preventDefault();
        navigate(topic.id, input.value);
        showTopic(topic, true);
      });
      return el('li', {}, link);
    }));
  }

  function showTopic(topic, focus = false) {
    const back = el('a', { class: 'button button-quiet reference-back', href: referenceLink('', input.value) },
      icon('left'), input.value ? 'Back to results' : 'All topics');
    back.addEventListener('click', event => {
      if (!regularClick(event)) return;
      event.preventDefault();
      navigate('', input.value);
      showIndex(true);
    });
    const heading = el('h2', { tabindex: '-1' }, topic.title);
    body.replaceChildren(el('article', { class: 'reference-detail' },
      back,
      el('header', {}, el('p', { class: 'lesson-id' }, topic.category), heading, el('p', {}, topic.summary)),
      el('section', { class: 'panel reference-example' },
        el('div', { class: 'panel-heading' }, el('h3', {}, 'Try the example'),
          el('a', { class: 'button button-primary', href: './examples/reference/' + topic.id + '.sb3', download: true },
            icon('download'), 'Download example')),
        el('p', {}, 'Open the example file in Scratch. ', topic.test),
        el('div', { class: 'reference-scripts' }, ...topic.scripts.map(script => el('figure', { class: 'code-example' },
          el('figcaption', {}, el('strong', {}, script.sprite)), scratchDiagram(script.scratchblocks, script.sprite))))),
      el('section', { class: 'panel reference-mistakes' }, el('h3', {}, 'Common mistakes'), list('ul', topic.mistakes))));
    focusTarget = heading;
    if (focus) heading.focus();
  }

  input.addEventListener('input', () => {
    renderResults();
    navigate('', input.value);
  });
  clear.addEventListener('click', () => {
    input.value = '';
    input.focus();
    renderResults();
    navigate('', '');
  });

  const initial = topics.find(topic => topic.id === topicId);
  if (initial) showTopic(initial);
  else showIndex();
  return { node: body, focus: () => focusTarget.focus() };
}

export function connectReference(link, onOpen) {
  const close = el('button', { type: 'button', class: 'button button-quiet icon-button', 'aria-label': 'Close reference' }, icon('close'));
  const content = el('div');
  const dialog = el('dialog', { class: 'starter-dialog reference-dialog', 'aria-labelledby': 'reference-dialog-title' },
    el('div', { class: 'panel-heading' }, el('h2', { id: 'reference-dialog-title' }, 'Scratch reference'), close),
    content);
  let library;
  let pending;
  let scrollPosition = 0;
  document.body.append(dialog);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.classList.remove('reference-open');
    link.focus({ preventScroll: true });
    window.scrollTo(0, scrollPosition);
  });
  link.addEventListener('click', async event => {
    if (!regularClick(event) || typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    scrollPosition = window.scrollY;
    onOpen();
    dialog.showModal();
    document.body.classList.add('reference-open');
    close.focus();
    if (!library && !pending) {
      content.replaceChildren(el('p', { role: 'status' }, 'Loading reference…'));
      pending = loadTopics().then(topics => {
        library = referenceLibrary(topics);
        content.replaceChildren(library.node);
      }).catch(() => {
        content.replaceChildren(el('p', { role: 'alert' }, 'The reference could not load.'),
          el('a', { class: 'button button-quiet', href: referenceLink() }, 'Open the reference page'));
      }).finally(() => {
        pending = undefined;
      });
    }
    await pending;
    if (dialog.open) library?.focus();
  });
}
