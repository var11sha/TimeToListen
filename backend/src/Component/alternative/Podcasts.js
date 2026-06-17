// components/alternative/Podcasts.js

export async function searchPodcasts(query) {
  if (!query || query.trim() === "") return [];

  console.log(`[Alternative Music API] Searching podcasts for query: ${query}`);

  try {
    const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=podcast&limit=10`;
    const response = await fetch(itunesUrl);

    if (response.ok) {
      const data = await response.json();
      if (data && data.results && data.results.length > 0) {
        return data.results.map((podcast) => ({
          id: podcast.trackId ? podcast.trackId.toString() : `itunes-${Math.random()}`,
          name: podcast.collectionName || "Unnamed Podcast",
          image: podcast.artworkUrl600 || podcast.artworkUrl100 || "",
          description: podcast.primaryGenreName ? `Genre: ${podcast.primaryGenreName}` : "No description available",
          publisher: podcast.artistName || "Unknown Publisher",
          totalEpisodes: podcast.trackCount || 0,
          url: podcast.collectionViewUrl || "https://podcasts.apple.com"
        }));
      }
    }
  } catch (error) {
    console.error("[Alternative Music API] iTunes Podcast Search failed:", error.message);
  }

  return [];
}
