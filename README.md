# Movies World

A static movie recommendation search engine MVP for Hindi, Telugu, and English movies.

## Phase 1: Workspace setup

- Created a clean static web app.
- No package install is required.
- Open `index.html` directly in a browser.

## Phase 2: Recommendation model

- Movies are ranked with a local scoring algorithm.
- Score signals include language, genre, mood, rating, release year, title, cast, director, themes, and summary text.
- Each recommendation explains why it matched.

## Phase 3: User experience

- Search by title, actor, director, theme, language, genre, or mood.
- Filter by Hindi, Telugu, and English.
- Filter by genre, mood, minimum rating, release year, and family-friendly status.
- Sort by best match, rating, newest, or shortest runtime.
- Save movies to a browser-local watchlist.

## Phase 4: Current catalog

The catalog now includes 600+ Hindi, Telugu, and English movie records across action, drama, comedy, sports, romance, thriller, mystery, fantasy, family, biography, music, sci-fi, and adventure. The database focuses on 2000-2026 discovery and includes scheduled 2026 titles without fake ratings.

Every movie card renders poster-style artwork locally, so the app works offline. Official studio poster images should be added through a licensed movie API such as TMDB or OMDb.

## Next phase: Full movie database

To contain all Hindi, Telugu, and English movies by genre, the app should connect to a real movie database API or backend dataset. The recommended next build step is:

- Add a backend or API integration.
- Fetch movies by language code and genre.
- Cache results locally for fast search.
- Add pagination and detail pages.
- Replace the starter catalog with live or imported movie data.
