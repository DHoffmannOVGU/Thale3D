// The header on phones and tablets: subjects, Sources and language drop down from one button, which shows the open subject.
// On wide screens the button is hidden and the same items stand in the header (menu.css).
const $ = id => document.getElementById(id), T = ['Menu', 'Menü'];
const open = on => { $('menu').classList.toggle('open', on); $('tMenu').setAttribute('aria-expanded', on); };

// name: the open subject, empty on the start page
export function label(name, lang) { $('tMenuT').textContent = name || T[lang]; $('tMenu').setAttribute('aria-label', name ? `${T[lang]}: ${name}` : T[lang]); }

$('tMenu').onclick = () => open(!$('menu').classList.contains('open'));
$('menu').addEventListener('click', e => { if (e.target.closest('button')) { open(false); if ($('tMenu').offsetWidth) $('tMenu').focus({ preventScroll: true }); } });
addEventListener('pointerdown', e => { if (!e.target.closest('header')) open(false); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('menu').classList.contains('open')) { open(false); $('tMenu').focus(); e.stopImmediatePropagation(); } }, true);
$('menu').addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('header')) open(false); });
