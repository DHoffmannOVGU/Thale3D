// Phones: which layout applies, and panels that fold away. The styles are in phone.css, with the same two conditions.
const flat = matchMedia('(max-height:500px) and (orientation:landscape)'), narrow = matchMedia('(max-width:760px)');
export const small = () => flat.matches || narrow.matches;  // any phone, upright or sideways
export const side = () => flat.matches || !narrow.matches;  // the panel stands beside the model, not below it
export const folded = () => small() && document.documentElement.classList.contains('fold');

const T = [['Show less', 'Show more'], ['Weniger zeigen', 'Mehr zeigen']];
// Puts a fold button into each panel, again whenever the panel gets new content. changed: called after folding.
export function folding(ids, changed) {
  const root = document.documentElement, panels = ids.map(id => document.getElementById(id));
  const label = b => { const f = root.classList.contains('fold'); b.setAttribute('aria-expanded', !f); b.setAttribute('aria-label', T[root.lang === 'de' ? 1 : 0][+f]); };
  const set = f => { root.classList.toggle('fold', f); document.querySelectorAll('.folder').forEach(label); changed(); };
  for (const p of panels) {
    const add = () => { let b = p.querySelector('.folder'); if (!b) { b = document.createElement('button'); b.className = 'folder'; b.innerHTML = '<svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true"><path d="M2 2l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; p.prepend(b); } label(b); };
    new MutationObserver(add).observe(p, { childList: true }); add();
    p.addEventListener('click', e => { if (e.target.closest('.folder')) { set(!root.classList.contains('fold')); p.scrollTop = 0; } });
  }
  for (const id of ['labels', 'pins']) document.getElementById(id).addEventListener('click', () => { if (folded()) set(false); }); // a tapped name wants its text
}
