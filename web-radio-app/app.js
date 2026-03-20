const API_BASE = "https://de1.api.radio-browser.info/json";
const STORAGE_KEYS = {
  favorites: "signal-free-radio:favorites",
  customStations: "signal-free-radio:custom-stations",
};

const fallbackStations = [
  {
    stationuuid: "custom-demo-1",
    name: "Example Chill Stream",
    country: "Custom",
    tags: "ambient,chill,demo",
    language: "English",
    urlResolved: "",
    homepage: "",
  },
  {
    stationuuid: "custom-demo-2",
    name: "Community Jazz Placeholder",
    country: "Custom",
    tags: "jazz,demo",
    language: "English",
    urlResolved: "",
    homepage: "",
  },
];

const state = {
  stations: [],
  filteredStations: [],
  favoritesOnly: false,
  favorites: new Set(loadJson(STORAGE_KEYS.favorites, [])),
  customStations: loadJson(STORAGE_KEYS.customStations, []),
  currentStation: null,
};

const elements = {
  audio: document.querySelector("#audio-player"),
  currentTitle: document.querySelector("#current-title"),
  currentSubtitle: document.querySelector("#current-subtitle"),
  stationArt: document.querySelector("#station-art"),
  playerStatus: document.querySelector("#player-status"),
  stationGrid: document.querySelector("#station-grid"),
  searchForm: document.querySelector("#search-form"),
  searchInput: document.querySelector("#search-input"),
  countryFilter: document.querySelector("#country-filter"),
  tagFilter: document.querySelector("#tag-filter"),
  resultsSummary: document.querySelector("#results-summary"),
  favoritesFilter: document.querySelector("#favorites-filter"),
  refreshStations: document.querySelector("#refresh-stations"),
  customStreamForm: document.querySelector("#custom-stream-form"),
  customName: document.querySelector("#custom-name"),
  customUrl: document.querySelector("#custom-url"),
  customTag: document.querySelector("#custom-tag"),
  togglePlay: document.querySelector("#toggle-play"),
  volume: document.querySelector("#volume"),
  playFeatured: document.querySelector("#play-featured"),
  showFavorites: document.querySelector("#show-favorites"),
  stationCardTemplate: document.querySelector("#station-card-template"),
  moodButtons: document.querySelectorAll(".mood-pill"),
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function stationKey(station) {
  return station.stationuuid || `${station.name}:${station.urlResolved || station.url}`;
}

function normalizeStation(station) {
  return {
    stationuuid: station.stationuuid || crypto.randomUUID(),
    name: station.name?.trim() || "Untitled Station",
    country: station.country || "Unknown region",
    tags: station.tags || "mixed",
    language: station.language || "Unknown language",
    favicon: station.favicon || "",
    urlResolved: station.url_resolved || station.urlResolved || station.url || "",
    homepage: station.homepage || "",
  };
}

function getAllStations() {
  return [...state.customStations, ...state.stations];
}

function setStatus(message, isError = false) {
  elements.playerStatus.textContent = message;
  elements.playerStatus.style.color = isError ? "#fecaca" : "";
}

function updateFilters(stations) {
  const countries = [...new Set(stations.map((station) => station.country).filter(Boolean))].sort();
  const tags = [
    ...new Set(
      stations
        .flatMap((station) => station.tags.split(","))
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
    ),
  ].sort();

  fillSelect(elements.countryFilter, "All regions", countries);
  fillSelect(elements.tagFilter, "All genres", tags.map(capitalize));
}

function fillSelect(select, defaultLabel, values) {
  const currentValue = select.value;
  select.innerHTML = "";
  select.append(new Option(defaultLabel, ""));

  values.forEach((value) => {
    select.append(new Option(value, value));
  });

  if ([...select.options].some((option) => option.value === currentValue)) {
    select.value = currentValue;
  }
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function applyFilters() {
  const query = elements.searchInput.value.trim().toLowerCase();
  const selectedCountry = elements.countryFilter.value.trim().toLowerCase();
  const selectedTag = elements.tagFilter.value.trim().toLowerCase();

  const results = getAllStations().filter((station) => {
    const haystack = [station.name, station.country, station.language, station.tags]
      .join(" ")
      .toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesCountry = !selectedCountry || station.country.toLowerCase() === selectedCountry;
    const matchesTag = !selectedTag || station.tags.toLowerCase().includes(selectedTag);
    const matchesFavorite = !state.favoritesOnly || state.favorites.has(stationKey(station));

    return matchesQuery && matchesCountry && matchesTag && matchesFavorite;
  });

  state.filteredStations = results;
  renderStations(results);
}

function renderStations(stations) {
  elements.stationGrid.innerHTML = "";

  if (!stations.length) {
    const empty = document.createElement("div");
    empty.className = "panel-note";
    empty.textContent = "No stations match this search yet. Try a different keyword or add your own stream.";
    elements.stationGrid.append(empty);
  }

  stations.forEach((station, index) => {
    const fragment = elements.stationCardTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".station-card");
    const art = fragment.querySelector(".station-card__art");
    const favoriteButton = fragment.querySelector(".favorite-button");
    const meta = fragment.querySelector(".station-card__meta");
    const title = fragment.querySelector("h3");
    const tags = fragment.querySelector(".station-card__tags");
    const playButton = fragment.querySelector(".station-play");
    const siteLink = fragment.querySelector(".station-site");

    card.style.animationDelay = `${Math.min(index * 35, 300)}ms`;
    art.textContent = getInitials(station.name);
    meta.textContent = `${station.country} • ${station.language}`;
    title.textContent = station.name;
    tags.textContent = cleanTags(station.tags);

    const favorite = state.favorites.has(stationKey(station));
    favoriteButton.textContent = favorite ? "Saved" : "Save";
    favoriteButton.classList.toggle("is-favorite", favorite);
    favoriteButton.addEventListener("click", () => toggleFavorite(station));

    playButton.disabled = !station.urlResolved;
    playButton.textContent = station.currentlyPlaying ? "Playing" : "Play";
    playButton.addEventListener("click", () => playStation(station));

    if (station.homepage) {
      siteLink.href = station.homepage;
    } else {
      siteLink.removeAttribute("href");
      siteLink.setAttribute("aria-disabled", "true");
      siteLink.textContent = "No Site";
    }

    elements.stationGrid.append(fragment);
  });

  elements.resultsSummary.textContent = `${stations.length} station${stations.length === 1 ? "" : "s"} shown`;
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function cleanTags(tags) {
  const prettyTags = tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 4);

  return prettyTags.length ? prettyTags.join(" • ") : "Open format";
}

function toggleFavorite(station) {
  const key = stationKey(station);

  if (state.favorites.has(key)) {
    state.favorites.delete(key);
  } else {
    state.favorites.add(key);
  }

  saveJson(STORAGE_KEYS.favorites, [...state.favorites]);
  applyFilters();
}

async function playStation(station) {
  if (!station.urlResolved) {
    setStatus("This station does not expose a direct stream URL. Add a custom URL to play it.", true);
    return;
  }

  state.currentStation = station;
  elements.audio.src = station.urlResolved;
  elements.currentTitle.textContent = station.name;
  elements.currentSubtitle.textContent = `${station.country} • ${cleanTags(station.tags)}`;
  elements.stationArt.textContent = getInitials(station.name);

  try {
    await elements.audio.play();
    elements.togglePlay.textContent = "Pause";
    setStatus(`Streaming ${station.name}`);
  } catch (error) {
    setStatus(`Unable to start playback: ${error.message}`, true);
  }
}

function togglePlayback() {
  if (!elements.audio.src) {
    setStatus("Choose a station first.");
    return;
  }

  if (elements.audio.paused) {
    elements.audio.play().then(() => {
      elements.togglePlay.textContent = "Pause";
      setStatus(`Streaming ${state.currentStation?.name || "station"}`);
    }).catch((error) => {
      setStatus(`Playback failed: ${error.message}`, true);
    });
    return;
  }

  elements.audio.pause();
  elements.togglePlay.textContent = "Play";
  setStatus("Playback paused.");
}

async function fetchStations() {
  elements.resultsSummary.textContent = "Loading stations...";

  try {
    const response = await fetch(`${API_BASE}/stations/topclick/36?hidebroken=true`);

    if (!response.ok) {
      throw new Error(`catalog request failed with ${response.status}`);
    }

    const data = await response.json();
    state.stations = data
      .map(normalizeStation)
      .filter((station) => station.name && station.country)
      .slice(0, 36);
    updateFilters(getAllStations());
    applyFilters();
    setStatus("Live catalog loaded.");
  } catch (error) {
    state.stations = fallbackStations.map(normalizeStation);
    updateFilters(getAllStations());
    applyFilters();
    setStatus(
      `Loaded fallback stations because the public catalog was unavailable: ${error.message}`,
      true
    );
  }
}

async function searchStations() {
  const query = elements.searchInput.value.trim();

  if (!query) {
    applyFilters();
    return;
  }

  elements.resultsSummary.textContent = "Searching...";

  try {
    const response = await fetch(
      `${API_BASE}/stations/search?hidebroken=true&limit=30&name=${encodeURIComponent(query)}`
    );

    if (!response.ok) {
      throw new Error(`search failed with ${response.status}`);
    }

    const data = await response.json();
    state.stations = data.map(normalizeStation);
    updateFilters(getAllStations());
    applyFilters();
  } catch {
    applyFilters();
  }
}

function saveCustomStation(event) {
  event.preventDefault();

  const station = normalizeStation({
    stationuuid: crypto.randomUUID(),
    name: elements.customName.value,
    country: "Custom",
    tags: elements.customTag.value || "custom",
    language: "User added",
    urlResolved: elements.customUrl.value,
    homepage: elements.customUrl.value,
  });

  state.customStations = [station, ...state.customStations];
  saveJson(STORAGE_KEYS.customStations, state.customStations);
  updateFilters(getAllStations());
  applyFilters();
  elements.customStreamForm.reset();
  setStatus(`Saved ${station.name}.`);
}

function bindEvents() {
  elements.searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    searchStations();
  });
  elements.countryFilter.addEventListener("change", applyFilters);
  elements.tagFilter.addEventListener("change", applyFilters);
  elements.refreshStations.addEventListener("click", fetchStations);
  elements.favoritesFilter.addEventListener("click", () => {
    state.favoritesOnly = !state.favoritesOnly;
    elements.favoritesFilter.textContent = state.favoritesOnly ? "Showing Favorites" : "Favorites Only";
    applyFilters();
  });
  elements.customStreamForm.addEventListener("submit", saveCustomStation);
  elements.togglePlay.addEventListener("click", togglePlayback);
  elements.volume.addEventListener("input", () => {
    elements.audio.volume = Number(elements.volume.value);
  });
  elements.playFeatured.addEventListener("click", () => {
    const featured = getAllStations().find((station) => station.urlResolved);
    if (featured) {
      playStation(featured);
    } else {
      setStatus("No playable station is available yet. Add a custom stream URL.");
    }
  });
  elements.showFavorites.addEventListener("click", () => {
    state.favoritesOnly = true;
    elements.favoritesFilter.textContent = "Showing Favorites";
    applyFilters();
  });
  elements.moodButtons.forEach((button) => {
    button.addEventListener("click", () => {
      elements.tagFilter.value = capitalize(button.dataset.tag);
      applyFilters();
    });
  });
  elements.audio.addEventListener("error", () => {
    setStatus("The stream could not be played in this browser. Try another source URL.", true);
  });
  elements.audio.addEventListener("playing", () => {
    elements.togglePlay.textContent = "Pause";
  });
  elements.audio.addEventListener("pause", () => {
    elements.togglePlay.textContent = "Play";
  });
}

async function init() {
  bindEvents();
  elements.audio.volume = Number(elements.volume.value);
  updateFilters(getAllStations());
  applyFilters();
  await fetchStations();
}

init();
