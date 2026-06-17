// components/alternative/Playlist.js
import { searchTracks } from "./Tracks.js";

// Curated Virtual Playlist details based on mood/query
const fallbackPlaylists = [
  {
    id: "playlist-morning",
    name: "Morning Energy Mix",
    description: "Start your day with high-tempo motivational tracks.",
    owner: "TimeToListen Curated",
    mood: "morning",
    image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500"
  },
  {
    id: "playlist-night",
    name: "Chill Late Night",
    description: "Relaxing, ambient lofi tracks for nighttime unwinding.",
    owner: "TimeToListen Curated",
    mood: "night",
    image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500"
  },
  {
    id: "playlist-study",
    name: "Deep Focus Study",
    description: "Enhance your concentration with relaxing background study tracks.",
    owner: "TimeToListen Curated",
    mood: "study",
    image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=500"
  },
  {
    id: "playlist-workout",
    name: "Hyper Workout Pump",
    description: "Get moving with heavy beats and ultra-energetic music.",
    owner: "TimeToListen Curated",
    mood: "workout",
    image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=500"
  },
  {
    id: "playlist-relax",
    name: "Lofi Chill & Relax",
    description: "Perfect tunes to wind down, read, or meditate.",
    owner: "TimeToListen Curated",
    mood: "relax",
    image: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=500"
  }
];

export async function searchPlaylists(query) {
  console.log(`[Alternative Music API] Searching playlists for query: ${query}`);

  // Return matched curated playlists or synthesize a custom playlist
  const matched = fallbackPlaylists.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.description.toLowerCase().includes(query.toLowerCase()) ||
      p.mood.toLowerCase() === query.toLowerCase()
  );

  if (matched.length > 0) {
    return matched.map((p) => ({
      id: p.id,
      name: p.name,
      image: p.image,
      description: p.description,
      url: `https://musicbrainz.org/search?query=${encodeURIComponent(query)}&type=release`,
      owner: p.owner
    }));
  }

  // Synthesize a dynamic playlist for any other custom keyword
  return [
    {
      id: `playlist-custom-${query.replace(/\s+/g, "-").toLowerCase()}`,
      name: `${query.charAt(0).toUpperCase() + query.slice(1)} Essentials`,
      image: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=500",
      description: `Curated selection of top tracks matching '${query}'.`,
      url: `https://musicbrainz.org/search?query=${encodeURIComponent(query)}&type=release`,
      owner: "TimeToListen Curated"
    }
  ];
}

export async function getSinglePlaylistData(playlistId) {
  console.log(`[Alternative Music API] Fetching playlist details for ID: ${playlistId}`);

  // 1. Determine mood/keyword from the playlistId
  let mood = "popular hits";
  let playlistInfo = fallbackPlaylists.find((p) => p.id === playlistId);

  if (playlistInfo) {
    mood = playlistInfo.mood;
  } else if (playlistId.startsWith("playlist-custom-")) {
    mood = playlistId.replace("playlist-custom-", "").replace(/-/g, " ");
    playlistInfo = {
      id: playlistId,
      name: `${mood.charAt(0).toUpperCase() + mood.slice(1)} Essentials`,
      description: `Curated selection of top tracks matching '${mood}'.`,
      owner: "TimeToListen Curated",
      image: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=500"
    };
  } else {
    playlistInfo = fallbackPlaylists[0]; // Default fallback
  }

  // 2. Fetch tracks dynamically matching the playlist name or mood/keyword
  const searchQuery = playlistInfo ? playlistInfo.name : mood;
  const tracks = await searchTracks(searchQuery);

  // 3. Format to match original Spotify Playlist schema
  return {
    id: playlistInfo.id,
    name: playlistInfo.name,
    description: playlistInfo.description,
    owner: playlistInfo.owner,
    image: playlistInfo.image,
    url: `https://musicbrainz.org/search?query=${encodeURIComponent(mood)}&type=release`,
    totalTracks: tracks.length,
    tracks: tracks.map((track, index) => ({
      id: `alt-track-${index}-${playlistInfo.id}`,
      name: track.name,
      artist: track.artist,
      album: track.album,
      preview: track.preview,
      image: track.image || playlistInfo.image,
      url: track.url
    }))
  };
}
