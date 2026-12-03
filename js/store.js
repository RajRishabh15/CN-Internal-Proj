// Data layer. Every read and write goes through here, so a real backend can replace it later.
const Store = (() => {
  const KEY = 'hidden-scroll-v1';

  function seed() {
    return {
      criteria: [
        { id: 'c1', name: 'Design and UX', weight: 30 },
        { id: 'c2', name: 'Functionality', weight: 25 },
        { id: 'c3', name: 'Problem and solution', weight: 15 },
        { id: 'c4', name: 'Code and documentation', weight: 15 },
        { id: 'c5', name: 'Presentation', weight: 10 }
      ],
      // Demo accounts only. Passcodes in client-side code are NOT real security.
      users: [
        { id: 'org', role: 'organizer', name: 'Organizer', pass: 'organizer123' },
        { id: 'judge1', role: 'judge', name: 'Judge Hana', pass: 'judge123' },
        { id: 'judge2', role: 'judge', name: 'Judge Ren', pass: 'judge123' },
        { id: 'demo', role: 'team', name: 'Crimson Foxes', pass: 'team123' }
      ],
      teams: {
        demo: { members: 'Sample Member A, Sample Member B', clan: 'Fox clan', title: 'Lantern Notes',
          summary: 'A sample submission so judges have something to review.',
          description: 'Shared study notes with search and tags.', stack: 'HTML, CSS, JavaScript',
          repo: 'https://github.com/example/lantern-notes', demoUrl: '', file: null }
      },
      assignments: { demo: ['judge1', 'judge2'] },
      reviews: {},      // reviews[teamId][judgeId] = { scores, feedback }
      published: false,
      session: null
    };
  }

  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)) || seed(); }
  catch { data = seed(); }

  // Returns false if the browser refuses to store (full or blocked), and undoes the change.
  function update(change) {
    const before = JSON.stringify(data);
    change(data);
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch { data = JSON.parse(before); return false; }
  }

  // Weighted score out of 100 for one review. Criteria not yet scored are skipped (returns null).
  function reviewTotal(review) {
    let sum = 0, weights = 0;
    for (const c of data.criteria) {
      const s = review.scores[c.id];
      if (s === undefined) return null;   // criteria changed since this review
      sum += (s / 10) * c.weight;
      weights += c.weight;
    }
    return weights ? (sum / weights) * 100 : null;
  }

  // Average of all complete reviews from currently assigned judges.
  function teamScore(teamId) {
    const totals = (data.assignments[teamId] || [])
      .map(j => data.reviews[teamId]?.[j])
      .filter(Boolean).map(reviewTotal).filter(t => t !== null);
    return { count: totals.length, score: totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : null };
  }

  return {
    get data() { return data; },
    update, reviewTotal, teamScore,
    reset() { localStorage.removeItem(KEY); data = seed(); }
  };
})();
