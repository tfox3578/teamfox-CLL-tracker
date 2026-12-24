# Field Tracker (SERVPRO Team Fox)

Job progress tracker for commercial large loss (CLL) work. PMs, PCs and crews track each zone and room. Stakeholders get a read-only view of the job.

Right now it runs as a Claude artifact. The plan is to rebuild it on Microsoft Azure (see below).

**Demo:** https://tfox3578.github.io/teamfox-CLL-tracker/ is the same app with made-up data. Nothing is saved, and changes reset when you reload. Use the bar at the top to switch between Manager, Crew and Stakeholder.

## What it does

- **Zones and rooms:** scope checklists, a drying stage slider, crew sign-in, room updates, open issues and photos.
- **Board:** every room at a glance, with filters (All, My rooms today, Needs attention) and zones that fold up.
- **Close out:** end-of-day checks.
- **Timeline:** a Gantt chart by zone and room. Zone dates come from their rooms. Late and behind-schedule bars are flagged.
- **Schedules:** daily T&M schedules (A to E) are uploaded and sent to the office.
- **Daily update and weekly report:** emails drafted from the day's work, with burn to date and ROM.
- **Stakeholder View:** a read-only page with progress, Coming up, the project team, the timeline, documents and an affected-area map. It can be printed or saved as PDF.
- **Affected area map (optional, per project):**
  - The sketch comes from a photo of a floor plan (Claude traces it) or is drawn by hand. Rooms can be any shape, with curved walls, room breaks, doors and removed walls.
  - Paint the affected floor and ceiling. Mark walls as 2', 4' or full height.
- **Drying (optional, per project, switched on in Setup):** equipment placed and removed by room (or by zone for trailer desiccants and heaters) with dates and equipment-days; room, dehu exhaust, desiccant outlet, zone HVAC, outside and reference readings with GPP; moisture reading points tapped onto the room sketch, with cut-out handling; one visit per day, each entry logged by name; and a printable Dry Report, with a final copy saved when the job is marked Completed.
- **Setup:** managers only.

## Roles

| Role | Who | Can do |
|---|---|---|
| Manager | PM, PC, office | Everything, including Close out, Daily update, Sharing and Setup |
| Crew | Field techs | Simple phone view with two tabs: My rooms and Done for today. Per room: tasks (check off, add, photos), equipment, today's readings, notes and problems. They can look up any other room and add themselves |
| Crew chief | Lead tech on site | The crew view plus More tools on each room (reading points, earlier days, scope edits, assigning crew), Schedule A work orders, Drying and the moisture map |
| Viewer | Stakeholders | Stakeholder View only |

## Run it on your own PC (local mode)

Step 2 of the Azure move. The app talks to one small platform layer for saving data, sign-in, photo storage and downloads (`platformUse()` in `src/app1.js`). Inside Claude that layer is Claude. In `local/` it is `platform/local.js`, which saves everything in your browser (IndexedDB), so the app runs with no Claude and no server. The Azure build will swap in an `azure.js` with the same shape.

```
git pull
npx serve local
```

Open the address it prints (usually http://localhost:3000). The green bar at the top lets you load the sample job, switch between Manager, Crew and Stakeholder, set your name, back up or restore everything to a JSON file, and erase it all. Data stays in that browser until you erase it. Photos and schedules are served at `/_blob/<id>` by `local/sw.js`, so serve the `local` folder itself (not the repo root).


## Layout

```
src/         source (head.html = CSS and markup, app1-7.js = logic)
build.py     joins src/ into index.html, stamps the build code, writes the demo to docs/
docs/        GitHub Pages demo (built, don't edit)
local/       local mode build (built, don't edit): run with npx serve local
platform/    platform layers the app can run on (local.js + sw.js now, Azure later)
demo/        demo-only banner and role picker
index.html   built app, ready to publish
test/        Playwright tests with a mock of the artifact runtime
icons, manifest.json, servpro-logo.png, thumb.png
```

| File | What's in it |
|---|---|
| app1.js | Helpers |
| app2.js | Board, Timeline and Activity |
| app3.js | Setup |
| app4.js | Sharing, Stakeholder View and reports |
| app5.js | Room screen and new projects |
| app6.js | Startup and live data |
| app7.js | Affected area map |
| app11.js | Sketching one room at a time, units made of several areas |
| app8.js | Drying: equipment, readings, Dry Report |

## Build and test

```
python3 build.py
pip install playwright && playwright install chromium
python3 test/run.py
python3 test/map2.py
python3 test/gap.py
```

Run the tests from the repo root. They load `new.html` with `test/mock.js`, which stands in for the artifact runtime (database, user, assets, Claude). Writes are recorded in `window.__W` and errors in `__ERR`.

All names, addresses, emails and phone numbers in `test/` are made up.

## Azure plan

| Area | Azure piece |
|---|---|
| Hosting | Static Web Apps (Standard) |
| Sign-in | Entra ID with Microsoft 365 groups for roles. Stakeholders are guests who sign in with an email one-time code |
| API | Azure Functions, with role checks on the server |
| Data | Azure database |
| Photos and files | Blob storage, with two-way sync to the SharePoint job folder through Microsoft Graph. Photos go in date folders, schedules are sorted by date, and a corrected schedule replaces the old one |
| Live updates | SignalR |
| Email | Outlook drafts through Microsoft Graph |
| Claude | Photo-to-sketch, with the key in Key Vault |
| Phones and iPads | Install to home screen, with offline sync |
