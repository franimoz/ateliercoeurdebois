// shared by the reading games: word list, French voice, end-of-game window
const $ = id => document.getElementById(id);
const shuffled = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };
const pick = a => a[Math.random() * a.length | 0];
const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

// e = picture, s = with its article, w = the word alone
const WORDS = `🐱 le chat|🌙 la lune|🚲 le vélo|✋ la main|🐻 l'ours|🐺 le loup|🦁 le lion|🔑 la clé|🚌 le bus|🍞 le pain|👃 le nez|🔥 le feu|👗 la robe|🎿 le ski|🥝 le kiwi|🎒 le sac|🛏️ le lit|🦶 le pied|🦷 la dent|🍯 le miel
🐶 le chien|🐰 le lapin|🍎 la pomme|🌸 la fleur|🌳 l'arbre|🐮 la vache|🐵 le singe|🐯 le tigre|✈️ l'avion|🚂 le train|📖 le livre|🐔 la poule|🐭 la souris|🐷 le cochon|🐴 le cheval|🦊 le renard|🍐 la poire|🍋 le citron|🍓 la fraise|🏠 la maison|⚽ le ballon|⛵ le bateau|☀️ le soleil|⭐ l'étoile|🚀 la fusée|🦆 le canard|🚚 le camion|🎂 le gâteau|🍌 la banane|🍒 la cerise|🐢 la tortue|🦒 la girafe|🍍 l'ananas
🚗 la voiture|🦄 la licorne|🦋 le papillon|🐌 l'escargot|🐘 l'éléphant|🐬 le dauphin|🚜 le tracteur|👑 la couronne|🥕 la carotte|🍄 le champignon|🐊 le crocodile|☂️ le parapluie|🏰 le château|🐸 la grenouille|🐞 la coccinelle|🦕 le dinosaure|👟 la chaussure|🦔 le hérisson|🍉 la pastèque|🎸 la guitare|🐝 l'abeille|🔨 le marteau|🧀 le fromage|🎺 la trompette|🐿️ l'écureuil|🐟 le poisson|🚑 l'ambulance`
  .split(/[|\n]/).map(x => { const i = x.indexOf(' '), s = x.slice(i + 1); return { e: x.slice(0, i), s, w: s.replace(/^(le |la |l')/, '') } });

// reads aloud with a French voice installed on the device (nothing is sent to the internet); without one, .say buttons stay hidden
let voice = null;
const synth = window.speechSynthesis;
function findVoice() { voice = synth.getVoices().find(v => /^fr/i.test(v.lang) && v.localService) || null; document.querySelectorAll('.say').forEach(b => b.hidden = !voice) }
function say(text) { if (!voice) return; synth.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = voice; u.lang = voice.lang; u.rate = .8; synth.speak(u) }
if (synth) { findVoice(); synth.addEventListener?.('voiceschanged', findVoice); addEventListener('pagehide', () => synth.cancel()) }

function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake') }

// end of a game: score = level*10000 - seconds, each mistake counts 10 seconds
function win(game, level, t0, errors, text, again) {
  const score = level * 10000 - Math.min(9999, Math.round((Date.now() - t0) / 1000) + errors * 10);
  const d = document.createElement('div');
  d.id = 'win';
  d.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="winT"><h2 id="winT">🎉 Bravo !</h2><p></p><button type="button">🏆 Enregistrer</button><button type="button">Rejouer</button></div>';
  d.querySelector('p').textContent = text;
  const [rank, replay] = d.querySelectorAll('button');
  rank.onclick = () => Classement.open(game, score);
  replay.onclick = () => { d.remove(); again() };
  document.body.append(d); replay.focus();
}
// level menu, remembered on the device
function levelMenu(key, start) {
  const s = $('level');
  s.value = localStorage.getItem(key) || '1'; if (!s.value) s.value = '1';
  s.onchange = $('new').onclick = () => { localStorage.setItem(key, s.value); start(+s.value) };
  start(+s.value);
}
