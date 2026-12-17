import { scratchDiagram } from './blocks.js';
import { lessonLink } from './navigation.js';
import { savesProgress } from './progress.js';
import { el, icon, list } from './elements.js';

const CHANGES = { add: 'Add code', modify: 'Modify code', replace: 'Replace code' };

function diagram(example, finder) {
  const caption = el('figcaption', { class: 'example-heading' },
    el('div', {}, el('strong', {}, example.sprite), el('span', {}, CHANGES[example.change]),
      el('p', {}, example.placement)), finder?.button);
  return el('figure', { class: 'code-example' },
    caption, finder?.panel,
    scratchDiagram(example.scratchblocks, example.sprite));
}

const colors = {
  Motion: '#4c97ff', Looks: '#9966ff', Events: '#ffbf00', Control: '#ffab19',
  Sensing: '#5cb1d6', Operators: '#59c059', Variables: '#ff8c1a', Sound: '#cf63cf',
};

function blockFinder(challenge, id) {
  const rows = challenge.hints.find.map(entry => {
    const [category, blocks] = entry.split(' → ');
    const dot = el('span', { class: 'category-dot' });
    dot.style.backgroundColor = colors[category];
    return el('div', { class: 'category-row' }, el('dt', {}, dot, category), el('dd', {}, blocks));
  });
  const panel = el('div', { class: 'block-guide', id, hidden: true },
    el('strong', {}, 'Where to find the blocks'), el('dl', {}, ...rows));
  const button = el('button', { type: 'button', class: 'find-blocks', 'aria-controls': id,
    'aria-expanded': 'false', 'aria-label': 'Find blocks for ' + challenge.title }, icon('search'), 'Find');
  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });
  return { button, panel };
}

function editorClip(clip) {
  const open = el('button', { class: 'button clip-button', type: 'button', 'aria-haspopup': 'dialog' },
    'Watch: ' + clip.title);
  const close = el('button', { class: 'button button-quiet', type: 'button' }, 'Close');
  const replay = el('button', { class: 'button button-primary', type: 'button' }, icon('restart'), 'Replay');
  const image = el('img', { alt: clip.alt });
  const dialog = el('dialog', { class: 'starter-dialog clip-dialog', 'aria-label': clip.title },
    el('div', { class: 'panel-heading' }, el('h2', {}, clip.title), close), image, replay);
  // Load on request only. Assigning src again restarts the single-play GIF.
  function play() {
    image.src = clip.file;
  }
  open.addEventListener('click', () => {
    dialog.showModal();
    play();
  });
  replay.addEventListener('click', play);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => image.removeAttribute('src'));
  return [open, dialog];
}

function challengeCard(challenge, { bonus = false, bonusTitles, onChange }) {
  const prefix = bonus ? 'bonus' : 'challenge';
  const titleId = prefix + '-title-' + challenge.id;
  const bodyId = prefix + '-body-' + challenge.id;
  const finder = blockFinder(challenge, bodyId + '-find');
  const examples = el('div', { class: 'examples' }, ...challenge.hints.build.map((example, index) =>
    diagram(example, index === 0 ? finder : null)));
  const code = bonus ? el('details', { class: 'bonus-code', open: true },
    el('summary', {}, 'Code blocks', icon('chevron')), examples) : examples;
  const checkbox = el('input', {
    type: 'checkbox', class: 'check-control',
    'aria-label': 'Mark ' + challenge.title.replace(/[.!?]+$/, '') + ' complete',
  });
  const toggle = el('button', {
    type: 'button', id: titleId, class: 'challenge-toggle', 'aria-expanded': 'false', 'aria-controls': bodyId,
  },
  bonus ? '' : el('span', { class: 'step-number', 'aria-hidden': 'true' }, String(challenge.step)),
  el('span', { class: 'challenge-heading-text' }, challenge.title),
  icon('chevron'));

  const shortcut = bonus && el('button', {
    type: 'button', class: 'button show-blocks', 'aria-controls': bodyId,
    'aria-label': 'Show code blocks for ' + challenge.title,
  }, 'Show code blocks', icon('chevron'));

  const dependency = challenge.requires?.length ?
    el('p', { class: 'dependency' }, 'Build first: ', challenge.requires.map(id => bonusTitles.get(id) ?? id).join(', ')) : '';
  const body = el('div', { class: 'challenge-body', id: bodyId, hidden: true },
    el('p', { class: bonus ? 'compatibility' : 'challenge-goal' },
      bonus ? challenge.compatibility : challenge.expectedBehavior),
    el('p', {}, challenge.conceptExplanation), list('ol', challenge.guidedSteps),
    ...(challenge.clip ? editorClip(challenge.clip) : []),
    code,
    challenge.exampleFile && el('a', { href: challenge.exampleFile, download: true, class: 'button button-quiet' },
      icon('download'), 'Download example for Scratch'),
    el('div', { class: 'challenge-note experiment' }, el('strong', {}, 'Make it yours'), el('p', {}, challenge.experiment)),
    el('div', { class: 'challenge-note function-test' }, el('strong', {}, 'Test it'), el('p', {}, challenge.functionalTest)),
  );
  const card = el('article', { class: bonus ? 'challenge bonus-card' : 'challenge required-card', 'aria-labelledby': titleId },
    el('div', { class: 'challenge-header' }, el('h3', {}, toggle),
      el('label', { class: 'challenge-check', title: 'Mark complete' }, checkbox)),
    bonus ? el('div', { class: 'bonus-meta' },
      el('span', {}, challenge.difficulty), el('span', {}, challenge.programmingConcept)) : '',
    bonus ? el('p', { class: 'bonus-description' }, challenge.expectedBehavior) : '',
    dependency, shortcut, body,
  );
  function open(value) {
    toggle.setAttribute('aria-expanded', String(value));
    body.hidden = !value;
    card.classList.toggle('is-open', value);
  }
  if (shortcut) shortcut.addEventListener('click', () => {
    open(true);
    code.open = true;
    code.querySelector('summary').focus({ preventScroll: true });
    code.scrollIntoView({ block: 'start' });
  });
  toggle.addEventListener('click', () => open(body.hidden));
  checkbox.addEventListener('change', () => onChange(challenge.id, checkbox.checked));
  function setChecked(checked) {
    // Collapse only on completion so progress refreshes preserve a reopened step.
    if (checked && !card.classList.contains('is-complete')) open(false);
    checkbox.checked = checked;
    card.classList.toggle('is-complete', checked);
  }
  return { id: challenge.id, node: card, checkbox, open, setChecked };
}

function checklist(lesson, onChange) {
  const entries = lesson.functionalChecklist.map(item => {
    const input = el('input', { type: 'checkbox', class: 'check-control' });
    input.addEventListener('change', () => onChange(item.id, input.checked));
    return { id: item.id, input, row: el('label', { class: 'checklist-row' }, input, el('span', {}, item.label)) };
  });
  return {
    entries,
    node: el('section', { class: 'panel checklist-panel', 'aria-labelledby': 'test-heading', id: 'test-project' },
      el('h2', { id: 'test-heading' }, 'Test your project'),
      el('p', {}, 'Run your own project in Scratch and check each item after you see it work.'),
      el('div', { class: 'checklist' }, ...entries.map(entry => entry.row))),
  };
}

export function lessonWork(lesson, progress, next) {
  const total = lesson.requiredChallenges.length;
  const count = el('p', { class: 'section-count', role: 'status' });
  const bonusTitles = new Map(lesson.bonusChallenges.map(item => [item.id, item.title.replace(/[.!?]+$/, '')]));
  const required = lesson.requiredChallenges.map(item => challengeCard(item, { onChange: mark('required') }));
  const tests = checklist(lesson, mark('test'));
  const bonuses = lesson.bonusChallenges.map(item => challengeCard(item, { bonus: true, bonusTitles, onChange: mark('bonus') }));
  const completeButton = el('button', { type: 'button', class: 'button button-primary' }, icon('check'), lesson.completion.buttonLabel);
  const message = el('p', { class: 'completion-status', role: 'status' });
  const note = el('p', { class: 'session-note' });
  const completionLinks = el('div', { class: 'completion-links', hidden: true },
    next && el('a', { class: 'button button-primary', href: lessonLink(next.id) }, 'Next project', icon('right')),
    el('a', { class: 'button button-quiet', href: './' }, 'Return to curriculum'),
    bonuses.length > 0 && el('a', { class: 'button button-quiet', href: '#bonus-challenges' }, 'Keep experimenting'));
  const requirements = [...required.map(card => card.checkbox), ...tests.entries.map(entry => entry.input)];

  function mark(kind) {
    return (id, checked) => {
      progress.setChecked(kind, id, checked);
      refresh();
    };
  }
  function refresh() {
    for (const card of required) card.setChecked(progress.checked('required', card.id));
    for (const card of bonuses) card.setChecked(progress.checked('bonus', card.id));
    for (const entry of tests.entries) entry.input.checked = progress.checked('test', entry.id);

    const done = required.filter(item => item.checkbox.checked).length;
    count.textContent = done + ' of ' + total + ' complete';
    const firstPending = required.find(item => !item.checkbox.checked);
    for (const card of required) card.node.classList.toggle('is-current', card === firstPending);

    const complete = progress.status() === 'complete';
    message.textContent = complete ? 'Project complete! Save your work in Scratch to keep your own copy.' : '';
    completionLinks.hidden = !complete;
    completeButton.disabled = complete;
    note.textContent = (savesProgress()
      ? 'Lesson checkmarks are saved in this browser.'
      : 'Lesson checkmarks will last for this visit.') + ' Use Scratch to save your project file.';
  }
  completeButton.addEventListener('click', () => {
    const pending = requirements.find(input => !input.checked);
    if (pending) {
      message.textContent = 'Check all required challenges and tests before completing the project.';
      pending.focus();
      return;
    }
    progress.finish();
    refresh();
  });
  refresh();
  required.find(item => !item.checkbox.checked)?.open(true);
  const requiredSection = el('section', { id: 'challenges', 'aria-labelledby': 'required-heading' },
    el('div', { class: 'section-heading' }, el('h2', { id: 'required-heading' }, 'Required challenges'), count),
    el('div', { class: 'challenge-stack' }, ...required.map(item => item.node)));
  const bonusIntro = bonuses.length === 1
    ? 'Try this extra challenge or invent your own twist.'
    : 'Pick any upgrade. Tap its title for instructions or show the code blocks. Check the box after you test it.';
  const bonusSection = el('section', { id: 'bonus-challenges', 'aria-labelledby': 'bonus-heading' },
    el('div', { class: 'section-heading' }, el('h2', { id: 'bonus-heading' }, 'Make It Your Own'),
      el('span', { class: 'optional' }, 'Optional')),
    el('p', { class: 'bonus-intro' }, lesson.bonusIntro ?? bonusIntro),
    el('div', { class: 'bonus-grid' }, ...bonuses.map(item => item.node)));
  const completion = el('section', { class: 'panel completion-panel', 'aria-labelledby': 'finish-heading' },
    el('h2', { id: 'finish-heading' }, 'Finish your project'),
    el('p', {}, lesson.completion.criterion),
    note, el('div', { class: 'completion-actions' }, completeButton), message, completionLinks);
  return {
    panel: el('div', { class: 'lesson-work' }, requiredSection, tests.node, bonuses.length ? bonusSection : '', completion),
    refresh,
  };
}
