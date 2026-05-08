# CareDesk Hospital Management Website

CareDesk is a minimalist, static hospital-management frontend that can be pushed to GitHub and hosted with GitHub Pages.

## Features

- Dashboard metrics for patients, beds, appointments, billing, doctors, and pharmacy stock
- Patient registration and searchable patient registry
- Appointment scheduling with patient and doctor selection
- Doctor roster management
- Bed status management with clickable status cycling
- Pharmacy stock management
- Billing records and revenue reports
- Browser `localStorage` persistence for demo data
- Responsive layout for desktop, tablet, and mobile

## Run Locally

Open `index.html` in a browser, or run the dependency-free local server:

```bash
node server.cjs
```

Then visit `http://127.0.0.1:4173`.

## GitHub Pages

After pushing this folder to GitHub, enable GitHub Pages from the repository settings and select the branch containing these files.
