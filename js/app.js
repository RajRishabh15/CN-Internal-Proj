// Views, forms and a tiny hash router.
const app = document.getElementById('app');
const MAX_FILE = 1024 * 1024; // 1 MB: browser storage is small
const FILE_TYPES = /\.(pdf|pptx?|docx?)$/i;

// Always escape user text before putting it into HTML.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isWebUrl = v => /^https?:\/\/\S+$/i.test(v);
const me = () => Store.data.users.find(u => u.id === Store.data.session);
const userName = id => Store.data.users.find(u => u.id === id)?.name || id;
const submitted = () => Object.entries(Store.data.teams).filter(([, t]) => t.title);

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3000);
}
function save(change, message) {
  const ok = Store.update(change);
  toast(ok ? message : 'Could not save. Browser storage is full or blocked.');
  return ok;
}
const field = (label, name, value = '', attrs = '') =>
  `<label for="${name}">${label}</label><input id="${name}" name="${name}" value="${esc(value)}" ${attrs}>`;
const area = (label, name, value = '', attrs = '') =>
  `<label for="${name}">${label}</label><textarea id="${name}" name="${name}" ${attrs}>${esc(value)}</textarea>`;

function scrollCard(id, t, extra = '') {
  return `<article class="scroll">
    <h3>${esc(t.title)}</h3>
    <p class="hint">${esc(userName(id))}${t.clan ? ' · ' + esc(t.clan) : ''} · ${esc(t.members)}</p>
    <p><strong>${esc(t.summary)}</strong></p>
    <p>${esc(t.description)}</p>
    <p class="hint">Built with: ${esc(t.stack)}</p>
    <p>${isWebUrl(t.repo) ? `<a href="${esc(t.repo)}" target="_blank" rel="noopener">GitHub repository</a>` : ''}
       ${isWebUrl(t.demoUrl) ? ` · <a href="${esc(t.demoUrl)}" target="_blank" rel="noopener">Live demo</a>` : ''}
       ${t.file ? ` · <a href="${esc(t.file.url)}" download="${esc(t.file.name)}">Download ${esc(t.file.name)}</a>` : ''}</p>
    ${extra}</article>`;
}

const views = {
  home() {
    return `<section><span class="stamp">Mission 02</span>
      <h1>Seal your work.<br>Face the review chamber.</h1>
      <p>Teams submit projects as mission scrolls. Judges score them. The leaderboard reveals the results.</p>
      <a class="btn" href="#/login">Enter the village</a> <a class="btn ghost" href="#/results">View results</a></section>
      <h2 style="margin-top:2.5rem">The path</h2>
      <div class="grid">
        <div class="panel"><h3>一 · Form a team</h3><p>Register two members and a clan name.</p></div>
        <div class="panel"><h3>二 · Seal the scroll</h3><p>Add your description, links and presentation.</p></div>
        <div class="panel"><h3>三 · Be judged</h3><p>Assigned judges score each criterion and leave feedback.</p></div>
      </div>`;
  },

  login() {
    return `<div class="grid">
      <form class="panel" data-form="login"><h2>Sign in</h2>
        ${field('Team or account name', 'name', '', 'required autocomplete="username"')}
        ${field('Passcode', 'pass', '', 'type="password" required autocomplete="current-password"')}
        <button>Sign in</button>
        <p class="hint">Demo logins: Organizer / organizer123 · Judge Hana / judge123 · Crimson Foxes / team123</p></form>
      <form class="panel" data-form="register"><h2>Register a team</h2>
        ${field('Team name', 'name', '', 'required maxlength="40"')}
        ${field('Member 1', 'm1', '', 'required maxlength="40"')}
        ${field('Member 2', 'm2', '', 'required maxlength="40"')}
        ${field('Clan or symbol (optional)', 'clan', '', 'maxlength="30"')}
        ${field('Choose a passcode (demo only, do not reuse a real password)', 'pass', '', 'type="password" required minlength="6" autocomplete="new-password"')}
        <button>Create team</button></form></div>`;
  },

  team(user) {
    const t = Store.data.teams[user.id];
    const feedback = Store.data.published
      ? Object.values(Store.data.reviews[user.id] || {}).filter(r => r.feedback).map(r => `<li>${esc(r.feedback)}</li>`).join('')
      : '';
    return `<h1>${esc(user.name)}</h1>
      <p>${t.title ? '<span class="stamp">Scroll sealed</span>' : '<span class="stamp">Not yet submitted</span>'}</p>
      <div class="grid">
      <form class="panel" data-form="submission">
        <h2>Your mission scroll</h2>
        ${field('Team members', 'members', t.members, 'required')}
        ${field('Clan or symbol', 'clan', t.clan)}
        ${field('Project title', 'title', t.title, 'required maxlength="60"')}
        ${field('One-line summary', 'summary', t.summary, 'required maxlength="140"')}
        ${area('Description', 'description', t.description, 'required maxlength="2000"')}
        ${field('Technologies used', 'stack', t.stack, 'required')}
        ${field('GitHub repository link', 'repo', t.repo, 'type="url" required placeholder="https://github.com/you/project"')}
        ${field('Live demo link (optional)', 'demoUrl', t.demoUrl, 'type="url"')}
        <label for="file">Presentation or document (PDF, PPT, DOC, max 1 MB)</label>
        <input id="file" name="file" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx">
        ${t.file ? `<p class="hint">Current file: ${esc(t.file.name)}. Choosing a new one replaces it.</p>` : ''}
        <button ${Store.data.published ? 'disabled' : ''}>Seal and submit</button>
        ${Store.data.published ? '<p class="hint">Results are published, so submissions are locked.</p>' : ''}
      </form>
      <div>${t.title ? scrollCard(user.id, t) : '<div class="panel">Your scroll preview appears here after you submit.</div>'}
        ${feedback ? `<div class="panel"><h3>Judges' feedback</h3><ul>${feedback}</ul></div>` : ''}</div></div>`;
  },

  judge(user) {
    const mine = submitted().filter(([id]) => Store.data.assignments[id]?.includes(user.id));
    const done = id => { const r = Store.data.reviews[id]?.[user.id]; return r && Store.reviewTotal(r) !== null; };
    return `<h1>Review chamber</h1>
      <p>${mine.filter(([id]) => done(id)).length} of ${mine.length} assigned scrolls reviewed.</p>
      <div class="grid">${mine.map(([id, t]) => scrollCard(id, t,
        `<span class="stamp">${done(id) ? 'Reviewed' : 'Awaiting review'}</span><br>
         <a class="btn" href="#/review/${encodeURIComponent(id)}">${done(id) ? 'Edit review' : 'Review'}</a>`)).join('')
        || '<div class="panel">No scrolls assigned yet. The organizer assigns them.</div>'}</div>`;
  },

  review(user, id) {
    const t = Store.data.teams[id];
    if (!t?.title || !Store.data.assignments[id]?.includes(user.id)) return '<div class="panel">That scroll is not assigned to you.</div>';
    const r = Store.data.reviews[id]?.[user.id] || { scores: {}, feedback: '' };
    return `<p><a href="#/judge">← Back to the chamber</a></p>
      <div class="grid">${scrollCard(id, t)}
      <form class="panel" data-form="review" data-team="${esc(id)}"><h2>Your verdict</h2>
        ${Store.data.criteria.map(c => field(`${esc(c.name)} (0–10, weight ${c.weight})`, c.id, r.scores[c.id], 'type="number" min="0" max="10" step="0.5" required')).join('')}
        ${area('Feedback for the team', 'feedback', r.feedback, 'required maxlength="1000"')}
        <button ${Store.data.published ? 'disabled' : ''}>Save review</button>
        ${Store.data.published ? '<p class="hint">Results are published, so reviews are locked.</p>' : ''}
      </form></div>`;
  },

  organizer() {
    const judges = Store.data.users.filter(u => u.role === 'judge');
    return `<h1>Organizer's hall</h1>
      <div class="panel"><h2>Results</h2>
        <p>${Store.data.published ? 'Published. Everyone can see the leaderboard.' : 'Hidden from teams and visitors.'}</p>
        <button data-action="publish">${Store.data.published ? 'Hide results' : 'Publish results'}</button>
        <button class="ghost" data-action="reset">Reset demo data</button></div>
      <div class="grid">
      <form class="panel" data-form="assign"><h2>Assign judges</h2>
        ${submitted().map(([id, t]) => `<fieldset><legend>${esc(t.title)} (${Store.teamScore(id).count} reviewed)</legend>
          ${judges.map(j => `<label class="check"><input type="checkbox" name="${esc(id)}" value="${j.id}" ${Store.data.assignments[id]?.includes(j.id) ? 'checked' : ''}>${esc(j.name)}</label>`).join('')}</fieldset>`).join('') || '<p>No submissions yet.</p>'}
        <button>Save assignments</button></form>
      <form class="panel" data-form="criteria"><h2>Scoring criteria</h2>
        ${area('One per line: name | weight', 'criteria', Store.data.criteria.map(c => `${c.name} | ${c.weight}`).join('\n'), 'required rows="7"')}
        <p class="hint">Renaming or adding a criterion means judges must score it again.</p>
        <button>Save criteria</button></form></div>`;
  },

  results(user) {
    if (!Store.data.published && user?.role !== 'organizer')
      return '<h1>Leaderboard</h1><div class="panel">The results scroll is still sealed. Check back after judging.</div>';
    const rows = submitted().map(([id, t]) => ({ id, t, ...Store.teamScore(id) }))
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    // Equal scores share a rank.
    const rank = r => r.score === null ? '–' : 1 + rows.filter(o => o.score !== null && Number(o.score.toFixed(1)) > Number(r.score.toFixed(1))).length;
    return `<h1>Leaderboard</h1>${Store.data.published ? '' : '<p class="stamp">Preview: not published</p>'}
      <div class="panel table"><table><thead><tr><th>Rank</th><th>Team</th><th>Project</th><th>Reviews</th><th>Score / 100</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="${rank(r) === 1 ? 'first' : ''}"><td>${rank(r)}</td><td>${esc(userName(r.id))}</td><td>${esc(r.t.title)}</td><td>${r.count}</td><td>${r.score === null ? 'Pending' : r.score.toFixed(1)}</td></tr>`).join('')}
      </tbody></table></div>`;
  }
};

const homeFor = { team: 'team', judge: 'judge', organizer: 'organizer' };
const guarded = { team: 'team', judge: 'judge', review: 'judge', organizer: 'organizer' };

function render() {
  const [page = '', param] = location.hash.replace(/^#\/?/, '').split('/');
  const user = me();
  let name = Object.hasOwn(views, page) ? page : 'home';
  if (guarded[name] && user?.role !== guarded[name]) name = 'login';
  app.innerHTML = views[name](user, param && decodeURIComponent(param));
  const link = (href, text) => `<a href="#/${href}" ${name === href ? 'aria-current="page"' : ''}>${text}</a>`;
  document.getElementById('nav').innerHTML = link('home', 'Home') + link('results', 'Leaderboard') +
    (user ? link(homeFor[user.role], { team: 'My scroll', judge: 'Review chamber', organizer: "Organizer's hall" }[user.role]) +
      '<button class="ghost" data-action="logout">Sign out</button>' : link('login', 'Sign in'));
  // restart the page transition
  app.style.animation = 'none'; app.offsetHeight; app.style.animation = '';
}
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };

const readFile = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve({ name: file.name, url: reader.result });
  reader.onerror = reject;
  reader.readAsDataURL(file);
});

const forms = {
  login(f) {
    const user = Store.data.users.find(u => u.name.toLowerCase() === f.get('name').trim().toLowerCase() && u.pass === f.get('pass'));
    if (!user) return toast('Wrong name or passcode.');
    if (save(d => { d.session = user.id; }, `Welcome, ${user.name}`)) go('#/' + homeFor[user.role]);
  },
  register(f) {
    const name = f.get('name').trim(), m1 = f.get('m1').trim(), m2 = f.get('m2').trim();
    if (!name || !m1 || !m2) return toast('Fill in the team name and both members.');
    if (Store.data.users.some(u => u.name.toLowerCase() === name.toLowerCase())) return toast('That name is taken.');
    const id = 't' + Date.now();
    const ok = save(d => {
      d.users.push({ id, role: 'team', name, pass: f.get('pass') });
      d.teams[id] = { members: `${m1}, ${m2}`, clan: f.get('clan').trim(), title: '', summary: '', description: '', stack: '', repo: '', demoUrl: '', file: null };
      d.session = id;
    }, 'Team created');
    if (ok) go('#/team');
  },
  async submission(f) {
    const id = me().id;
    if (Store.data.published) return toast('Submissions are locked.');
    const entry = {};
    for (const key of ['members', 'clan', 'title', 'summary', 'description', 'stack', 'repo', 'demoUrl']) entry[key] = f.get(key).trim();
    if (['members', 'title', 'summary', 'description', 'stack'].some(k => !entry[k])) return toast('Please fill in every required field.');
    if (!/^https:\/\/github\.com\/[^/\s]+\/[^/\s]+/i.test(entry.repo)) return toast('Enter a link like https://github.com/you/project');
    if (entry.demoUrl && !isWebUrl(entry.demoUrl)) return toast('The demo link must start with http:// or https://');
    const file = f.get('file');
    if (file && file.size) {
      if (!FILE_TYPES.test(file.name)) return toast('Only PDF, PPT or DOC files.');
      if (file.size > MAX_FILE) return toast('File is larger than 1 MB.');
      entry.file = await readFile(file);
    }
    if (save(d => Object.assign(d.teams[id], entry), 'Scroll sealed and submitted')) {
      assignToJudges(id);
      render();
    }
  },
  review(f, form) {
    const teamId = form.dataset.team, judge = me().id;
    if (Store.data.published) return toast('Reviews are locked.');
    const scores = {};
    for (const c of Store.data.criteria) {
      const raw = f.get(c.id), n = Number(raw);
      if (raw === '' || !(n >= 0 && n <= 10)) return toast('Each score must be from 0 to 10.');
      scores[c.id] = n;
    }
    const ok = save(d => { (d.reviews[teamId] ||= {})[judge] = { scores, feedback: f.get('feedback').trim() }; }, 'Review saved');
    if (ok) go('#/judge');
  },
  assign(f) {
    save(d => submitted().forEach(([id]) => { d.assignments[id] = f.getAll(id); }), 'Assignments saved');
    render();
  },
  criteria(f) {
    const lines = f.get('criteria').split('\n').map(l => l.trim()).filter(Boolean);
    const list = [];
    for (const line of lines) {
      const [name, weight] = line.split('|').map(s => s.trim());
      if (!name || !(Number(weight) > 0)) return toast(`Check this line: ${line}`);
      // keep the id when the name is unchanged, so existing scores still count
      const old = Store.data.criteria.find(c => c.name === name);
      list.push({ id: old?.id || `c${Date.now()}${list.length}`, name, weight: Number(weight) });
    }
    if (!list.length) return toast('Add at least one criterion.');
    save(d => { d.criteria = list; }, 'Criteria saved');
    render();
  }
};

// A first-time submission is assigned to every judge; the organizer can change this.
function assignToJudges(id) {
  if (Store.data.assignments[id]) return;
  Store.update(d => { d.assignments[id] = d.users.filter(u => u.role === 'judge').map(u => u.id); });
}

app.addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target;
  forms[form.dataset.form](new FormData(form), form);
});

document.addEventListener('click', e => {
  const action = e.target.dataset?.action;
  if (action === 'logout') { Store.update(d => { d.session = null; }); go('#/home'); }
  if (action === 'publish') { save(d => { d.published = !d.published; }, 'Updated'); render(); }
  if (action === 'reset' && confirm('Erase all data in this browser?')) { Store.reset(); go('#/home'); }
});

window.addEventListener('hashchange', () => { render(); app.focus(); window.scrollTo(0, 0); });
render();
