import History from "../models/historyModel.js";
import Event from "../models/eventModel.js";

// Helper to convert string to consistent number hash seed
const getStringHash = (str) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
};

// Track a song play
export const trackPlay = async (req, res) => {
  try {
    const { userId, trackId, trackName, artistName, genre, mood, durationMs } = req.body;

    if (!userId || !trackId || !trackName) {
      return res.status(400).json({ success: false, message: "Missing required tracking data" });
    }

    const newPlay = new History({
      userId,
      trackId,
      trackName,
      artistName: artistName || "Unknown Artist",
      genre: genre || "Lofi",
      mood: mood || "relax",
      durationMs: durationMs || 180000,
    });

    const savedPlay = await newPlay.save();
    console.log(`🎵 [Analytics] Logged track play: "${trackName}" by "${artistName}" (User: ${userId})`);
    res.status(201).json({ success: true, play: savedPlay });
  } catch (error) {
    console.error("[AnalyticsController trackPlay Error]", error);
    res.status(500).json({ success: false, message: "Failed to record tracking event", error: error.message });
  }
};

// Get computed Weekly Wrapped stats
export const getAnalytics = async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ success: false, message: "UserId is required" });
    }

    // 1. Fetch user's actual play history
    const actualPlays = await History.find({ userId }).sort({ listenedAt: -1 });

    // 2. Fetch user's actual calendar events
    const actualEvents = await Event.find({ userId });

    // --- Dynamic calculations strictly from actual user data ---
    
    // Sum minutes listened based on actual durationMs (defaulting to 3 minutes/180000ms if not present)
    const totalMins = actualPlays.reduce((sum, play) => sum + Math.round((play.durationMs || 180000) / 60000), 0);
    const totalTracks = actualPlays.length;

    // Calculate active days with listening history
    const uniqueDays = new Set(actualPlays.map(play => new Date(play.listenedAt).toLocaleDateString()));
    const activeDays = uniqueDays.size;

    // Daily breakdown for the current week (Mon-Sun in minutes)
    const dailyMinutes = [0, 0, 0, 0, 0, 0, 0];
    actualPlays.forEach((play) => {
      const playDay = new Date(play.listenedAt).getDay(); // 0 = Sun, 1 = Mon ...
      const arrayIndex = playDay === 0 ? 6 : playDay - 1; // Map Sun to index 6, Mon to 0 ...
      dailyMinutes[arrayIndex] += Math.round((play.durationMs || 180000) / 60000);
    });

    const daysLabel = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const dailyListening = daysLabel.map((day, idx) => ({
      day,
      minutes: dailyMinutes[idx],
    }));

    // Aggregate Genres
    const genreCounts = {};
    actualPlays.forEach((play) => {
      const gName = play.genre || "Lofi Beats";
      const formattedGenre = gName.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
      genreCounts[formattedGenre] = (genreCounts[formattedGenre] || 0) + 1;
    });

    const sortedGenres = Object.keys(genreCounts)
      .map((name) => ({ name, count: genreCounts[name] }))
      .sort((a, b) => b.count - a.count);

    const favoriteGenre = sortedGenres[0]?.name || "Lofi Beats";

    // Aggregate Moods
    const moodCounts = {
      relax: 0,
      study: 0,
      workout: 0,
      morning: 0,
    };
    actualPlays.forEach((play) => {
      const mName = (play.mood || "relax").toLowerCase();
      if (moodCounts[mName] !== undefined) {
        moodCounts[mName] += 1;
      } else {
        moodCounts[mName] = (moodCounts[mName] || 0) + 1;
      }
    });

    const mappedMoodLabels = {
      relax: "Relaxed 🍃",
      study: "Focused 📚",
      workout: "Energetic ⚡",
      morning: "Fresh Start 🌅",
    };
    const sortedMoods = Object.keys(moodCounts)
      .map((key) => ({ key, name: mappedMoodLabels[key] || key, count: moodCounts[key] }))
      .sort((a, b) => b.count - a.count);

    const mostActiveMood = sortedMoods[0]?.count > 0 ? sortedMoods[0]?.name : "Relaxed 🍃";

    // Aggregate Artists
    const artistCounts = {};
    actualPlays.forEach((play) => {
      const aName = play.artistName || "Unknown Artist";
      artistCounts[aName] = (artistCounts[aName] || 0) + 1;
    });

    const defaultArtistImages = [
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&h=150&fit=crop",
      "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=150&h=150&fit=crop",
      "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=150&h=150&fit=crop",
      "https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=150&h=150&fit=crop",
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=150&h=150&fit=crop"
    ];

    const sortedArtists = Object.keys(artistCounts)
      .map((name, idx) => ({
        name,
        count: artistCounts[name],
        image: defaultArtistImages[idx % defaultArtistImages.length]
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topArtist = sortedArtists[0] || { name: "None Yet", image: defaultArtistImages[0] };

    // Calculate Productivity Trend (Weekly intervals over last 4 weeks)
    const now = new Date();
    const getWeekRange = (weeksAgo) => {
      const end = new Date(now.getTime() - weeksAgo * 7 * 24 * 60 * 60 * 1000);
      const start = new Date(now.getTime() - (weeksAgo + 1) * 7 * 24 * 60 * 60 * 1000);
      return { start, end };
    };

    const productivityTrend = [];
    for (let i = 3; i >= 0; i--) {
      const { start, end } = getWeekRange(i);

      // Filter plays in this window
      const weekPlays = actualPlays.filter(play => {
        const d = new Date(play.listenedAt);
        return d >= start && d < end;
      });

      // Filter events in this window (based on date or createdAt)
      const weekEvents = actualEvents.filter(event => {
        const d = new Date(event.completedAt || event.date || event.createdAt);
        return d >= start && d < end;
      });

      // Focus listening is study & relax plays combined in hours
      const focusMins = weekPlays
        .filter(play => ["study", "relax"].includes((play.mood || "").toLowerCase()))
        .reduce((sum, play) => sum + Math.round((play.durationMs || 180000) / 60000), 0);
      
      const focusHours = Math.round((focusMins / 60) * 10) / 10;
      const completedTasks = weekEvents.length;

      const label = i === 0 ? "Week 4 (Current)" : `Week ${4 - i}`;
      productivityTrend.push({
        week: label,
        completedTasks,
        focusHours
      });
    }

    // Graceful fallbacks for charts rendering if actual data has 0 length
    if (sortedGenres.length === 0) {
      sortedGenres.push(
        { name: "Lofi Beats", count: 0 },
        { name: "Indie Pop", count: 0 },
        { name: "Bollywood", count: 0 }
      );
    }
    if (sortedArtists.length === 0) {
      sortedArtists.push({ name: "No Artists Yet", count: 0, image: defaultArtistImages[0] });
    }

    res.status(200).json({
      success: true,
      stats: {
        totalMinutes: totalMins,
        tracksPlayed: totalTracks,
        activeDays,
        favoriteGenre,
        mostActiveMood,
        topArtistName: topArtist.name,
        topArtistImage: topArtist.image,
        totalEvents: actualEvents.length,
      },
      charts: {
        dailyListening,
        genres: sortedGenres.slice(0, 5),
        moods: sortedMoods,
        topArtists: sortedArtists,
        productivityTrend,
      },
    });
  } catch (error) {
    console.error("[AnalyticsController getAnalytics Error]", error);
    res.status(500).json({ success: false, message: "Failed to load statistics", error: error.message });
  }
};
