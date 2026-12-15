import { el, icon } from './elements.js';

export function lessonLink(id) {
  return './?' + new URLSearchParams({ lesson: id });
}

export function referenceLink(topic = '', search = '') {
  const query = new URLSearchParams({ reference: topic });
  if (search) query.set('q', search);
  return './?' + query;
}

export function timeLabel({ min, max }) {
  return (min === max ? min : min + '–' + max) + ' min';
}

export function neighborLinks(previous, next) {
  if (!previous && !next) return null;
  return el('nav', { class: 'project-neighbors', 'aria-label': 'Previous and next projects' },
    previous && el('a', { class: 'button button-quiet', href: lessonLink(previous.id) },
      icon('left'), 'Previous: ' + previous.title),
    next && el('a', { class: 'button button-quiet', href: lessonLink(next.id) },
      'Next: ' + next.title, icon('right')));
}
