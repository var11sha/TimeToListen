// src/pages/Playlist.jsx
import React, { useEffect, useState, useRef } from "react";
import { Container, Row, Col, Card, Spinner, Badge, Tabs, Tab, Button, Modal, ListGroup } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import PlaylistCard from "./Components/playlistCard.js";
import MoodFilter from "./Components/moodFilter.js";
import { getUserEvents } from "../api/eventApi";
import ThemeToggle from "../components/ThemeToggle";
import { useTheme } from "../context/ThemeContext";
import AIAgent from "../components/AIAgent";
import "../css/playlist.css";

const Playlist = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [playlists, setPlaylists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [artists, setArtists] = useState([]);
  const [podcasts, setPodcasts] = useState([]);
  const [mood, setMood] = useState("relax");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("playlists");
  const [weather, setWeather] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [detectedMood, setDetectedMood] = useState("relax");
  const [user, setUser] = useState(null);

  // --- Music Player States ---
  const [currentTrackList, setCurrentTrackList] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [activeTrack, setActiveTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTimeStr, setCurrentTimeStr] = useState("0:00");
  const [durationStr, setDurationStr] = useState("0:00");
  const [volume, setVolume] = useState(0.5);

  const audioRef = useRef(null);

  // --- Detail Modal States ---
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalTracks, setModalTracks] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  const openItemDetails = async (item, type) => {
    setSelectedItem({ ...item, type });
    setShowModal(true);
    setModalLoading(true);
    setModalTracks([]);

    try {
      if (type === 'playlist') {
        const res = await fetch(`http://localhost:5000/api/spotify/playlist/${item.id}`);
        const data = await res.json();
        
        if (data && data.tracks && data.tracks.length > 0) {
          const mappedTracks = data.tracks.map((t, idx) => {
            if (!t.preview) {
              const pool = getAudioTracksForMood(mood, item.name, item.image, item.url);
              t.preview = pool[idx % pool.length].preview;
            }
            return t;
          });
          setModalTracks(mappedTracks);
        } else {
          const virtualTracks = getAudioTracksForMood(mood, item.name, item.image, item.url);
          setModalTracks(virtualTracks);
        }
      } else if (type === 'album') {
        const albumTracks = getAudioTracksForMood(mood, item.name, item.image, item.url).map(t => ({
          ...t,
          artist: item.artist || t.artist
        }));
        setModalTracks(albumTracks);
      } else if (type === 'artist') {
        const artistTracks = getAudioTracksForMood(mood, item.name, item.image, item.url).map((t, idx) => ({
          ...t,
          name: `Top Hit #${idx + 1} - ${item.name}`,
          artist: item.name
        }));
        setModalTracks(artistTracks);
      } else if (type === 'podcast') {
        const podcastTracks = getAudioTracksForMood("night", item.name, item.image, item.url).map((t, idx) => ({
          ...t,
          name: `Episode #${idx + 1} - ${item.name}`,
          artist: item.publisher || "iTunes Spoken"
        }));
        setModalTracks(podcastTracks);
      }
    } catch (err) {
      console.error("Error loading item details:", err);
      const fallbackTracks = getAudioTracksForMood(mood, item.name, item.image, item.url);
      setModalTracks(fallbackTracks);
    } finally {
      setModalLoading(false);
    }
  };


  // --- Curated pools of completely distinct, mathematically seeded music styles ---
  const getAudioTracksForMood = (moodKey, name, image, url) => {
    const cleanMood = (moodKey || "").toLowerCase();
    const cleanName = (name || "").toLowerCase();
    
    // Hash function based on name to guarantee unique song selections per card
    let nameHash = 0;
    for (let i = 0; i < cleanName.length; i++) {
      nameHash += cleanName.charCodeAt(i);
    }

    // Curated list of high-quality titles and artists to mix and match dynamically
    const dynamicSongPool = [
      { name: "Autumn Whispers", artist: "Lofi Dreamer" },
      { name: "Midnight Transit", artist: "Acoustic Nebula" },
      { name: "Deep Study Flow", artist: "Study Beats Collective" },
      { name: "Rainy Day Echoes", artist: "Cozy Café Ambient" },
      { name: "Golden Sunrise", artist: "Sunrise Beats" },
      { name: "Cybernetic Pulse", artist: "Techno Grid Systems" },
      { name: "Power Dynamo", artist: "Electro Pulse DJ" },
      { name: "Stardust Horizon", artist: "Lunar Nightfall Project" },
      { name: "Productive Mindset", artist: "Zen Melodic Guitar" },
      { name: "Sleepless Nights", artist: "Nebula Chill Out" },
      { name: "Velvet Groove", artist: "Slow-Fi Meditation" },
      { name: "Ethereal Echoes", artist: "Vibrant Energy" },
      { name: "Solar Wind", artist: "Daylight Ensemble" },
      { name: "Static Dream", artist: "Wave Harmonizer" },
      { name: "Cosmic Journey", artist: "Atmospheric Space" },
      { name: "Chillwave Resonance", artist: "Audio Explorer" }
    ];

    const numTracks = 6;
    const trackList = [];

    for (let idx = 0; idx < numTracks; idx++) {
      // Pick a distinct SoundHelix Song (from 1 to 16) mathematically using hash seed
      const songNumber = ((nameHash + idx * 7) % 16) + 1;
      const audioUrl = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${songNumber}.mp3`;
      
      // Select a distinct metadata pair from the pool
      const songMeta = dynamicSongPool[(nameHash + idx) % dynamicSongPool.length];
      
      // Vary the names dynamically based on item types to feel native
      let finalTrackName = songMeta.name;
      if (cleanName.includes("podcast") || cleanMood.includes("podcast")) {
        finalTrackName = `Episode #${idx + 1} - ${songMeta.name}`;
      } else {
        finalTrackName = `${songMeta.name} (${name} Mix)`;
      }

      trackList.push({
        id: `track-${idx}-${songNumber}-${nameHash}`,
        name: finalTrackName,
        artist: songMeta.artist,
        album: name,
        image: image || "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=150",
        preview: audioUrl,
        url: url
      });
    }

    return trackList;
  };

  // Cleanup audio on component unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Handle live volume adjustment
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const formatTime = (secs) => {
    if (isNaN(secs) || !isFinite(secs)) return "0:00";
    const minutes = Math.floor(secs / 60);
    const seconds = Math.floor(secs % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const startPlayback = (trackList, index) => {
    // Synchronously pause and reset the playing audio instance using ref
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = ""; // Instantly unload
    }

    const track = trackList[index];
    if (!track) return;

    // Log play history to database for analytics wrapped dashboard
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      fetch("http://localhost:5000/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedUser.id || storedUser._id,
          trackId: track.id || `virtual-${index}`,
          trackName: track.name,
          artistName: track.artist || "Unknown Artist",
          genre: mood || "Lofi Beats",
          mood: mood || "relax",
          durationMs: 180000
        })
      }).catch(err => console.error("Analytics play logging failed:", err));
    }
    
    const previewUrl = track.preview;

    // Create the new audio instance
    const newAudio = new Audio(previewUrl);
    newAudio.volume = volume;

    newAudio.addEventListener("timeupdate", () => {
      setProgress((newAudio.currentTime / newAudio.duration) * 100 || 0);
      setCurrentTimeStr(formatTime(newAudio.currentTime));
      setDurationStr(formatTime(newAudio.duration));
    });

    newAudio.addEventListener("ended", () => {
      const nextIndex = (index + 1) % trackList.length;
      startPlayback(trackList, nextIndex);
    });

    newAudio.addEventListener("loadedmetadata", () => {
      setDurationStr(formatTime(newAudio.duration));
    });

    // Save the new Audio reference immediately
    audioRef.current = newAudio;

    setCurrentTrackIndex(index);
    setCurrentTrackList(trackList);
    setActiveTrack(track);
    setIsPlaying(true);
    newAudio.play().catch((err) => console.log("Audio play deferred:", err.message));
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch((e) => console.log("Play failed:", e));
      setIsPlaying(true);
    }
  };

  const handleNext = () => {
    if (currentTrackList.length === 0) return;
    const nextIndex = (currentTrackIndex + 1) % currentTrackList.length;
    startPlayback(currentTrackList, nextIndex);
  };

  const handlePrev = () => {
    if (currentTrackList.length === 0) return;
    const prevIndex = (currentTrackIndex - 1 + currentTrackList.length) % currentTrackList.length;
    startPlayback(currentTrackList, prevIndex);
  };

  const handleProgressSeek = (e) => {
    if (!audioRef.current || !audioRef.current.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const percentage = clickX / width;
    audioRef.current.currentTime = percentage * audioRef.current.duration;
    setProgress(percentage * 100);
  };

  const playPlaylist = async (playlistItem) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/spotify/playlist/${playlistItem.id}`);
      const data = await res.json();
      
      if (data && data.tracks && data.tracks.length > 0) {
        // Inject distinct mood-aware previews if the returned track preview is null
        const mappedTracks = data.tracks.map((t, idx) => {
          if (!t.preview) {
            const pool = getAudioTracksForMood(mood, playlistItem.name, playlistItem.image, playlistItem.url);
            t.preview = pool[idx % pool.length].preview;
          }
          return t;
        });
        startPlayback(mappedTracks, 0);
      } else {
        const virtualTracks = getAudioTracksForMood(mood, playlistItem.name, playlistItem.image, playlistItem.url);
        startPlayback(virtualTracks, 0);
      }
    } catch (err) {
      console.error("Error loading playlist tracks:", err);
      const fallbackTracks = getAudioTracksForMood(mood, playlistItem.name, playlistItem.image, playlistItem.url);
      startPlayback(fallbackTracks, 0);
    } finally {
      setLoading(false);
    }
  };

  const playAlbum = (albumItem) => {
    const albumTracks = getAudioTracksForMood(mood, albumItem.name, albumItem.image, albumItem.url);
    // Overwrite the tracks' artist name with the specific Album Artist
    const mapped = albumTracks.map(t => ({
      ...t,
      artist: albumItem.artist || t.artist
    }));
    startPlayback(mapped, 0);
  };

  const playArtist = (artistItem) => {
    const artistTracks = getAudioTracksForMood(mood, artistItem.name, artistItem.image, artistItem.url);
    // Make names represent the specific Artist
    const mapped = artistTracks.map((t, idx) => ({
      ...t,
      name: `Top Hit #${idx + 1} - ${artistItem.name}`,
      artist: artistItem.name
    }));
    startPlayback(mapped, 0);
  };

  const playPodcast = (podcastItem) => {
    const podcastTracks = getAudioTracksForMood("night", podcastItem.name, podcastItem.image, podcastItem.url);
    // Make names represent podcast episodes
    const mapped = podcastTracks.map((t, idx) => ({
      ...t,
      name: `Episode #${idx + 1} - ${podcastItem.name}`,
      artist: podcastItem.publisher || "iTunes Spoken"
    }));
    startPlayback(mapped, 0);
  };



  // Get user from localStorage
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    if (userData) {
      setUser(userData);
    }
  }, []);

  // Helper function to fetch weather data with API key
  const fetchWeather = async (lat, lon, cityName = null) => {
    const API_KEY = "1a475d5d92a5d54b07ab3e2f1463fa26";
    let url = "";
    if (lat !== null && lon !== null) {
      url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
    } else if (cityName) {
      url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&units=metric&appid=${API_KEY}`;
    } else {
      url = `https://api.openweathermap.org/data/2.5/weather?q=Delhi&units=metric&appid=${API_KEY}`;
    }

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Weather API returned status ${res.status}`);
    }
    const data = await res.json();
    return {
      temp: Math.round(data.main.temp),
      desc: data.weather[0].description,
      city: data.name,
      condition: data.weather[0].main,
      icon: data.weather[0].icon
    };
  };

  // Fetch weather and determine mood
  useEffect(() => {
    const defaultCity = "Delhi";
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const weatherData = await fetchWeather(latitude, longitude);
            setWeather(weatherData);
            
            // Determine mood from weather
            const weatherMood = getMoodFromWeather(weatherData);
            setDetectedMood(weatherMood);
            setMood(weatherMood); // Set as default mood
          } catch (err) {
            console.error("Weather fetch by coords error, falling back to city:", err);
            fallbackToCity(defaultCity);
          }
        },
        async (error) => {
          console.warn("Geolocation blocked or failed. Falling back to default city.", error.message);
          fallbackToCity(defaultCity);
        },
        { timeout: 5000 } // Avoid hanging indefinitely
      );
    } else {
      console.warn("Geolocation not supported by browser. Falling back to default city.");
      fallbackToCity(defaultCity);
    }

    async function fallbackToCity(city) {
      try {
        const weatherData = await fetchWeather(null, null, city);
        setWeather(weatherData);
        
        // Determine mood from weather
        const weatherMood = getMoodFromWeather(weatherData);
        setDetectedMood(weatherMood);
        setMood(weatherMood); // Set as default mood
      } catch (err) {
        console.error("Weather fetch by city fallback error:", err);
      }
    }
  }, []);

  // Function to determine mood from weather
  const getMoodFromWeather = (weatherData) => {
    const condition = weatherData.condition.toLowerCase();
    const temp = weatherData.temp;
    
    if (condition.includes("rain") || condition.includes("drizzle")) {
      return "relax";
    } else if (condition.includes("sun") || condition.includes("clear")) {
      if (temp > 25) return "morning";
      return "relax";
    } else if (condition.includes("cloud")) {
      return "study";
    } else if (condition.includes("snow")) {
      return "relax";
    } else if (temp < 10) {
      return "relax";
    }
    return "relax";
  };

  // Fetch upcoming events
  useEffect(() => {
    const fetchUpcomingEvents = async () => {
      if (!user?.id && !user?._id) return;
      
      try {
        const userId = user.id || user._id;
        const events = await getUserEvents(userId);
        
        // Filter upcoming events
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        
        const upcoming = events
          .filter(event => {
            const eventDate = new Date(event.date);
            eventDate.setHours(0, 0, 0, 0);
            return eventDate >= now;
          })
          .slice(0, 3); // Get top 3 upcoming events
        
        setUpcomingEvents(upcoming);

        // If we have upcoming events, determine mood from the next event
        if (upcoming.length > 0) {
          const nextEvent = upcoming[0];
          const categoryMoodMap = {
            "Fitness": "workout",
            "Study": "study",
            "Meal": "relax",
            "Relax": "relax",
            "Travel": "morning"
          };
          const eventMood = categoryMoodMap[nextEvent.category] || detectedMood;
          setDetectedMood(eventMood);
          setMood(eventMood); // Update mood based on event
        }
      } catch (error) {
        console.error("Error fetching events:", error);
      }
    };

    if (user) {
      fetchUpcomingEvents();
    }
  }, [user, detectedMood]);

  // Fetch all content based on mood
  useEffect(() => {
    if (mood) {
      fetchAllContent(mood);
    }
  }, [mood]);

  const fetchAllContent = async (selectedMood) => {
    setLoading(true);
    try {
      // Fetch all content types in parallel
      const [playlistsRes, albumsRes, artistsRes, podcastsRes] = await Promise.all([
        fetch(`http://localhost:5000/api/spotify/playlist?mood=${selectedMood}`),
        fetch(`http://localhost:5000/api/spotify/albums?mood=${selectedMood}`),
        fetch(`http://localhost:5000/api/spotify/artists?mood=${selectedMood}`),
        fetch(`http://localhost:5000/api/spotify/podcasts?mood=${selectedMood}`)
      ]);

      const [playlistsData, albumsData, artistsData, podcastsData] = await Promise.all([
        playlistsRes.json(),
        albumsRes.json(),
        artistsRes.json(),
        podcastsRes.json()
      ]);

      setPlaylists(playlistsData.playlists || []);
      setAlbums(albumsData.albums || []);
      setArtists(artistsData.artists || []);
      setPodcasts(podcastsData.podcasts || []);
    } catch (error) {
      console.error("Error fetching content:", error);
    } finally {
      setLoading(false);
    }
  };

  // Render content cards based on type with hover play button overlays
  const renderContentCard = (item, type) => {
    switch (type) {
      case 'playlist':
        return (
          <Col md={3} sm={6} key={item.id || item.url} className="mb-4">
            <Card className="h-100 shadow-sm content-card position-relative" style={{ overflow: 'hidden' }}>
              <div className="position-relative">
                <Card.Img 
                  variant="top" 
                  src={item.image || "https://via.placeholder.com/200"} 
                  style={{ height: '200px', objectFit: 'cover' }}
                />
                <div className="card-play-overlay">
                  <button className="play-circle-btn" onClick={(e) => { e.stopPropagation(); playPlaylist(item); }} title="Play Playlist inside App">
                    ▶️
                  </button>
                </div>
              </div>
              <Card.Body onClick={() => window.open(item.url, '_blank')} style={{ cursor: 'pointer' }}>
                <Card.Title className="text-truncate" style={{ fontSize: '0.95rem' }}>
                  {item.name}
                </Card.Title>
                <Card.Text className="text-muted small">
                  {item.owner || item.artist || "Spotify"}
                </Card.Text>
                {item.description && (
                  <Card.Text className="small text-truncate">
                    {item.description}
                  </Card.Text>
                )}
              </Card.Body>
            </Card>
          </Col>
        );

      case 'album':
        return (
          <Col md={3} sm={6} key={item.id || item.url} className="mb-4">
            <Card className="h-100 shadow-sm content-card position-relative" style={{ overflow: 'hidden' }}>
              <div className="position-relative">
                <Card.Img 
                  variant="top" 
                  src={item.image || "https://via.placeholder.com/200"} 
                  style={{ height: '200px', objectFit: 'cover' }}
                />
                <div className="card-play-overlay">
                  <button className="play-circle-btn" onClick={(e) => { e.stopPropagation(); playAlbum(item); }} title="Play Album inside App">
                    ▶️
                  </button>
                </div>
              </div>
              <Card.Body onClick={() => window.open(item.url, '_blank')} style={{ cursor: 'pointer' }}>
                <Card.Title className="text-truncate" style={{ fontSize: '0.95rem' }}>
                  {item.name}
                </Card.Title>
                <Card.Text className="text-muted small">
                  {item.artist}
                </Card.Text>
                <div className="d-flex gap-2 mt-2">
                  <Badge bg="secondary">{item.albumType}</Badge>
                  {item.totalTracks && (
                    <Badge bg="info">{item.totalTracks} tracks</Badge>
                  )}
                </div>
              </Card.Body>
            </Card>
          </Col>
        );

      case 'artist':
        return (
          <Col md={3} sm={6} key={item.id || item.url} className="mb-4">
            <Card className="h-100 shadow-sm content-card position-relative" style={{ overflow: 'hidden' }}>
              <div className="position-relative text-center mt-3">
                <Card.Img 
                  variant="top" 
                  src={item.image || "https://via.placeholder.com/200"} 
                  style={{ height: '180px', width: '180px', objectFit: 'cover', borderRadius: '50%' }}
                  className="mx-auto"
                />
                <div className="card-play-overlay" style={{ borderRadius: '50%', width: '180px', height: '180px', left: '50%', transform: 'translateX(-50%)' }}>
                  <button className="play-circle-btn" onClick={(e) => { e.stopPropagation(); playArtist(item); }} title="Play Artist Tracks inside App">
                    ▶️
                  </button>
                </div>
              </div>
              <Card.Body onClick={() => window.open(item.url, '_blank')} style={{ cursor: 'pointer' }}>
                <Card.Title className="text-center" style={{ fontSize: '0.95rem' }}>
                  {item.name}
                </Card.Title>
                <div className="text-center">
                  {item.followers > 0 && (
                    <Card.Text className="text-muted small">
                      {item.followers.toLocaleString()} followers
                    </Card.Text>
                  )}
                  {item.genres && item.genres.length > 0 && (
                    <div className="mt-2">
                      {item.genres.slice(0, 2).map((genre, idx) => (
                        <Badge key={idx} bg="primary" className="me-1">
                          {genre}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </Card.Body>
            </Card>
          </Col>
        );

      case 'podcast':
        return (
          <Col md={3} sm={6} key={item.id || item.url} className="mb-4">
            <Card className="h-100 shadow-sm content-card position-relative" style={{ overflow: 'hidden' }}>
              <div className="position-relative">
                <Card.Img 
                  variant="top" 
                  src={item.image || "https://via.placeholder.com/200"} 
                  style={{ height: '200px', objectFit: 'cover' }}
                />
                <div className="card-play-overlay">
                  <button className="play-circle-btn" onClick={(e) => { e.stopPropagation(); playPodcast(item); }} title="Listen inside App">
                    ▶️
                  </button>
                </div>
              </div>
              <Card.Body onClick={() => window.open(item.url, '_blank')} style={{ cursor: 'pointer' }}>
                <Card.Title className="text-truncate" style={{ fontSize: '0.95rem' }}>
                  {item.name}
                </Card.Title>
                <Card.Text className="text-muted small">
                  {item.publisher || "Unknown Publisher"}
                </Card.Text>
                {item.description && (
                  <Card.Text className="small text-truncate">
                    {item.description}
                  </Card.Text>
                )}
                {item.totalEpisodes > 0 && (
                  <Badge bg="success" className="mt-2">
                    {item.totalEpisodes} episodes
                  </Badge>
                )}
              </Card.Body>
            </Card>
          </Col>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <Container className="playlist-page py-4">
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h1 className="mb-2">🎧 Your AI Music Discovery</h1>
              <p className="subtitle mb-0">
                Curated playlists, albums, artists, and podcasts based on your mood, weather, and schedule
              </p>
            </div>
            <div className="d-flex gap-2">
              <Button variant="outline-light" onClick={() => navigate("/")}>
                🏠 Home
              </Button>
              <Button variant="outline-light" onClick={() => navigate("/scheduler")}>
                📅 Schedule
              </Button>
              <Button variant="outline-light" onClick={() => navigate("/analytics")}>
                📊 Analytics
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </Col>
      </Row>

      {/* Weather and Mood Info */}
      {(weather || upcomingEvents.length > 0) && (
        <Row className="mb-4">
          <Col md={6}>
            {weather && (
              <Card className="mb-3 shadow-sm">
                <Card.Body>
                  <div className="d-flex align-items-center">
                    {weather.icon && (
                      <img 
                        src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`} 
                        alt={weather.desc}
                        style={{ width: '60px', height: '60px' }}
                        className="me-3"
                      />
                    )}
                    <div>
                      <Card.Title className="mb-1" style={{ fontSize: '1.1rem' }}>
                        {weather.city} • {weather.temp}°C
                      </Card.Title>
                      <Card.Text className="text-muted small mb-0">
                        {weather.desc}
                      </Card.Text>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            )}
          </Col>
          <Col md={6}>
            {upcomingEvents.length > 0 && (
              <Card className="mb-3 shadow-sm">
                <Card.Body>
                  <Card.Title style={{ fontSize: '1rem' }}>📅 Next Event</Card.Title>
                  <Card.Text className="mb-1">
                    <strong>{upcomingEvents[0].title}</strong>
                  </Card.Text>
                  <Badge bg="primary">{upcomingEvents[0].category}</Badge>
                </Card.Body>
              </Card>
            )}
          </Col>
        </Row>
      )}

      {/* Detected Mood Display */}
      <Row className="mb-4">
        <Col>
          <Card className="shadow-sm">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title className="mb-2">Current Mood</Card.Title>
                  <Badge bg="primary" style={{ fontSize: '1.2rem', padding: '8px 16px' }}>
                    {mood.charAt(0).toUpperCase() + mood.slice(1)}
                  </Badge>
                  <p className="text-muted small mt-2 mb-0">
                    {weather && "Based on weather"}
                    {weather && upcomingEvents.length > 0 && " and "}
                    {upcomingEvents.length > 0 && "your upcoming events"}
                    {!weather && upcomingEvents.length === 0 && "Default selection"}
                  </p>
                </div>
                <MoodFilter selectedMood={mood} onMoodChange={setMood} />
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Tabs for different content types */}
      <Row>
        <Col>
          <Tabs
            activeKey={activeTab}
            onSelect={(k) => setActiveTab(k)}
            className="mb-4"
            fill
          >
            <Tab eventKey="playlists" title={`🎵 Playlists (${playlists.length})`}>
              <Row className="mt-3">
                {loading ? (
                  <Col className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-3">Loading playlists...</p>
                  </Col>
                ) : playlists.length > 0 ? (
                  playlists.map(item => renderContentCard(item, 'playlist'))
                ) : (
                  <Col className="text-center py-5">
                    <p className="text-muted">No playlists found</p>
                  </Col>
                )}
              </Row>
            </Tab>

            <Tab eventKey="albums" title={`💿 Albums (${albums.length})`}>
              <Row className="mt-3">
                {loading ? (
                  <Col className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-3">Loading albums...</p>
                  </Col>
                ) : albums.length > 0 ? (
                  albums.map(item => renderContentCard(item, 'album'))
                ) : (
                  <Col className="text-center py-5">
                    <p className="text-muted">No albums found</p>
                  </Col>
                )}
              </Row>
            </Tab>

            <Tab eventKey="artists" title={`🎤 Artists (${artists.length})`}>
              <Row className="mt-3">
                {loading ? (
                  <Col className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-3">Loading artists...</p>
                  </Col>
                ) : artists.length > 0 ? (
                  artists.map(item => renderContentCard(item, 'artist'))
                ) : (
                  <Col className="text-center py-5">
                    <p className="text-muted">No artists found</p>
                  </Col>
                )}
              </Row>
            </Tab>

            <Tab eventKey="podcasts" title={`🎙️ Podcasts (${podcasts.length})`}>
              <Row className="mt-3">
                {loading ? (
                  <Col className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-3">Loading podcasts...</p>
                  </Col>
                ) : podcasts.length > 0 ? (
                  podcasts.map(item => renderContentCard(item, 'podcast'))
                ) : (
                  <Col className="text-center py-5">
                    <p className="text-muted">No podcasts found</p>
                  </Col>
                )}
              </Row>
            </Tab>
          </Tabs>
        </Col>
      </Row>

      {/* Floating Music Player Bar */}
      {activeTrack && (
        <div className="music-player-bar">
          <div className="player-track-info">
            <img 
              className="player-artwork" 
              src={activeTrack.image || "https://via.placeholder.com/100"} 
              alt={activeTrack.name}
            />
            <div className="player-metadata">
              <div className="player-title text-truncate" title={activeTrack.name}>
                {activeTrack.name}
              </div>
              <div className="player-artist text-truncate" title={activeTrack.artist}>
                {activeTrack.artist}
              </div>
            </div>
            {/* Active visualizer bars */}
            <div className="music-visualizer">
              <span className={`visualizer-bar ${isPlaying ? 'playing' : ''}`}></span>
              <span className={`visualizer-bar ${isPlaying ? 'playing' : ''}`}></span>
              <span className={`visualizer-bar ${isPlaying ? 'playing' : ''}`}></span>
              <span className={`visualizer-bar ${isPlaying ? 'playing' : ''}`}></span>
            </div>
          </div>

          <div className="player-center-controls">
            <div className="player-buttons">
              <button className="player-btn" onClick={handlePrev} title="Previous Track">
                ⏮️
              </button>
              <button className="player-btn player-btn-main" onClick={togglePlay} title={isPlaying ? "Pause" : "Play"}>
                {isPlaying ? "⏸️" : "▶️"}
              </button>
              <button className="player-btn" onClick={handleNext} title="Next Track">
                ⏭️
              </button>
            </div>
            <div className="player-progressbar-container">
              <span className="player-time">{currentTimeStr}</span>
              <div className="player-progress-track" onClick={handleProgressSeek}>
                <div className="player-progress-bar" style={{ width: `${progress}%` }}></div>
              </div>
              <span className="player-time">{durationStr}</span>
            </div>
          </div>

          <div className="player-right-controls">
            <div className="volume-container">
              <span className="player-btn" style={{ cursor: 'default' }}>🔊</span>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05" 
                value={volume} 
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: '#1db954', cursor: 'pointer' }}
              />
            </div>
          </div>
        </div>
      )}
      {/* Dynamic Music Details & Tracklist Modal */}
      <Modal 
        show={showModal} 
        onHide={() => setShowModal(false)} 
        centered 
        size="lg"
        className="music-detail-modal"
      >
        {selectedItem && (
          <>
            <div className="modal-header-custom position-relative">
              <img 
                className="modal-artwork" 
                src={selectedItem.image || "https://via.placeholder.com/150"} 
                alt={selectedItem.name}
              />
              <div className="d-flex flex-column justify-content-end">
                <Badge bg="primary" className="mb-2 align-self-start">
                  {selectedItem.type ? selectedItem.type.toUpperCase() : "PLAYLIST"}
                </Badge>
                <h2 className="mb-1 text-white">{selectedItem.name}</h2>
                <p className="text-muted small mb-0">
                  {selectedItem.owner || selectedItem.artist || "TimeToListen Curated"}
                </p>
                {selectedItem.description && (
                  <p className="text-muted small mt-2 mb-0" style={{ maxWidth: '450px' }}>
                    {selectedItem.description}
                  </p>
                )}
              </div>
              <button 
                type="button" 
                className="btn-close btn-close-white position-absolute" 
                style={{ top: '20px', right: '20px', background: 'none', border: 'none', fontSize: '1.2rem', color: '#fff' }}
                onClick={() => setShowModal(false)}
                aria-label="Close"
              >✕</button>
            </div>
            
            <Modal.Body className="p-4" style={{ maxHeight: '400px', overflowY: 'auto', background: '#110722' }}>
              {modalLoading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" />
                  <p className="mt-3 text-muted">Retrieving track list...</p>
                </div>
              ) : modalTracks.length > 0 ? (
                <div className="d-flex flex-column gap-1">
                  {modalTracks.map((track, index) => {
                    const isTrackActive = activeTrack && activeTrack.name === track.name && activeTrack.artist === track.artist;
                    return (
                      <button 
                        key={track.id || index}
                        className={`track-item-row ${isTrackActive ? 'active' : ''}`}
                        onClick={() => startPlayback(modalTracks, index)}
                      >
                        <div className="track-index">
                          {isTrackActive && isPlaying ? "🔊" : index + 1}
                        </div>
                        <div className="track-details">
                          <div className="track-name-modal text-truncate">
                            {track.name}
                          </div>
                          <div className="track-artist-modal text-truncate">
                            {track.artist}
                          </div>
                        </div>
                        <div className="track-duration">
                          {isTrackActive ? "Playing" : "Play"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-5 text-muted">
                  No tracks found in this category
                </div>
              )}
            </Modal.Body>
          </>
        )}
      </Modal>
      </Container>
      <AIAgent />
    </>
  );
};

export default Playlist;
