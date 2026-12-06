# The Hidden Scroll

A hackathon submission and judging platform with a Shinobi visual theme.

**Problem statement:** Mission 02: The Hidden Scroll (Shinobi Tales 1.0)

## Problem being addressed
Collecting hackathon projects and scores across forms, chats and spreadsheets loses links and makes results hard to compare. This puts submission, judging and results in one place.

## Features
- 3D layered Shinobi shrine hero diorama with mouse-driven depth parallax, swinging lanterns, and 3D-projected sakura petals & lantern embers
- 3D tilt mission scrolls with wooden rods, hanko seals, and specular sheen
- Team registration (two members) and team profile
- Project submission: description, technologies, GitHub link, live demo link
- Presentation/document upload (PDF, PPT, DOC, up to 1 MB)
- Judge dashboard showing only assigned submissions, plus a live weighted score ring and range sliders in the review chamber
- Organizer-defined weighted scoring criteria, and written feedback
- Organizer controls for judge assignment and publishing results
- 3D podium and ranked leaderboard; submissions and reviews lock once results are published
- Responsive layout, keyboard focus styles, reduced-motion support

## Technologies
HTML, CSS (3D perspective transforms & custom properties), vanilla JavaScript (`js/store.js`, `js/effects3d.js`, `js/app.js`), HTML5 Canvas 3D particle engine, browser `localStorage`, Google Fonts (Shippori Mincho, Zen Kaku Gothic New). No libraries or build step.

## Installation and local setup
1. Clone the repository: `git clone <your-repo-url>`
2. Open the folder and run `python -m http.server 8000`
3. Visit `http://localhost:8000`

Opening `index.html` directly also works. There is no separate backend to run.

**Environment variables:** none.

## Demo logins
| Role | Name | Passcode |
|---|---|---|
| Organizer | Organizer | organizer123 |
| Judge | Judge Hana / Judge Ren | judge123 |
| Team | Crimson Foxes | team123 |

## Scoring
Each criterion is scored 0–10 and weighted. A review is converted to a score out of 100, and a team's score is the average of its assigned judges' complete reviews.

## Known limitations
- Data lives only in one browser. People on different devices do not see each other's submissions.
- Sign-in is a demonstration: passcodes and roles are checked in the browser and are not secure. Do not enter real passwords or private data.
- Files are limited to 1 MB.
- Next step: move `js/store.js` to a hosted database with real authentication and file storage.

## Deployment
Static site: can be hosted on GitHub Pages, Netlify or Vercel. Live link: _add here_

## Screenshots
_Add screenshots of your final version here._

## Team and contributions
| Member | Contribution |
|---|---|
| _Name 1_ | _Fill in what you actually did_ |
| _Name 2_ | _Fill in what you actually did_ |

## Acknowledgements
The initial codebase was generated with an AI assistant (Claude). _Describe what your team changed and built._
