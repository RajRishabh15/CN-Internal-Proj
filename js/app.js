// Views, 3D shrine diorama, interactive controls, and hash router.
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
    <div class="scroll-header">
      <div>
        <h3>${esc(t.title)}</h3>
        <p class="hint">${esc(userName(id))}${t.clan ? ' · ' + esc(t.clan) : ''} · ${esc(t.members)}</p>
      </div>
      <span class="scroll-hanko" aria-hidden="true">封</span>
    </div>
    <p><strong>${esc(t.summary)}</strong></p>
    <p>${esc(t.description)}</p>
    <p class="hint">Built with: ${esc(t.stack)}</p>
    <div class="scroll-links">
      ${isWebUrl(t.repo) ? `<a href="${esc(t.repo)}" target="_blank" rel="noopener">GitHub repository</a>` : ''}
      ${isWebUrl(t.demoUrl) ? `<a href="${esc(t.demoUrl)}" target="_blank" rel="noopener">Live demo</a>` : ''}
      ${t.file ? `<a href="${esc(t.file.url)}" download="${esc(t.file.name)}">Download ${esc(t.file.name)}</a>` : ''}
    </div>
    ${extra}
  </article>`;
}

function shrineDiorama() {
  return `<section class="hero-stage" aria-label="Shinobi Shrine 3D Scene">
    <div class="scene-3d" aria-hidden="true">
      <!-- Layer 0: Twilight sky, rising moon/sun glow & clouds -->
      <div class="scene-layer layer-sky">
        <svg class="scene-svg" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="duskSun" cx="62%" cy="32%" r="36%">
              <stop offset="0%" stop-color="#ffdcb8" stop-opacity=".7"/>
              <stop offset="38%" stop-color="#e28e88" stop-opacity=".28"/>
              <stop offset="100%" stop-color="#3a2335" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="cloudGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#f2b8b5" stop-opacity="0"/>
              <stop offset="50%" stop-color="#f5c6bc" stop-opacity=".24"/>
              <stop offset="100%" stop-color="#f2b8b5" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <rect width="1440" height="800" fill="url(#duskSun)"/>
          <circle cx="910" cy="240" r="105" fill="#ffe7cc" opacity=".18"/>
          <path d="M80 190 Q240 145 430 180 T780 165 T1160 190 L1160 220 L80 220 Z" fill="url(#cloudGrad)"/>
          <path d="M420 110 Q640 72 860 112 T1320 98 L1320 132 L420 132 Z" fill="url(#cloudGrad)"/>
        </svg>
      </div>

      <!-- Layer 1: Far Misty Mountain Peaks -->
      <div class="scene-layer layer-peaks">
        <svg class="scene-svg" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="peakLeft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#8b556b"/>
              <stop offset="55%" stop-color="#4e3045"/>
              <stop offset="100%" stop-color="#221928"/>
            </linearGradient>
            <linearGradient id="peakMain" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f1bea8" stop-opacity=".85"/>
              <stop offset="35%" stop-color="#885068"/>
              <stop offset="100%" stop-color="#261b2c"/>
            </linearGradient>
          </defs>
          <path d="M-60 640 L180 280 L360 330 L560 540 L-60 660 Z" fill="url(#peakLeft)" opacity=".8"/>
          <path d="M410 660 L820 155 L970 110 L1490 480 L1490 740 L410 740 Z" fill="url(#peakMain)" opacity=".92"/>
          <path d="M820 155 L970 110 L1080 295 L930 270 L890 410 L760 350 Z" fill="#f7cfb6" opacity=".32"/>
          <path d="M-40 620 Q360 440 720 560 T1480 510 L1480 800 L-40 800 Z" fill="#2a1f31" opacity=".88"/>
        </svg>
        <div class="mist-band"></div>
      </div>

      <!-- Layer 2: Stylized Japanese Kanji Backdrop -->
      <div class="scene-layer layer-kanji">
        <div class="kanji-bg">秘伝</div>
      </div>

      <!-- Layer 3: Elevated Shinobi Shrine Pavilion & Stone Stairs -->
      <div class="scene-layer layer-shrine">
        <svg class="scene-svg" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="hillGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#223542"/>
              <stop offset="50%" stop-color="#17202b"/>
              <stop offset="100%" stop-color="#0f0e13"/>
            </linearGradient>
            <radialGradient id="hearthLight" cx="50%" cy="60%" r="55%">
              <stop offset="0%" stop-color="#fff0a8"/>
              <stop offset="45%" stop-color="#e6943a" stop-opacity=".85"/>
              <stop offset="100%" stop-color="#8a2820" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="roofGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#162936"/>
              <stop offset="100%" stop-color="#0c151d"/>
            </linearGradient>
          </defs>

          <!-- Shrine Cliff Hill -->
          <path d="M70 790 C90 540 160 460 330 455 C490 450 570 500 675 615 L770 790 Z" fill="url(#hillGrad)"/>
          <!-- Stone Stairs descending -->
          <g fill="#bca792" opacity=".86">
            <polygon points="415,465 505,465 525,484 425,484"/>
            <polygon points="426,488 527,488 548,509 438,509"/>
            <polygon points="440,514 551,514 574,537 454,537"/>
            <polygon points="456,543 577,543 602,569 472,569"/>
            <polygon points="475,575 606,575 634,604 494,604"/>
            <polygon points="498,610 638,610 668,642 518,642"/>
          </g>

          <!-- Shrine Pavilion Structure -->
          <g transform="translate(155, 160)">
            <!-- Hearth Glow -->
            <ellipse class="hearth-glow" cx="195" cy="225" rx="85" ry="62" fill="url(#hearthLight)"/>
            <!-- Columns & Inner Chamber -->
            <rect x="105" y="160" width="180" height="105" fill="#2d1a19"/>
            <rect x="155" y="182" width="80" height="75" fill="#4f2318"/>
            <polygon class="hearth-glow" points="195,195 178,242 212,242" fill="#ffd97d"/>
            <!-- Wooden Pillars -->
            <rect x="115" y="160" width="12" height="105" fill="#45281c"/>
            <rect x="263" y="160" width="12" height="105" fill="#45281c"/>
            <!-- Deck & Railing -->
            <rect x="65" y="262" width="260" height="14" fill="#3a2319"/>
            <rect x="65" y="236" width="260" height="6" fill="#523223"/>
            <g fill="#42261a">
              <rect x="75" y="236" width="6" height="28"/>
              <rect x="105" y="236" width="6" height="28"/>
              <rect x="135" y="236" width="6" height="28"/>
              <rect x="249" y="236" width="6" height="28"/>
              <rect x="279" y="236" width="6" height="28"/>
              <rect x="309" y="236" width="6" height="28"/>
            </g>
            <!-- Curved Pagoda Roof & Spire -->
            <path d="M195 0 L212 95 C255 135 330 156 382 146 C340 175 268 182 195 180 C122 182 50 175 8 146 C60 156 135 135 178 95 Z" fill="url(#roofGrad)"/>
            <path d="M8 146 C50 172 122 178 195 176 C268 178 340 172 382 146" fill="none" stroke="#cfa85c" stroke-width="2" opacity=".55"/>

            <!-- Swinging Hanging Lanterns -->
            <g class="lantern-swing" transform="translate(26, 152)">
              <line x1="0" y1="0" x2="0" y2="14" stroke="#cfa85c" stroke-width="2"/>
              <rect x="-8" y="14" width="16" height="22" rx="6" fill="#ffcf70" stroke="#75251a" stroke-width="2"/>
              <circle cx="0" cy="25" r="18" fill="#ffbe55" opacity=".24"/>
            </g>
            <g class="lantern-swing alt" transform="translate(364, 152)">
              <line x1="0" y1="0" x2="0" y2="14" stroke="#cfa85c" stroke-width="2"/>
              <rect x="-8" y="14" width="16" height="22" rx="6" fill="#ffcf70" stroke="#75251a" stroke-width="2"/>
              <circle cx="0" cy="25" r="18" fill="#ffbe55" opacity=".24"/>
            </g>
          </g>
        </svg>
      </div>

      <!-- Layer 4: Arched Wooden Bridge, Cranes & Stone Lantern -->
      <div class="scene-layer layer-bridge">
        <svg class="scene-svg" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice">
          <!-- Arched Bridge -->
          <g fill="none" stroke="#3c2319">
            <path d="M610 660 Q855 505 1130 660" stroke-width="18"/>
            <path d="M618 625 Q855 470 1122 625" stroke-width="6" stroke="#5b3424"/>
          </g>
          <g stroke="#4b2b1e" stroke-width="5">
            <line x1="665" y1="620" x2="665" y2="594"/>
            <line x1="730" y1="582" x2="730" y2="554"/>
            <line x1="800" y1="556" x2="800" y2="528"/>
            <line x1="870" y1="548" x2="870" y2="520"/>
            <line x1="940" y1="558" x2="940" y2="530"/>
            <line x1="1010" y1="584" x2="1010" y2="556"/>
            <line x1="1075" y1="620" x2="1075" y2="594"/>
          </g>

          <!-- Graceful Cranes in Misty Shallows -->
          <g fill="#f1e4eb" opacity=".9">
            <path d="M595 705 Q605 680 622 674 L636 654 L646 658 L636 664 L628 690 Q625 712 612 722 L610 742 L605 742 L606 720 Z"/>
            <path d="M805 682 Q813 662 825 656 L832 642 L840 645 L832 650 L828 672 Q826 690 816 698 L815 714 L810 714 L811 696 Z"/>
          </g>

          <!-- Traditional Stone Lantern (Toro) on Right -->
          <g transform="translate(1205, 485)">
            <ellipse cx="42" cy="82" rx="46" ry="46" fill="#ffca69" opacity=".2"/>
            <polygon points="42,0 14,32 70,32" fill="#231c29"/>
            <rect x="6" y="32" width="72" height="10" rx="3" fill="#18131d"/>
            <rect x="22" y="42" width="40" height="38" fill="#1a141f"/>
            <rect x="30" y="48" width="24" height="24" rx="2" fill="#ffd27a" class="hearth-glow"/>
            <rect x="14" y="80" width="56" height="12" rx="2" fill="#18131d"/>
            <polygon points="24,92 60,92 72,175 12,175" fill="#141019"/>
          </g>
        </svg>
      </div>

      <!-- Layer 5: Foreground Silhouetted Rocks -->
      <div class="scene-layer layer-fg">
        <svg class="scene-svg" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice">
          <path d="M-20 800 L-20 580 Q45 450 95 450 Q145 460 190 615 Q260 630 340 695 Q480 680 610 740 Q760 715 920 740 Q1080 660 1240 665 Q1350 615 1460 675 L1460 800 Z" fill="#0d0c11"/>
        </svg>
      </div>
    </div>

    <!-- Hero Title & CTA Panel -->
    <div class="hero-inner">
      <div class="hero-copy">
        <span class="stamp">Mission 02 · Shinobi Tales 1.0</span>
        <h1 class="hero-title">THE HIDDEN SCROLL</h1>
        <p class="hero-sub">Seal your team's project as a mission scroll, enter the review chamber, and climb the clan leaderboard.</p>
        <div class="hero-actions">
          <a class="btn" href="#/login">Enter the Chamber</a>
          <a class="btn ghost" href="#/results">View Leaderboard</a>
        </div>
      </div>
    </div>

    <div class="hero-scroll-cue" aria-hidden="true">
      Explore the Path
      <span></span>
    </div>
  </section>`;
}

const views = {
  home() {
    const sealed = submitted();
    const judges = Store.data.users.filter(u => u.role === 'judge').length;
    const statusLabel = Store.data.published ? 'Published' : 'Judging Open';
    const featured = sealed.slice(0, 2);

    return `${shrineDiorama()}
      <div class="home-section">
        <div class="chamber-stats" aria-label="Chamber overview">
          <div class="stat-pill"><span class="stat-label">Sealed Scrolls</span><span class="stat-val">${sealed.length}</span></div>
          <div class="stat-pill"><span class="stat-label">Chamber Judges</span><span class="stat-val">${judges}</span></div>
          <div class="stat-pill"><span class="stat-label">Review Status</span><span class="stat-val" style="font-size:1.1rem">${statusLabel}</span></div>
        </div>

        <h2>The Three Trials</h2>
        <p class="hint" style="margin-bottom:1.25rem">Every team follows the way of the scroll from clan registration to the final verdict.</p>
        <div class="grid">
          <div class="trial-card">
            <span class="trial-kanji">一</span>
            <h3>Form a Clan</h3>
            <p class="hint">Register your two-member team, choose a clan symbol, and receive your chamber passcode.</p>
          </div>
          <div class="trial-card">
            <span class="trial-kanji">二</span>
            <h3>Seal the Scroll</h3>
            <p class="hint">Inscribe your project summary, tech stack, GitHub repository, live demo, and deck.</p>
          </div>
          <div class="trial-card">
            <span class="trial-kanji">三</span>
            <h3>Face the Chamber</h3>
            <p class="hint">Assigned judges score weighted criteria, leave feedback, and reveal the final podium.</p>
          </div>
        </div>

        ${featured.length ? `<h2 style="margin-top:2.2rem">Recent Sealed Scrolls</h2>
          <div class="grid">${featured.map(([id, t]) => scrollCard(id, t)).join('')}</div>` : ''}
      </div>`;
  },

  login() {
    return `<h1>Enter the Review Chamber</h1>
      <p class="hint" style="margin-bottom:1.4rem">Sign in as a team, judge, or organizer — or register a new two-member clan.</p>
      <div class="grid">
        <form class="panel" data-form="login">
          <h2>Sign in</h2>
          ${field('Team or account name', 'name', '', 'required autocomplete="username"')}
          ${field('Passcode', 'pass', '', 'type="password" required autocomplete="current-password"')}
          <button>Enter Chamber</button>
          <p class="hint" style="margin-top:1.1rem;margin-bottom:.25rem">Quick-fill a demo account:</p>
          <div class="demo-passes">
            <button type="button" class="demo-pass" data-demo-user="Organizer" data-demo-pass="organizer123">Organizer</button>
            <button type="button" class="demo-pass" data-demo-user="Judge Hana" data-demo-pass="judge123">Judge Hana</button>
            <button type="button" class="demo-pass" data-demo-user="Judge Ren" data-demo-pass="judge123">Judge Ren</button>
            <button type="button" class="demo-pass" data-demo-user="Crimson Foxes" data-demo-pass="team123">Crimson Foxes (Team)</button>
          </div>
        </form>
        <form class="panel" data-form="register">
          <h2>Register a team</h2>
          ${field('Team name', 'name', '', 'required maxlength="40"')}
          ${field('Member 1', 'm1', '', 'required maxlength="40"')}
          ${field('Member 2', 'm2', '', 'required maxlength="40"')}
          ${field('Clan or symbol (optional)', 'clan', '', 'maxlength="30"')}
          ${field('Choose a passcode (demo only, do not reuse a real password)', 'pass', '', 'type="password" required minlength="6" autocomplete="new-password"')}
          <button>Forge Clan</button>
        </form>
      </div>`;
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
        <div>
          ${t.title ? scrollCard(user.id, t) : '<div class="panel"><h3>Scroll Preview</h3><p class="hint">Your 3D mission scroll appears here once you seal and submit it.</p></div>'}
          ${feedback ? `<div class="panel"><h3>Judges\' feedback</h3><ul>${feedback}</ul></div>` : ''}
        </div>
      </div>`;
  },

  judge(user) {
    const mine = submitted().filter(([id]) => Store.data.assignments[id]?.includes(user.id));
    const done = id => { const r = Store.data.reviews[id]?.[user.id]; return r && Store.reviewTotal(r) !== null; };
    return `<h1>Review Chamber</h1>
      <p class="hint">${mine.filter(([id]) => done(id)).length} of ${mine.length} assigned scrolls reviewed.</p>
      <div class="grid">${mine.map(([id, t]) => scrollCard(id, t,
        `<div style="margin-top:1rem"><span class="stamp">${done(id) ? 'Reviewed' : 'Awaiting review'}</span><br>
         <a class="btn" href="#/review/${encodeURIComponent(id)}">${done(id) ? 'Edit review' : 'Enter Review'}</a></div>`)).join('')
        || '<div class="panel">No scrolls assigned yet. The organizer assigns them in the Organizer\'s hall.</div>'}</div>`;
  },

  review(user, id) {
    const t = Store.data.teams[id];
    if (!t?.title || !Store.data.assignments[id]?.includes(user.id)) {
      return '<div class="panel">That scroll is not assigned to you.</div>';
    }
    const r = Store.data.reviews[id]?.[user.id] || { scores: {}, feedback: '' };
    return `<p><a href="#/judge">← Back to the Review Chamber</a></p>
      <div class="grid">
        ${scrollCard(id, t)}
        <form class="panel" data-form="review" data-team="${esc(id)}">
          <h2>Your Verdict</h2>
          <div class="score-meter">
            <div class="score-ring" id="live-score-ring" style="--pct:0"><span id="live-score-val">0.0</span></div>
            <div>
              <strong>Weighted Chamber Score</strong>
              <p class="hint" style="margin:0">Calculated live out of 100 from all criteria.</p>
            </div>
          </div>
          ${Store.data.criteria.map(c => {
            const val = r.scores[c.id] ?? 5;
            return `<div class="criterion-row">
              <div class="criterion-head">
                <label for="${esc(c.id)}" style="margin:0">${esc(c.name)}</label>
                <span class="hint">Weight ${c.weight}%</span>
              </div>
              <div class="criterion-controls">
                <input type="range" min="0" max="10" step="0.5" value="${esc(val)}" data-sync="${esc(c.id)}" aria-label="${esc(c.name)} slider">
                <input id="${esc(c.id)}" name="${esc(c.id)}" type="number" min="0" max="10" step="0.5" value="${esc(r.scores[c.id] ?? '')}" data-weight="${c.weight}" required>
              </div>
            </div>`;
          }).join('')}
          ${area('Feedback for the team', 'feedback', r.feedback, 'required maxlength="1000"')}
          <button ${Store.data.published ? 'disabled' : ''}>Seal Verdict</button>
          ${Store.data.published ? '<p class="hint">Results are published, so reviews are locked.</p>' : ''}
        </form>
      </div>`;
  },

  organizer() {
    const judges = Store.data.users.filter(u => u.role === 'judge');
    return `<h1>Organizer's Hall</h1>
      <div class="panel">
        <h2>Results Publication</h2>
        <p>${Store.data.published ? 'Published. Everyone can see the 3D leaderboard and feedback.' : 'Hidden from teams and visitors.'}</p>
        <button data-action="publish">${Store.data.published ? 'Hide results' : 'Publish results'}</button>
        <button class="ghost" data-action="reset">Reset demo data</button>
      </div>
      <div class="grid">
        <form class="panel" data-form="assign">
          <h2>Assign Judges</h2>
          ${submitted().map(([id, t]) => `<fieldset><legend>${esc(t.title)} (${Store.teamScore(id).count} reviewed)</legend>
            ${judges.map(j => `<label class="check"><input type="checkbox" name="${esc(id)}" value="${j.id}" ${Store.data.assignments[id]?.includes(j.id) ? 'checked' : ''}>${esc(j.name)}</label>`).join('')}</fieldset>`).join('') || '<p>No submissions yet.</p>'}
          <button>Save assignments</button>
        </form>
        <form class="panel" data-form="criteria">
          <h2>Scoring Criteria</h2>
          ${area('One per line: name | weight', 'criteria', Store.data.criteria.map(c => `${c.name} | ${c.weight}`).join('\n'), 'required rows="7"')}
          <p class="hint">Renaming or adding a criterion means judges must score it again.</p>
          <button>Save criteria</button>
        </form>
      </div>`;
  },

  results(user) {
    if (!Store.data.published && user?.role !== 'organizer') {
      return '<h1>Leaderboard</h1><div class="panel">The results scroll is still sealed. Check back after judging concludes.</div>';
    }
    const rows = submitted().map(([id, t]) => ({ id, t, ...Store.teamScore(id) }))
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    const rank = r => r.score === null ? '–' : 1 + rows.filter(o => o.score !== null && Number(o.score.toFixed(1)) > Number(r.score.toFixed(1))).length;
    const kanjiRanks = ['壹', '貳', '參'];
    const topThree = rows.filter(r => r.score !== null).slice(0, 3);

    return `<h1>Clan Leaderboard</h1>
      ${Store.data.published ? '' : '<p class="stamp">Preview: not yet published</p>'}
      ${topThree.length ? `<div class="podium" aria-label="Top ranked teams">
        ${topThree.map((r, i) => `<article class="podium-card rank-${i + 1}">
          <div class="podium-kanji">${kanjiRanks[i]}</div>
          <h3>${esc(userName(r.id))}</h3>
          <p class="hint" style="margin:.2rem 0">${esc(r.t.title)}</p>
          <div class="podium-score">${r.score.toFixed(1)}</div>
          <p class="hint" style="margin:0;font-size:.8rem">/ 100</p>
        </article>`).join('')}
      </div>` : ''}
      <div class="panel table">
        <table>
          <thead><tr><th>Rank</th><th>Team</th><th>Project</th><th>Reviews</th><th>Score / 100</th></tr></thead>
          <tbody>
            ${rows.map(r => `<tr class="${rank(r) === 1 ? 'first' : ''}"><td>${rank(r)}</td><td>${esc(userName(r.id))}</td><td>${esc(r.t.title)}</td><td>${r.count}</td><td>${r.score === null ? 'Pending' : r.score.toFixed(1)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
};

const homeFor = { team: 'team', judge: 'judge', organizer: 'organizer' };
const guarded = { team: 'team', judge: 'judge', review: 'judge', organizer: 'organizer' };

function updateLiveScoreMeter() {
  const ring = document.getElementById('live-score-ring');
  const valEl = document.getElementById('live-score-val');
  if (!ring || !valEl) return;

  const inputs = [...document.querySelectorAll('form[data-form="review"] input[data-weight]')];
  let sum = 0;
  let weights = 0;
  for (const input of inputs) {
    const w = Number(input.dataset.weight) || 0;
    const n = input.value === '' ? 0 : Math.min(10, Math.max(0, Number(input.value) || 0));
    sum += (n / 10) * w;
    weights += w;
  }
  const total = weights ? (sum / weights) * 100 : 0;
  ring.style.setProperty('--pct', total.toFixed(1));
  valEl.textContent = total.toFixed(1);
}

function render() {
  const [page = '', param] = location.hash.replace(/^#\/?/, '').split('/');
  const user = me();
  let name = Object.hasOwn(views, page) ? page : 'home';
  if (guarded[name] && user?.role !== guarded[name]) name = 'login';

  app.classList.toggle('is-home', name === 'home');
  app.innerHTML = views[name](user, param && decodeURIComponent(param));

  const link = (href, text, cls = '') =>
    `<a href="#/${href}" class="${cls}" ${name === href ? 'aria-current="page"' : ''}>${text}</a>`;
  document.getElementById('nav').innerHTML =
    link('home', 'Home') +
    link('results', 'Leaderboard') +
    (user
      ? link(homeFor[user.role], { team: 'My scroll', judge: 'Review chamber', organizer: "Organizer's hall" }[user.role]) +
        '<button class="ghost" data-action="logout">Sign out</button>'
      : link('login', 'Sign in', 'nav-cta'));

  app.style.animation = 'none';
  app.offsetHeight;
  app.style.animation = '';

  Effects3D.refreshView();
  updateLiveScoreMeter();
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

app.addEventListener('input', e => {
  const target = e.target;
  if (target.dataset?.sync) {
    const numInput = document.getElementById(target.dataset.sync);
    if (numInput) numInput.value = target.value;
    updateLiveScoreMeter();
  } else if (target.dataset?.weight) {
    const slider = document.querySelector(`input[data-sync="${target.id}"]`);
    if (slider && target.value !== '') slider.value = target.value;
    updateLiveScoreMeter();
  }
});

document.addEventListener('click', e => {
  const demoBtn = e.target.closest('[data-demo-user]');
  if (demoBtn) {
    const form = demoBtn.closest('form');
    if (form) {
      form.querySelector('[name="name"]').value = demoBtn.dataset.demoUser;
      form.querySelector('[name="pass"]').value = demoBtn.dataset.demoPass;
      toast(`Filled demo credentials for ${demoBtn.dataset.demoUser}`);
    }
    return;
  }

  const action = e.target.dataset?.action;
  if (action === 'logout') { Store.update(d => { d.session = null; }); go('#/home'); }
  if (action === 'publish') { save(d => { d.published = !d.published; }, 'Updated'); render(); }
  if (action === 'reset' && confirm('Erase all data in this browser?')) { Store.reset(); go('#/home'); }
});

window.addEventListener('hashchange', () => { render(); app.focus(); window.scrollTo(0, 0); });
render();
Effects3D.init();
