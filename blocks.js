import scratchblocks from './vendor/scratchblocks.js';
import { el } from './elements.js';

export function scratchDiagram(source, sprite) {
  const drawing = scratchblocks.render(scratchblocks.parse(source), { style: 'scratch3', scale: 0.9 });
  const readable = [...drawing.querySelectorAll('text')]
    .map(text => text.textContent.trim())
    .filter(Boolean)
    .join(' ');
  drawing.setAttribute('role', 'img');
  drawing.setAttribute('aria-label', readable);
  return el('div', { class: 'blocks', tabindex: '0', role: 'region', 'aria-label': 'Scratch blocks for ' + sprite }, drawing);
}
