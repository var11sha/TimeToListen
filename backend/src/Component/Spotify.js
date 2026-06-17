// components/spotify.js
import * as spotifyPlaylist from "./spotify/Playlist.js";
import * as spotifyTracks from "./spotify/Tracks.js";
import * as spotifyAlbums from "./spotify/Albums.js";
import * as spotifyArtists from "./spotify/Artists.js";
import * as spotifyPodcasts from "./spotify/Podcasts.js";

import * as altPlaylist from "./alternative/Playlist.js";
import * as altTracks from "./alternative/Tracks.js";
import * as altAlbums from "./alternative/Albums.js";
import * as altArtists from "./alternative/Artists.js";
import * as altPodcasts from "./alternative/Podcasts.js";

import dotenv from "dotenv";
dotenv.config();

const isAlt = process.env.MUSIC_API_PROVIDER === "alternative";
if (isAlt) {
  console.log("ℹ️ [Music Service] Loading Free Alternative Providers (TheAudioDB, MusicBrainz & iTunes)");
} else {
  console.log("ℹ️ [Music Service] Loading Spotify Web API Provider");
}

const searchPlaylists = isAlt ? altPlaylist.searchPlaylists : spotifyPlaylist.searchPlaylists;
const getSinglePlaylistData = isAlt ? altPlaylist.getSinglePlaylistData : spotifyPlaylist.getSinglePlaylistData;
const searchTracks = isAlt ? altTracks.searchTracks : spotifyTracks.searchTracks;
const searchAlbums = isAlt ? altAlbums.searchAlbums : spotifyAlbums.searchAlbums;
const searchArtists = isAlt ? altArtists.searchArtists : spotifyArtists.searchArtists;
const searchPodcasts = isAlt ? altPodcasts.searchPodcasts : spotifyPodcasts.searchPodcasts;


// Mood to keyword mapping
const moodKeywords = {
  morning: "energetic",
  night: "chill",
  study: "focus",
  workout: "pump",
  relax: "lofi chill",
};

export const getTracks = async (mood) => {
  const query = moodKeywords[mood] || "popular hits";
  return await searchTracks(query);
};

export const getPlaylist = async (mood) => {
  const query = moodKeywords[mood] || "popular hits";
  console.log(`[Spotify] Searching playlists for mood: ${mood} with query: ${query}`);
  return await searchPlaylists(query);
};

export const getAlbums = async (mood) => {
  const query = moodKeywords[mood] || "popular";
  console.log(`[Spotify] Searching albums for mood: ${mood} with query: ${query}`);
  return await searchAlbums(query);
};

export const getArtists = async (mood) => {
  const query = moodKeywords[mood] || "popular";
  console.log(`[Spotify] Searching artists for mood: ${mood} with query: ${query}`);
  return await searchArtists(query);
};

export const getPodcasts = async (mood) => {
  // For podcasts, we use more general terms
  const podcastKeywords = {
    morning: "motivation",
    night: "relaxation",
    study: "educational",
    workout: "fitness",
    relax: "meditation",
  };
  const query = podcastKeywords[mood] || "popular";
  console.log(`[Spotify] Searching podcasts for mood: ${mood} with query: ${query}`);
  return await searchPodcasts(query);
};

export const getPlaylistById = async (playlistId) => {
  console.log(`[Spotify] Fetching playlist by ID: ${playlistId}`);
  return await getSinglePlaylistData(playlistId);
};