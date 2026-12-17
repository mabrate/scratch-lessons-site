import { el, icon } from './elements.js';
import { lessonWork } from './challenges.js';
import { demoPanel } from './player.js';
import { neighborLinks, timeLabel } from './navigation.js';
import { connectReference } from './reference.js';
import { projectProgress, watchProgress } from './progress.js';

function intro(lesson, unit, previous, next, step) {
  const number = lesson.number && 'Project ' + String(lesson.number).padStart(2, '0');
  const location = step
    ? el('a', { class: 'branch-link', href: './#' + unit.id }, icon('left'), unit.branch.title)
    : unit.title;
  let label = number;
  if (step) label = step.position === step.total
    ? number + ' · Final project'
    : 'Skill ' + step.position + ' of ' + (step.total - 1);
  const duration = timeLabel(lesson.estimatedMinutes);
  const concepts = lesson.concepts.map(concept => el('li', {}, concept));
  return el('header', { class: 'lesson-intro' },
    el('div', { class: 'lesson-overline' },
      el('p', { class: 'lesson-id' }, location, el('span', { 'aria-hidden': 'true' }, '·'), label),
      neighborLinks(previous, next)),
    el('h1', {}, lesson.title),
    el('p', { class: 'mission' }, lesson.mission),
    el('ul', { class: 'lesson-meta', 'aria-label': 'Time and concepts' },
      el('li', { class: 'lesson-duration' }, icon('clock'), duration), ...concepts),
  );
}

function starterPanel(lesson) {
  const id = lesson.starter.scratchId;
  const button = el('button', { type: 'button', class: id ? 'file-help' : 'button button-primary', 'aria-haspopup': 'dialog' },
    id ? 'Working offline?' : 'Open Starter Project');
  const close = el('button', { class: 'button button-quiet icon-button', type: 'button', 'aria-label': 'Close starter instructions' },
    icon('close'));
  const dialog = el('dialog', { 'aria-labelledby': 'starter-dialog-title', class: 'starter-dialog' },
    el('div', { class: 'panel-heading' }, el('h2', { id: 'starter-dialog-title' }, 'Open Starter Project'), close),
    el('p', {}, 'Starting fresh? Download the starter below. If you already began, use the Scratch file you saved.'),
    el('p', {}, lesson.starter.openInstructions),
    el('p', {}, lesson.starter.saveInstructions),
    el('div', { class: 'starter-actions' },
      el('a', { href: lesson.starter.file, download: true, class: 'button button-primary' }, icon('download'), 'Download starter'),
      el('a', { href: 'https://scratch.mit.edu/projects/editor/', target: '_blank', rel: 'noopener noreferrer', class: 'button button-quiet' },
        'Scratch online', icon('external'))),
    el('p', { class: 'session-note' }, 'For offline editing, open the file in the Scratch app installed on your device.'));
  button.addEventListener('click', () => dialog.showModal());
  close.addEventListener('click', () => dialog.close());

  return el('section', { class: 'panel starter-panel', id: 'start-building', 'aria-labelledby': 'starter-heading' },
    el('div', { class: 'starter-copy' },
      el('h2', { id: 'starter-heading' }, id ? 'Make your own copy' : 'First, open the starter project'),
      id ? el('p', {}, 'Open the starter, sign in to Scratch, and click ', el('strong', {}, 'Remix'),
        '. This makes a copy you own and can edit.') : el('p', {}, 'Download the starter and open it in Scratch.')),
    el('div', { class: 'starter-actions' },
      id ? el('a', { href: `https://scratch.mit.edu/projects/${id}/editor/`, target: '_blank',
        rel: 'noopener noreferrer', class: 'button button-primary' }, 'Open starter project', icon('external')) : '',
      button), dialog);
}

export async function showLesson(root, catalog, project) {
  const response = await fetch('./lessons/' + project.id + '.json');
  if (!response.ok) throw new Error('Lesson unavailable');
  const lesson = await response.json();
  document.title = lesson.title + ' · Scratch Lessons';
  const index = catalog.projects.indexOf(project);
  const previous = catalog.projects[index - 1];
  const next = catalog.projects[index + 1];
  const unit = catalog.units.find(item => item.id === lesson.unit);

  const progress = projectProgress(lesson.id, project.requiredIds, project.testIds);
  progress.visit();
  // Scaffolding cancels keyup on document, blocking native Space activation.
  root.addEventListener('keyup', event => {
    if (event.key === ' ' && event.target.matches('summary, button, input')) event.stopPropagation();
  });
  if (lesson.workshop) {
    const { workshop } = await import('./workshop.js');
    const work = workshop(lesson, progress, next);
    root.replaceChildren(intro(lesson, unit, previous, next, project.branchStep), work.panel);
    watchProgress(work.refresh);
    connectReference(document.querySelector('.reference-link'), work.stop);
    work.start();
    return;
  }
  const demo = demoPanel(lesson);
  const work = lessonWork(lesson, progress, next);
  watchProgress(work.refresh);
  root.replaceChildren(intro(lesson, unit, previous, next, project.branchStep), starterPanel(lesson),
    el('div', { class: 'lesson-layout' }, demo.panel, work.panel));
  for (const link of document.querySelectorAll('.section-link')) link.hidden = false;
  const reference = document.querySelector('.reference-link');
  reference.setAttribute('aria-haspopup', 'dialog');
  connectReference(reference, demo.stop);

  const anchor = document.getElementById(window.location.hash.slice(1));
  anchor?.scrollIntoView();
  demo.load();
}
