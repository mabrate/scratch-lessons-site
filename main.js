import { el } from './elements.js';
import { referenceLink } from './navigation.js';

const root = document.querySelector('#main');

async function main() {
  const query = new URLSearchParams(window.location.search);
  if (query.has('reference')) {
    const { loadTopics, referenceLibrary } = await import('./reference.js');
    const library = referenceLibrary(await loadTopics(), {
      topicId: query.get('reference'),
      search: query.get('q') ?? '',
      navigate(topic, search) {
        history.replaceState(null, '', referenceLink(topic, search));
      },
    });
    document.title = 'Scratch reference · Scratch Lessons';
    document.querySelector('.reference-link').setAttribute('aria-current', 'page');
    root.replaceChildren(el('section', { class: 'reference-page', 'aria-labelledby': 'reference-title' },
      el('h1', { id: 'reference-title' }, 'Scratch reference'),
      el('p', { class: 'mission' }, 'Find a Scratch block or see how to do something in your project.'),
      library.node));
    return;
  }

  const response = await fetch('./catalog.json');
  if (!response.ok) throw new Error('Curriculum unavailable');
  const catalog = await response.json();
  const id = query.get('lesson');
  if (id === null) {
    const { curriculum } = await import('./curriculum.js');
    root.replaceChildren(curriculum(catalog));
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    return;
  }

  const project = catalog.projects.find(item => item.id === id);
  if (!project) {
    root.replaceChildren(el('section', { class: 'panel load-failure' }, el('h1', {}, 'Lesson unavailable'),
      el('p', {}, 'Find published projects on the curriculum page.'),
      el('a', { class: 'button button-primary', href: './' }, 'Return to curriculum')));
    return;
  }

  const { showLesson } = await import('./lesson.js');
  await showLesson(root, catalog, project);
}

main().catch(error => {
  console.error(error);
  root.replaceChildren(el('section', { class: 'panel load-failure', role: 'alert' }, el('h1', {}, 'Page unavailable'),
    el('p', {}, 'Reload the page or return to the curriculum.'),
    el('a', { class: 'button button-primary', href: './' }, 'Return to curriculum')));
});
