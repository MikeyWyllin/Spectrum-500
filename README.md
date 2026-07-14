# Spectrum 500

Static adult autism-pattern assessment web app.

## Run locally

Open `index.html` in a modern browser. For best local testing, run a simple web server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy with GitHub Pages

1. Create a new public GitHub repository.
2. Upload every file from this folder to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch **main** and folder **/(root)**, then save.
6. GitHub will display the live site address after deployment.

No database, build step, package manager, API key, or server is required. Answers are stored only in browser `localStorage`.

## Files

- `index.html` — interface
- `styles.css` — responsive dark UI
- `questions.js` — 500-question database and section index
- `app.js` — navigation, scoring, saving, results, report export
- `SOURCES.md` — research basis and scoring limitations

## Important

The numerical model is a research-informed prototype and has not been clinically validated. Do not market it as a licensed medical diagnostic test.
