// components/alternative/Artists.js
import dotenv from "dotenv";
dotenv.config();

const AUDIODB_KEY = process.env.ALTERNATIVE_AUDIODB_KEY || "2";
const USER_AGENT = process.env.MUSIC_USER_AGENT || "TimeToListen/1.0.0 (contact@timetolisten.example.com)";

export async function searchArtists(query) {
  if (!query || query.trim() === "") return [];

  console.log(`[Alternative Music API] Searching artists for query: ${query}`);

  try {
    // 1. Try TheAudioDB first for rich media (artist thumbs, etc.)
    const audiodbUrl = `https://www.theaudiodb.com/api/v1/json/${AUDIODB_KEY}/search.php?s=${encodeURIComponent(query)}`;
    const response = await fetch(audiodbUrl);
    
    if (response.ok) {
      const data = await response.json();
      if (data && data.artists && data.artists.length > 0) {
        return data.artists.map((artist) => ({
          id: artist.idArtist || artist.strMusicBrainzID || `audiodb-${artist.idArtist}`,
          name: artist.strArtist,
          image: artist.strArtistThumb || artist.strArtistFanart || "",
          followers: parseInt(artist.intMembers, 10) || 0,
          genres: artist.strGenre ? [artist.strGenre] : [],
          popularity: 80, // Default baseline for matched artist
          url: artist.strArtistWebsite || `https://www.theaudiodb.com/artist/${artist.idArtist}`
        })).slice(0, 10);
      }
    }
  } catch (error) {
    console.error("[Alternative Music API] TheAudioDB Artist Search failed:", error.message);
  }

  // 2. Fallback to MusicBrainz if TheAudioDB is empty or fails
  try {
    const musicbrainzUrl = `https://musicbrainz.org/ws/2/artist?query=artist:${encodeURIComponent(query)}&fmt=json`;
    const response = await fetch(musicbrainzUrl, {
      headers: {
        "User-Agent": USER_AGENT
      }
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.artists && data.artists.length > 0) {
        return data.artists.map((artist) => ({
          id: artist.id,
          name: artist.name,
          image: "", // MusicBrainz doesn't directly host artist images
          followers: 0,
          genres: artist.tags ? artist.tags.map(t => t.name) : [],
          popularity: artist.score || 50,
          url: `https://musicbrainz.org/artist/${artist.id}`
        })).slice(0, 10);
      }
    }
  } catch (error) {
    console.error("[Alternative Music API] MusicBrainz Artist Search failed:", error.message);
  }

  return [];
}
