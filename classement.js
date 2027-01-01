// Shared leaderboard (Supabase table "scores": game, name, score). The publishable key is meant to be public:
// the table only allows reading and adding rows.
window.Classement = (() => {
  const URL = 'https://ffbydxnilbeapctkweep.supabase.co/rest/v1/scores';
  const KEY = 'sb_publishable_wrSxKTqcEyyQxOiC4fxUzw_bg6rElnB';
  const H = { apikey: KEY, 'Content-Type': 'application/json' };
  const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  // several games pack their level into one number so that a higher level always ranks first:
  // memory = pairs*1000 - moves, mahjong = tiles*10000 - seconds, sudoku and the reading games = level*10000 - seconds
  const levels = names => s => { const n = Math.ceil(s / 10000); return names[n - 1] + ' en ' + mmss(n * 10000 - s) };
  const GAMES = {
    pizzeria: { t: '🍕 Pizzeria tycoon', fmt: s => s.toLocaleString('fr-CH') + ' € gagnés' },
    solitaire: { t: '🃏 Solitaire', asc: true, fmt: s => s + ' coups' },
    liquides: { t: '💧 Trie les Liquides', fmt: s => 'niveau ' + s },
    mahjong: { t: '🀄 Mahjong', fmt: s => { const n = Math.ceil(s / 10000); return n + ' tuiles en ' + mmss(n * 10000 - s) } },
    memoire: { t: '🧠 Memory', fmt: s => { const n = Math.ceil(s / 1000); return n + ' paires en ' + (n * 1000 - s) + ' coups' } },
    sudoku: { t: '🔢 Sudoku', fmt: levels(['4×4', '6×6', '9×9 facile', '9×9 moyen', '9×9 difficile']) },
    calculs: { t: '➗ Calculs croisés', fmt: levels(['+ − jusqu’à 10', '+ − jusqu’à 20', '+ − × jusqu’à 50', '+ − × ÷ jusqu’à 100']) },
    desordre: { t: '🔤 Le mot en désordre', fmt: levels(['mots courts', 'mots moyens', 'mots longs']) },
    lis: { t: '👀 Lis et trouve', fmt: levels(['des mots', 'petites phrases', 'grandes phrases']) },
    motsmeles: { t: '🔎 Mots mêlés', fmt: levels(['petite grille', 'moyenne grille', 'grande grille']) }
  };

  // best score of each name, top 10
  async function top(game) {
    const g = GAMES[game];
    const r = await fetch(URL + '?select=name,score&game=eq.' + game + '&order=score.' + (g.asc ? 'asc' : 'desc') + '&limit=200', { headers: H });
    if (!r.ok) throw new Error(r.status);
    const seen = new Set(), out = [];
    for (const row of await r.json()) { const k = row.name.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(row) } if (out.length == 10) break }
    return out;
  }
  async function render(game, el) {
    el.textContent = 'Chargement…';
    try {
      const rows = await top(game), ol = document.createElement('ol');
      ol.className = 'cl-list';
      rows.forEach(r => { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = r.name; li.append(b, ' ' + GAMES[game].fmt(r.score)); ol.append(li) });
      el.replaceChildren(rows.length ? ol : 'Pas encore de score. Sois le premier !');
    } catch (e) { el.textContent = 'Classement indisponible (pas de connexion ?).' }
  }

  const css = `.cl-ov{position:fixed;inset:0;display:grid;place-items:center;background:rgba(20,10,6,.75);padding:16px;z-index:99999;font:16px/1.4 system-ui,sans-serif}
.cl-box{background:#3a2117;color:#fbecd6;border:3px solid #ffc94a;border-radius:20px;padding:20px 22px;width:min(400px,100%);max-height:90vh;overflow:auto}
.cl-box h2{margin:0 0 4px;font:800 24px/1.2 system-ui,sans-serif;color:#fff}.cl-box p{margin:6px 0}
.cl-list{margin:8px 0;padding-left:28px}.cl-list li{padding:3px 0}.cl-list b{color:#ffc94a}
.cl-form{display:flex;gap:8px;margin:10px 0}.cl-form input{flex:1;min-width:0;font:700 16px system-ui,sans-serif;padding:0 10px;min-height:44px;border-radius:10px;border:2px solid #6a3c28}
.cl-box button{font:800 15px system-ui,sans-serif;min-height:44px;padding:0 14px;border-radius:10px;border:0;background:#ffc94a;color:#3a2117;cursor:pointer}
.cl-box button.cl-close{background:#6a3c28;color:#fbecd6;width:100%;margin-top:8px}
.cl-box button:focus-visible,.cl-form input:focus-visible{outline:3px solid #fff;outline-offset:2px}`;

  // panel for one game; with a score, offers to send it under a name (kept on this device)
  function open(game, score) {
    if (!document.getElementById('cl-css')) { const s = document.createElement('style'); s.id = 'cl-css'; s.textContent = css; document.head.append(s) }
    const g = GAMES[game], ov = document.createElement('div');
    ov.className = 'cl-ov';
    ov.innerHTML = '<div class="cl-box" role="dialog" aria-modal="true" aria-labelledby="cl-t"><h2 id="cl-t">🏆 Classement</h2><p class="cl-game"></p><div class="cl-send"></div><div class="cl-board"></div><button type="button" class="cl-close">Fermer</button></div>';
    ov.querySelector('.cl-game').textContent = g.t;
    const board = ov.querySelector('.cl-board'), send = ov.querySelector('.cl-send'), close = () => ov.remove();
    ov.querySelector('.cl-close').onclick = close;
    ov.onclick = e => { if (e.target === ov) close() };
    ov.onkeydown = e => { if (e.key === 'Escape') close() };
    const sentKey = 'cl-sent-' + game;
    if (score != null && score > 0 && localStorage.getItem(sentKey) !== String(score)) {
      send.innerHTML = '<p>Ton score : <b class="cl-sc"></b></p><form class="cl-form"><input maxlength="16" required aria-label="Ton prénom ou pseudo" placeholder="Ton prénom ou pseudo"><button type="submit">Envoyer</button></form><p class="cl-msg" aria-live="polite"></p>';
      send.querySelector('.cl-sc').textContent = g.fmt(score);
      const inp = send.querySelector('input'), msg = send.querySelector('.cl-msg');
      inp.value = localStorage.getItem('cl-name') || '';
      send.querySelector('form').onsubmit = async e => {
        e.preventDefault();
        const name = inp.value.trim().slice(0, 16);
        if (!name) return;
        msg.textContent = 'Envoi…';
        try {
          const r = await fetch(URL, { method: 'POST', headers: H, body: JSON.stringify({ game, name, score }) });
          if (!r.ok) throw new Error(r.status);
          localStorage.setItem('cl-name', name); localStorage.setItem(sentKey, String(score));
          send.innerHTML = '<p>✅ Score envoyé !</p>'; render(game, board);
        } catch (err) { msg.textContent = 'Envoi impossible, réessaie plus tard.' }
      };
    }
    document.body.append(ov);
    (send.querySelector('input') || ov.querySelector('.cl-close')).focus();
    render(game, board);
  }
  return { open, render, GAMES };
})();
