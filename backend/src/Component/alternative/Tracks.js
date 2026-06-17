// components/alternative/Tracks.js
import dotenv from "dotenv";
dotenv.config();

const AUDIODB_KEY = process.env.ALTERNATIVE_AUDIODB_KEY || "2";
const USER_AGENT = process.env.MUSIC_USER_AGENT || "TimeToListen/1.0.0 (contact@timetolisten.example.com)";

export async function searchTracks(query) {
  if (!query || query.trim() === "") return [];

  console.log(`[Alternative Music API] Searching tracks for query: ${query}`);

  // 1. Try MusicBrainz first for general track search (queries 'recordings')
  try {
    const musicbrainzUrl = `https://musicbrainz.org/ws/2/recording?query=recording:${encodeURIComponent(query)}&fmt=json`;
    const response = await fetch(musicbrainzUrl, {
      headers: {
        "User-Agent": USER_AGENT
      }
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.recordings && data.recordings.length > 0) {
        return data.recordings.map((rec) => {
          const artistName = rec["artist-credit"] ? rec["artist-credit"].map(a => a.name).join(", ") : "Unknown Artist";
          const firstRelease = rec.releases && rec.releases.length > 0 ? rec.releases[0] : null;
          const albumName = firstRelease ? firstRelease.title : "Unknown Album";
          const releaseId = firstRelease ? firstRelease.id : null;
          
          return {
            name: rec.title,
            artist: artistName,
            url: `https://musicbrainz.org/recording/${rec.id}`,
            preview: null, // Free APIs do not host audio stream previews
            album: albumName,
            image: releaseId ? `https://coverartarchive.org/release/${releaseId}/front-250` : ""
          };
        }).slice(0, 10);
      }
    }
  } catch (error) {
    console.error("[Alternative Music API] MusicBrainz Track Search failed:", error.message);
  }

  // 2. Fallback to TheAudioDB top10 tracks if query is artist name
  try {
    const audiodbUrl = `https://www.theaudiodb.com/api/v1/json/${AUDIODB_KEY}/track-top10.php?s=${encodeURIComponent(query)}`;
    const response = await fetch(audiodbUrl);

    if (response.ok) {
      const data = await response.json();
      if (data && data.track && data.track.length > 0) {
        return data.track.map((t) => ({
          name: t.strTrack,
          artist: t.strArtist,
          url: t.strMusicVID || `https://www.theaudiodb.com/track/${t.idTrack}`,
          preview: null,
          album: t.strAlbum,
          image: t.strTrackThumb || ""
        })).slice(0, 10);
      }
    }
  } catch (error) {
    console.error("[Alternative Music API] TheAudioDB Track Search fallback failed:", error.message);
  }

  return [];
}
