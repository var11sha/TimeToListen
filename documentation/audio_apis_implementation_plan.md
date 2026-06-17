# Integration Plan: Free Alternative Music APIs (TheAudioDB, MusicBrainz & iTunes)

This document outlines the architecture, data mapping, and implementation process for integrating free alternative music metadata APIs into **TimeToListen**. The goal is to provide a fully modular, zero-cost alternative to Spotify APIs without removing the existing Spotify codebase.

---

## 1. Selected Free APIs & Key Features

Since Spotify restricted its API access, we will use a combination of three robust, 100% free music and audio metadata services:

### A. TheAudioDB (v1)
*   **Purpose**: High-quality artist bios, album artwork, tracklists, and popularity metrics.
*   **Base URL**: `https://www.theaudiodb.com/api/v1/json/{APIKEY}/`
*   **Authentication**: Simple API key in URL path. Default free key is `2` (rate-limited, good for development).
*   **Pros**: Excellent rich media (thumbnails, banners, fanart), straightforward endpoints.
*   **Restrictions**: Rate limit of **30 requests per minute** (free tier).

### B. MusicBrainz (ws/2)
*   **Purpose**: Core encyclopedic metadata for artists, tracks (recordings), and albums (release groups).
*   **Base URL**: `https://musicbrainz.org/ws/2/`
*   **Authentication**: None required, but **requires** a custom `User-Agent` header to prevent blocking.
*   **Pros**: Community-run, massive coverage, open data.
*   **Restrictions**: Rate limit of **1 request per second** per IP. Does not directly host artist images (relies on Wikidata or Cover Art Archive for release art).

### C. iTunes Search API (Bonus/Optimized)
*   **Purpose**: Fulfilling the **Podcasts** search functionality (not supported by MusicBrainz or TheAudioDB).
*   **Base URL**: `https://itunes.apple.com/search`
*   **Authentication**: None. Completely free, no registration required.
*   **Pros**: Instant, robust search for open podcasts, returning images, publishers, and feed links.
*   **Restrictions**: Rate limit of ~60 requests per minute per IP.

---

## 2. Modular Architecture Design

To keep the implementation modular, maintainable, and completely transparent to the frontend, we propose a **Provider Pattern**. 

A new environment variable `MUSIC_API_PROVIDER` will be introduced in the backend configuration (`.env`):
```env
# Options: spotify | alternative
MUSIC_API_PROVIDER=alternative
ALTERNATIVE_AUDIODB_KEY=2
MUSIC_USER_AGENT=TimeToListen/1.0.0 (contact@timetolisten.example.com)
```

### Component Structure
We will create a new sibling folder inside `src/Component` called `alternative/` to contain all the custom fetchers, mirroring the Spotify structure:

```
src/Component/
├── Spotify.js (Acts as orchestrator/switchboard)
├── alternative/
│   ├── Token.js (No-op or rate-limiter tracker)
│   ├── Artists.js (TheAudioDB/MusicBrainz wrapper)
│   ├── Albums.js (TheAudioDB/MusicBrainz wrapper)
│   ├── Tracks.js (TheAudioDB wrapper)
│   ├── Playlist.js (Virtual/Dynamic playlist generator)
│   └── Podcasts.js (iTunes API wrapper)
```

### Switched Orchestration in `Spotify.js`
`Spotify.js` will act as a controller selector:

```javascript
import * as spotifyProvider from "./spotify/index.js"; // Existing
import * as alternativeProvider from "./alternative/index.js"; // New alternative provider

const provider = process.env.MUSIC_API_PROVIDER === "alternative" ? alternativeProvider : spotifyProvider;

export const getTracks = async (mood) => provider.getTracks(mood);
export const getPlaylist = async (mood) => provider.getPlaylist(mood);
export const getAlbums = async (mood) => provider.getAlbums(mood);
export const getArtists = async (mood) => provider.getArtists(mood);
export const getPodcasts = async (mood) => provider.getPodcasts(mood);
export const getPlaylistById = async (playlistId) => provider.getPlaylistById(playlistId);
```

---

## 3. Detailed Data Mapping

To ensure compatibility with the existing frontend, the alternative providers will map raw response data to match Spotify's exact output formats.

### I. Artists Data Mapping
*   **Alternative Source**: TheAudioDB `search.php?s={artistName}` falling back to MusicBrainz `/artist?query={artistName}`.
*   **Schema Map**:
    | Spotify Field | Source API | Path / Logic |
    | :--- | :--- | :--- |
    | `id` | TheAudioDB / MusicBrainz | `idArtist` or `id` (MBID) |
    | `name` | TheAudioDB / MusicBrainz | `strArtist` or `name` |
    | `image` | TheAudioDB | `strArtistThumb` or `strArtistFanart` |
    | `followers` | TheAudioDB | `strArtist` members count or popularity index |
    | `genres` | TheAudioDB | `strGenre` (split into array) |
    | `popularity` | TheAudioDB | `intPopularity` (scaled to 100) |
    | `url` | TheAudioDB | `strArtistWebsite` or official link |

### II. Albums Data Mapping
*   **Alternative Source**: TheAudioDB `searchalbum.php?s={artistName}` or MusicBrainz `/release-group?query={query}`.
*   **Schema Map**:
    | Spotify Field | Source API | Path / Logic |
    | :--- | :--- | :--- |
    | `id` | TheAudioDB / MusicBrainz | `idAlbum` or `id` (MBID) |
    | `name` | TheAudioDB / MusicBrainz | `strAlbum` or `title` |
    | `image` | TheAudioDB | `strAlbumThumb` or Cover Art Archive URL |
    | `artist` | TheAudioDB / MusicBrainz | `strArtist` or `artist-credit[0].name` |
    | `releaseDate`| TheAudioDB / MusicBrainz | `intYearReleased` or `first-release-date` |
    | `totalTracks`| TheAudioDB | Simulated or actual count from album tracklist |
    | `url` | TheAudioDB | Official album page link |
    | `albumType`  | MusicBrainz / Constant | `release-group.primary-type` or "album" |

### III. Tracks Data Mapping
*   **Alternative Source**: TheAudioDB `searchtrack.php?s={artist}&t={track}` or MusicBrainz `/recording?query={query}`.
*   **Schema Map**:
    | Spotify Field | Source API | Path / Logic |
    | :--- | :--- | :--- |
    | `name` | TheAudioDB / MusicBrainz | `strTrack` or `title` |
    | `artist` | TheAudioDB / MusicBrainz | `strArtist` or `artist-credit[0].name` |
    | `url` | TheAudioDB | YouTube music video URL `strMusicVID` or generic details page |
    | `preview` | None / Custom | Free audio stream placeholder or `null` |
    | `album` | TheAudioDB / MusicBrainz | `strAlbum` or `releases[0].title` |
    | `image` | TheAudioDB | `strTrackThumb` or artist thumbnail |

### IV. Playlists Data Mapping (Virtual Playlists)
*   **Alternative Source**: Synthesized locally inside `Playlist.js` by querying high-rated/trending tracks in the requested mood from TheAudioDB.
*   **Mechanism**:
    1.  Mood keywords (e.g., `morning: "energetic"`, `night: "chill"`) are used to search for tracks via TheAudioDB.
    2.  The backend groups these tracks into a virtual playlist JSON payload.
    3.  `getSinglePlaylistData(id)` will dynamically generate or pull cached items for that mood, completely matching the Spotify response payload.

### V. Podcasts Data Mapping
*   **Alternative Source**: iTunes Search API `search?term={query}&media=podcast`
*   **Schema Map**:
    | Spotify Field | Source API | Path / Logic |
    | :--- | :--- | :--- |
    | `id` | iTunes | `trackId` |
    | `name` | iTunes | `collectionName` (Podcast Title) |
    | `image` | iTunes | `artworkUrl600` |
    | `description` | iTunes | `primaryGenreName` (e.g., "Educational") |
    | `publisher` | iTunes | `artistName` |
    | `totalEpisodes`| iTunes | `trackCount` |
    | `url` | iTunes | `collectionViewUrl` |

---

## 4. Key Restrictions & Mitigations

1.  **Rate Limiting**:
    *   *Restriction*: MusicBrainz limits to 1 req/sec; TheAudioDB free tier limits to 30 req/min.
    *   *Mitigation*: Implement simple memory caching (e.g., node-cache) to store search results for up to 12 hours. This drastically reduces outgoing API hits and increases response times.
2.  **No Previews**:
    *   *Restriction*: Unlike Spotify's premium audio preview URLs, free metadata APIs do not host 30-second mp3 stream snippets.
    *   *Mitigation*: Return `null` or integrate a fallback to YouTube/Vimeo embed links (sourced via TheAudioDB `strMusicVID`).
3.  **No Native Playlists**:
    *   *Restriction*: Open APIs don't support social user playlists.
    *   *Mitigation*: Generate dynamic mood-based playlists on-the-fly using trending tracks.

---

## 5. Summary of Required Codebase Changes

*   **`backend/.env`**: Add `MUSIC_API_PROVIDER`, `ALTERNATIVE_AUDIODB_KEY`, and `MUSIC_USER_AGENT`.
*   **`backend/src/Component/Spotify.js`**: Update imports to conditionally load from `./spotify/` or `./alternative/`.
*   **`backend/src/Component/alternative/`**:
    *   `Token.js`: Placeholder/stub.
    *   `Artists.js`, `Albums.js`, `Tracks.js`, `Playlist.js`: Implement fetch operations with native `fetch` or `axios`, using headers configured with the `User-Agent`.
    *   `Podcasts.js`: Connect to `itunes.apple.com` search endpoint.

---
*Prepared for TimeToListen Project Team.*
