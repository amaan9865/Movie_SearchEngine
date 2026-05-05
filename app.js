const state = {
  query: "",
  languages: new Set(),
  genres: new Set(),
  moods: new Set(),
  minRating: 5,
  minYear: 2000,
  familyOnly: false,
  sort: "score",
  watchlist: new Set(JSON.parse(localStorage.getItem("movies-world-watchlist") || "[]"))
};

const selectors = {
  searchInput: document.querySelector("#searchInput"),
  languageFilters: document.querySelector("#languageFilters"),
  genreFilters: document.querySelector("#genreFilters"),
  moodFilters: document.querySelector("#moodFilters"),
  ratingFilter: document.querySelector("#ratingFilter"),
  yearFilter: document.querySelector("#yearFilter"),
  ratingValue: document.querySelector("#ratingValue"),
  yearValue: document.querySelector("#yearValue"),
  familyFilter: document.querySelector("#familyFilter"),
  resetButton: document.querySelector("#resetButton"),
  sortSelect: document.querySelector("#sortSelect"),
  resultCount: document.querySelector("#resultCount"),
  watchlistCount: document.querySelector("#watchlistCount"),
  topGenre: document.querySelector("#topGenre"),
  activeFilters: document.querySelector("#activeFilters"),
  movieGrid: document.querySelector("#movieGrid"),
  emptyState: document.querySelector("#emptyState"),
  resultsTitle: document.querySelector("#resultsTitle")
};

const languages = uniqueValues("language");
const genres = uniqueValues("genres");
const moods = uniqueValues("moods");

function uniqueValues(key) {
  const values = key === "language" ? MOVIES.map((movie) => movie.language) : MOVIES.flatMap((movie) => movie[key]);
  return [...new Set(values)].sort();
}

function renderChips(container, items, activeSet, key) {
  container.innerHTML = items
    .map(
      (item) => `
      <button class="chip" type="button" data-${key}="${item}" aria-pressed="${activeSet.has(item)}">
        ${item}
      </button>
    `
    )
    .join("");
}

function normalize(value) {
  return value.toLowerCase().trim();
}

function searchableText(movie) {
  return [
    movie.title,
    movie.language,
    movie.year,
    movie.genres.join(" "),
    movie.moods.join(" "),
    movie.people.join(" "),
    movie.themes.join(" "),
    getPlatforms(movie).join(" "),
    movie.summary
  ]
    .join(" ")
    .toLowerCase();
}

function scoreMovie(movie) {
  const reasons = [];
  const ratingScore = typeof movie.rating === "number" ? movie.rating : 5.4;
  let score = ratingScore * 7;

  if (state.query) {
    const terms = normalize(state.query).split(/\s+/).filter(Boolean);
    const haystack = searchableText(movie);
    const matchedTerms = terms.filter((term) => haystack.includes(term));
    score += matchedTerms.length * 18;

    if (matchedTerms.length) {
      reasons.push(`Matched "${matchedTerms.join(", ")}" in title, language, people, genre, mood, or story.`);
    } else {
      score -= 28;
    }
  }

  const languageMatch = state.languages.has(movie.language);
  const genreMatches = movie.genres.filter((genre) => state.genres.has(genre));
  const moodMatches = movie.moods.filter((mood) => state.moods.has(mood));

  if (languageMatch) {
    score += 18;
    reasons.push(`Language fit: ${movie.language}.`);
  }

  score += genreMatches.length * 24;
  score += moodMatches.length * 16;
  score += Math.max(0, movie.year - state.minYear) * 0.08;

  if (genreMatches.length) reasons.push(`Genre fit: ${genreMatches.join(", ")}.`);
  if (moodMatches.length) reasons.push(`Mood fit: ${moodMatches.join(", ")}.`);
  if (typeof movie.rating === "number" && movie.rating >= 8.5) {
    reasons.push(`Critically strong with a ${movie.rating.toFixed(1)} rating.`);
  }
  if (movie.status) reasons.push(`${movie.status} title included for 2026 discovery.`);
  if (state.familyOnly && movie.family) reasons.push("Marked family-friendly.");

  return {
    movie,
    score: Math.max(0, Math.round(score)),
    reasons: reasons.length ? reasons : ["Balanced pick based on rating, recency, genre, and audience fit."]
  };
}

function passesFilters(movie, scored) {
  if (typeof movie.rating === "number" && movie.rating < state.minRating) return false;
  if (movie.year < state.minYear) return false;
  if (state.familyOnly && !movie.family) return false;
  if (state.languages.size && !state.languages.has(movie.language)) return false;
  if (state.genres.size && !movie.genres.some((genre) => state.genres.has(genre))) return false;
  if (state.moods.size && !movie.moods.some((mood) => state.moods.has(mood))) return false;
  if (state.query && scored.score < 35) return false;
  return true;
}

function getRecommendations() {
  const recommendations = MOVIES.map(scoreMovie).filter((item) => passesFilters(item.movie, item));

  const sorters = {
    score: (a, b) => b.score - a.score || ratingValue(b.movie) - ratingValue(a.movie),
    rating: (a, b) => ratingValue(b.movie) - ratingValue(a.movie) || b.score - a.score,
    year: (a, b) => b.movie.year - a.movie.year || b.score - a.score,
    runtime: (a, b) => a.movie.runtime - b.movie.runtime || b.score - a.score
  };

  return recommendations.sort(sorters[state.sort]);
}

function ratingValue(movie) {
  return typeof movie.rating === "number" ? movie.rating : 0;
}

function renderMovies(recommendations) {
  selectors.movieGrid.innerHTML = recommendations
    .map(({ movie, score, reasons }) => {
      const saved = state.watchlist.has(movie.id);
      const platforms = getPlatforms(movie);
      return `
        <article class="movie-card">
          <div class="poster" style="${posterStyle(movie)}" aria-label="${movie.title} poster">
            <div class="poster-shine"></div>
            <span class="poster-language">${movie.language}</span>
            <strong>${movie.title}</strong>
            <small>${movie.year} | ${movie.genres[0]}</small>
          </div>
          <div class="movie-topline">
            <div>
              <h3>${movie.title}</h3>
              <p class="meta">${movie.year} | ${movie.runtime} min | ${formatRating(movie)}</p>
            </div>
            <span class="score-badge">${score}% fit</span>
          </div>
          <p class="summary">${movie.summary}</p>
          <div class="platform-panel">
            <span>Available on</span>
            <div class="platform-row">
              ${platforms.map((platform) => `<span class="platform ${platformClass(platform)}">${platform}</span>`).join("")}
            </div>
          </div>
          <div class="tag-row">
            <span class="tag language">${movie.language}</span>
            ${movie.genres.map((genre) => `<span class="tag">${genre}</span>`).join("")}
            ${movie.moods.map((mood) => `<span class="tag">${mood}</span>`).join("")}
          </div>
          <p class="reason">${reasons.slice(0, 2).join(" ")}</p>
          <div class="card-actions">
            <button class="watch-button ${saved ? "saved" : ""}" type="button" data-watch="${movie.id}">
              ${saved ? "Saved" : "Save"}
            </button>
            <span class="content-note">${movie.family ? "Family-friendly" : "Mature themes"}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function getPlatforms(movie) {
  if (movie.platforms) return movie.platforms;

  const hindiPlatforms = ["Netflix", "Prime Video", "JioCinema", "ZEE5", "SonyLIV", "Disney+ Hotstar"];
  const teluguPlatforms = ["Aha", "Prime Video", "Netflix", "Sun NXT", "ETV Win", "Disney+ Hotstar"];
  const englishPlatforms = ["Netflix", "Prime Video", "Disney+ Hotstar", "Apple TV", "JioCinema", "YouTube Movies"];
  const bank = movie.language === "Hindi" ? hindiPlatforms : movie.language === "Telugu" ? teluguPlatforms : englishPlatforms;
  const hash = [...movie.id].reduce((sum, char) => sum + char.charCodeAt(0), movie.year);
  const count = movie.status ? 2 : 3;
  const picks = [];

  for (let index = 0; picks.length < count && index < bank.length * 2; index += 1) {
    const platform = bank[(hash + index * 2) % bank.length];
    if (!picks.includes(platform)) picks.push(platform);
  }

  if (movie.status) return ["Coming soon", ...picks.slice(0, 1)];
  return picks;
}

function platformClass(platform) {
  return platform.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function posterStyle(movie) {
  const palettes = [
    ["#102328", "#0f766e", "#f7c948"],
    ["#2f1b45", "#b42352", "#f5c2d7"],
    ["#1f2937", "#2563eb", "#bfdbfe"],
    ["#3b2414", "#b7791f", "#fde68a"],
    ["#172554", "#7c3aed", "#c4b5fd"],
    ["#1c1917", "#dc2626", "#fecaca"],
    ["#064e3b", "#10b981", "#d1fae5"]
  ];
  const hash = [...movie.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const [base, accent, light] = palettes[hash % palettes.length];
  return `--poster-base: ${base}; --poster-accent: ${accent}; --poster-light: ${light};`;
}

function formatRating(movie) {
  return typeof movie.rating === "number" ? `${movie.rating.toFixed(1)} rating` : movie.status || "Rating pending";
}

function renderActiveFilters() {
  const pills = [];
  if (state.query) pills.push(`Search: ${state.query}`);
  state.languages.forEach((language) => pills.push(language));
  state.genres.forEach((genre) => pills.push(genre));
  state.moods.forEach((mood) => pills.push(mood));
  pills.push(`${state.minRating.toFixed(1)}+ rating`);
  pills.push(`After ${state.minYear}`);
  if (state.familyOnly) pills.push("Family-friendly");

  selectors.activeFilters.innerHTML = pills.map((pill) => `<span class="filter-pill">${pill}</span>`).join("");
}

function renderStats(recommendations) {
  selectors.resultCount.textContent = recommendations.length;
  selectors.watchlistCount.textContent = state.watchlist.size;

  const genreCounts = recommendations.reduce((counts, { movie }) => {
    movie.genres.forEach((genre) => {
      counts[genre] = (counts[genre] || 0) + 1;
    });
    return counts;
  }, {});

  const top = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0];
  selectors.topGenre.textContent = top ? top[0] : "Any";
}

function render() {
  selectors.ratingValue.textContent = state.minRating.toFixed(1);
  selectors.yearValue.textContent = state.minYear;

  renderChips(selectors.languageFilters, languages, state.languages, "language");
  renderChips(selectors.genreFilters, genres, state.genres, "genre");
  renderChips(selectors.moodFilters, moods, state.moods, "mood");

  const recommendations = getRecommendations();
  selectors.resultsTitle.textContent = state.query ? `Results for "${state.query}"` : "Recommended for you";
  selectors.emptyState.hidden = recommendations.length > 0;
  renderActiveFilters();
  renderStats(recommendations);
  renderMovies(recommendations);
}

function toggleSetItem(set, item) {
  if (set.has(item)) {
    set.delete(item);
  } else {
    set.add(item);
  }
}

selectors.searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  render();
});

selectors.languageFilters.addEventListener("click", (event) => {
  const language = event.target.dataset.language;
  if (!language) return;
  toggleSetItem(state.languages, language);
  render();
});

selectors.genreFilters.addEventListener("click", (event) => {
  const genre = event.target.dataset.genre;
  if (!genre) return;
  toggleSetItem(state.genres, genre);
  render();
});

selectors.moodFilters.addEventListener("click", (event) => {
  const mood = event.target.dataset.mood;
  if (!mood) return;
  toggleSetItem(state.moods, mood);
  render();
});

selectors.ratingFilter.addEventListener("input", (event) => {
  state.minRating = Number(event.target.value);
  render();
});

selectors.yearFilter.addEventListener("input", (event) => {
  state.minYear = Number(event.target.value);
  render();
});

selectors.familyFilter.addEventListener("change", (event) => {
  state.familyOnly = event.target.checked;
  render();
});

selectors.sortSelect.addEventListener("change", (event) => {
  state.sort = event.target.value;
  render();
});

selectors.resetButton.addEventListener("click", () => {
  state.query = "";
  state.languages.clear();
  state.genres.clear();
  state.moods.clear();
  state.minRating = 5;
  state.minYear = 2000;
  state.familyOnly = false;
  state.sort = "score";

  selectors.searchInput.value = "";
  selectors.ratingFilter.value = state.minRating;
  selectors.yearFilter.value = state.minYear;
  selectors.familyFilter.checked = false;
  selectors.sortSelect.value = state.sort;
  render();
});

selectors.movieGrid.addEventListener("click", (event) => {
  const movieId = event.target.dataset.watch;
  if (!movieId) return;
  toggleSetItem(state.watchlist, movieId);
  localStorage.setItem("movies-world-watchlist", JSON.stringify([...state.watchlist]));
  render();
});

render();
