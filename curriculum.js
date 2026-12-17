import { el, icon } from './elements.js';
import { lessonLink, timeLabel } from './navigation.js';
import { projectProgress, watchProgress } from './progress.js';

const ACTIONS = { start: 'Start', continue: 'Continue', complete: 'Review' };
const STATUSES = { start: 'Ready to start', continue: 'In progress', complete: 'Complete' };

function projectCard(project) {
  const badge = el('p', { class: 'project-status' });
  const label = el('span');
  const action = el('a', { class: 'button button-primary', href: lessonLink(project.id) }, label, icon('right'));
  const reading = projectProgress(project.id, project.requiredIds, project.testIds);
  const card = project.branchStep ? branchCard : standardCard;
  const node = card(project, badge, action);

  return {
    node,
    project,
    refresh() {
      const state = reading.status();
      badge.replaceChildren(state === 'complete' ? icon('check') : '', STATUSES[state]);
      badge.dataset.state = state;
      label.textContent = ACTIONS[state];
      action.setAttribute('aria-label', ACTIONS[state] + ' ' + project.title);
      return state === 'complete';
    },
  };
}

function standardCard(project, badge, action) {
  return el('article', { class: 'project-card panel', 'aria-labelledby': 'project-title-' + project.id },
    el('div', { class: 'project-thumbnail' }, el('img', { src: project.thumbnail.path, alt: project.thumbnail.alt })),
    el('div', { class: 'project-details' },
      el('div', { class: 'project-eyebrow' },
        el('span', {}, 'Project ' + String(project.number).padStart(2, '0')),
        el('span', { class: project.required ? 'required-label' : 'optional-label' }, project.required ? 'Required' : 'Optional')),
      el('h3', { id: 'project-title-' + project.id }, project.title),
      el('p', {}, project.mission),
      el('ul', { class: 'lesson-meta', 'aria-label': 'Time and concepts' },
        el('li', { class: 'lesson-duration' }, icon('clock'), timeLabel(project.estimatedMinutes)),
        ...project.concepts.map(concept => el('li', {}, concept)))),
    el('div', { class: 'project-card-actions' }, badge, action));
}

function branchCard(project, badge, action) {
  const step = project.branchStep;
  const final = step.position === step.total;
  const titleId = 'project-title-' + project.id;
  const label = final ? 'Final project' : 'Skill ' + step.position;
  return el('article', { class: 'skill-node', 'aria-labelledby': titleId },
    el('div', { class: 'skill-art' },
      el('img', { src: project.thumbnail.path, alt: project.thumbnail.alt }),
      el('span', { class: 'skill-label' }, label)),
    el('div', { class: 'skill-copy' },
      el('h3', { id: titleId }, project.title),
      el('p', { class: 'skill-goal' }, project.mission),
      el('p', { class: 'skill-time' }, timeLabel(project.estimatedMinutes),
        ' · ', project.required ? 'Required' : 'Optional')),
    el('div', { class: 'skill-actions' }, badge, action));
}

function branchMap(unit, cards) {
  return el('section', { class: 'skill-map', 'aria-labelledby': 'branch-' + unit.id },
    el('div', { class: 'skill-heading' },
      el('h3', { id: 'branch-' + unit.id }, unit.branch.title),
      el('p', {}, unit.branch.description)),
    el('div', { class: 'skill-path' }, ...cards.map(card => card.node)));
}

export function curriculum({ units, projects }) {
  const meter = el('progress', { 'aria-labelledby': 'progress-heading', 'aria-describedby': 'progress-count' });
  const count = el('p', { id: 'progress-count' });
  const optionalCount = el('p', { class: 'session-note' });
  const cards = projects.map(projectCard);
  const unitsList = units.map((unit, index) => {
    const matching = cards.filter(card => card.project.unit === unit.id);
    const heading = 'unit-' + unit.id;
    return el('section', { class: 'curriculum-unit', id: unit.id, 'aria-labelledby': heading },
      el('div', { class: 'unit-heading' },
        el('span', { class: 'unit-number', 'aria-label': 'Unit ' + (index + 1) }, String(index + 1).padStart(2, '0')),
        el('div', {},
          el('h2', { id: heading }, unit.title),
          unit.description && el('p', {}, unit.description))),
      unit.branch && matching.length ? branchMap(unit, matching) : matching.length
        ? el('div', { class: 'unit-projects' }, ...matching.map(card => card.node))
        : el('p', { class: 'unit-empty' }, 'No published projects yet.'));
  });

  function refresh() {
    let required = 0;
    let requiredDone = 0;
    let optional = 0;
    let optionalDone = 0;
    for (const card of cards) {
      const done = card.refresh();
      if (card.project.required) {
        required++;
        if (done) requiredDone++;
      } else {
        optional++;
        if (done) optionalDone++;
      }
    }
    meter.hidden = required === 0;
    meter.max = required || 1;
    meter.value = requiredDone;
    count.textContent = required
      ? requiredDone + ' of ' + required + ' required projects complete'
      : 'No required projects published yet.';
    optionalCount.hidden = optional === 0;
    optionalCount.textContent = optionalDone + ' of ' + optional + ' optional projects complete';
  }
  refresh();
  watchProgress(refresh);

  return el('div', { class: 'curriculum-page' },
    el('header', { class: 'curriculum-intro' },
      el('div', { class: 'curriculum-title' },
        el('p', { class: 'lesson-id' }, 'Grade 5'),
        el('h1', {}, 'Technology curriculum'),
        el('p', { class: 'mission' }, 'Make projects with Scratch and explore how code, circuits, and engineering work together.')),
      el('section', { class: 'panel curriculum-progress', 'aria-labelledby': 'progress-heading' },
        el('h2', { id: 'progress-heading' }, 'Your progress'),
        count, meter, optionalCount)),
    el('div', { class: 'curriculum-units' }, ...unitsList));
}
