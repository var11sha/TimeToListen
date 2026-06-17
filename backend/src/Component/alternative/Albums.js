// components/alternative/Albums.js
import dotenv from "dotenv";
dotenv.config();

const AUDIODB_KEY = process.env.ALTERNATIVE_AUDIODB_KEY || "2";
const USER_AGENT = process.env.MUSIC_USER_AGENT || "TimeToListen/1.0.0 (contact@timetolisten.example.com)";

export async function searchAlbums(query) {
  if (!query || query.trim() === "") return [];

  console.log(`[Alternative Music API] Searching albums for query: ${query}`);

  // 1. Try MusicBrainz search first since it supports direct general album name queries
  try {
    const musicbrainzUrl = `https://musicbrainz.org/ws/2/release-group?query=releasegroup:${encodeURIComponent(query)}&fmt=json`;
    const response = await fetch(musicbrainzUrl, {
      headers: {
        "User-Agent": USER_AGENT
      }
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data["release-groups"] && data["release-groups"].length > 0) {
        return data["release-groups"].map((rg) => {
          const artistName = rg["artist-credit"] ? rg["artist-credit"].map(a => a.name).join(", ") : "Unknown Artist";
          return {
            id: rg.id,
            name: rg.title,
            // Direct Cover Art Archive redirect URL for 250px thumbnail
            image: `https://coverartarchive.org/release-group/${rg.id}/front-250`,
            artist: artistName,
            releaseDate: rg["first-release-date"] || "Unknown",
            totalTracks: 10, // General placeholder
            url: `https://musicbrainz.org/release-group/${rg.id}`,
            albumType: rg["primary-type"] ? rg["primary-type"].toLowerCase() : "album"
          };
        }).slice(0, 10);
      }
    }
  } catch (error) {
    console.error("[Alternative Music API] MusicBrainz Album Search failed:", error.message);
  }

  // 2. Fallback to TheAudioDB by assuming the query is the artist's name
  try {
    const audiodbUrl = `https://www.theaudiodb.com/api/v1/json/${AUDIODB_KEY}/searchalbum.php?s=${encodeURIComponent(query)}`;
    const response = await fetch(audiodbUrl);

    if (response.ok) {
      const data = await response.json();
      if (data && data.album && data.album.length > 0) {
        return data.album.map((alb) => ({
          id: alb.idAlbum || `audiodb-${alb.idAlbum}`,
          name: alb.strAlbum,
          image: alb.strAlbumThumb || "",
          artist: alb.strArtist,
          releaseDate: alb.intYearReleased || "Unknown",
          totalTracks: 12,
          url: `https://www.theaudiodb.com/album/${alb.idAlbum}`,
          albumType: alb.strReleaseFormat ? alb.strReleaseFormat.toLowerCase() : "album"
        })).slice(0, 10);
      }
    }
  } catch (error) {
    console.error("[Alternative Music API] TheAudioDB Album Search fallback failed:", error.message);
  }

  return [];
}
