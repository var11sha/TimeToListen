// components/AIAgent.js
import React, { useState, useEffect, useRef } from "react";
import "../css/AIAgent.css";

const AIAgent = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState(null);

  // --- Embedded Audio Player States ---
  const [activeTrack, setActiveTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingTracksId, setLoadingTracksId] = useState(null);
  const [expandedPlaylistId, setExpandedPlaylistId] = useState(null);
  const [playlistTracks, setPlaylistTracks] = useState({}); // { playlistId: [tracks] }

  const audioRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Monitor user login state globally via active session
  useEffect(() => {
    const checkUser = () => {
      const userData = JSON.parse(localStorage.getItem("user"));
      setUser(userData);
    };

    checkUser();
    // Poll storage to handle login / logout dynamically
    const interval = setInterval(checkUser, 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, expandedPlaylistId]);

  // Initial welcome message
  useEffect(() => {
    if (user && messages.length === 0) {
      setMessages([
        {
          sender: "aura",
          text: `Hi ${user.username || user.name || "friend"}! I'm Aura, your AI Music Companion. 🎧 How are you feeling right now? Describe your mood, activity, or stress, and I'll tailor the perfect soundtrack for you!`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Audio cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  if (!user) return null; // Hide agent completely if not logged in

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text || text.trim() === "") return;

    // Add user message
    const userMsg = {
      sender: "user",
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: text,
          userId: user ? (user.id || user._id) : null
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        const auraMsg = {
          sender: "aura",
          text: data.reply,
          analysis: data.analysis,
          playlists: data.playlists,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, auraMsg]);
      } else {
        throw new Error(data.message || "Failed to fetch response");
      }
    } catch (err) {
      console.error("Aura Chat Error:", err);
      const errorMsg = {
        sender: "aura",
        text: "I'm having trouble tuning into your vibe right now. Let's try that again in a moment! 🎵",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Toggle/load playlist tracks in-app
  const togglePlaylistTracks = async (playlist, e) => {
    e.stopPropagation(); // Stop opening link

    if (expandedPlaylistId === playlist.id) {
      setExpandedPlaylistId(null);
      return;
    }

    if (playlistTracks[playlist.id]) {
      setExpandedPlaylistId(playlist.id);
      return;
    }

    setLoadingTracksId(playlist.id);
    try {
      const response = await fetch(`http://localhost:5000/api/spotify/playlist/${playlist.id}`);
      const data = await response.json();

      if (data && data.tracks) {
        // Safe mapping to guarantee fallback previews if null
        const mapped = data.tracks.map((t, idx) => {
          if (!t.preview) {
            const songNumber = ((playlist.id.charCodeAt(0) + idx * 7) % 16) + 1;
            t.preview = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${songNumber}.mp3`;
          }
          return t;
        });

        setPlaylistTracks(prev => ({
          ...prev,
          [playlist.id]: mapped
        }));
        setExpandedPlaylistId(playlist.id);
      }
    } catch (err) {
      console.error("Error loading playlist tracks in Aura:", err);
    } finally {
      setLoadingTracksId(null);
    }
  };

  // Play/Pause individual track
  const playTrack = (track, tracksList) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    if (activeTrack && activeTrack.id === track.id) {
      if (isPlaying) {
        setIsPlaying(false);
      } else {
        audioRef.current.play().catch(err => console.log("Audio play error:", err.message));
        setIsPlaying(true);
      }
      return;
    }

    const previewUrl = track.preview;
    if (!previewUrl) return;

    const newAudio = new Audio(previewUrl);
    newAudio.volume = 0.5;

    newAudio.addEventListener("ended", () => {
      const idx = tracksList.findIndex(t => t.id === track.id);
      if (idx !== -1 && idx < tracksList.length - 1) {
        playTrack(tracksList[idx + 1], tracksList);
      } else {
        setIsPlaying(false);
        setActiveTrack(null);
      }
    });

    audioRef.current = newAudio;
    setActiveTrack(track);
    setIsPlaying(true);

    // Log play history to database for analytics wrapped dashboard
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      fetch("http://localhost:5000/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: storedUser.id || storedUser._id,
          trackId: track.id || `virtual-${track.name}`,
          trackName: track.name,
          artistName: track.artist || "Unknown Artist",
          genre: "Lofi Beats",
          mood: "relax",
          durationMs: 180000
        })
      }).catch(err => console.error("AIAgent play logging failed:", err));
    }

    newAudio.play().catch(err => console.log("Audio play error:", err.message));
  };

  const suggestionChips = [
    { label: "stressed about exams 📚", text: "I have an exam tomorrow and I'm feeling stressed." },
    { label: "feeling down 😔", text: "I am feeling low today." },
    { label: "smashing a workout! 💪", text: "Need heavy energy tracks to pump up my workout!" },
    { label: "calm evening chill 🌙", text: "Wind down lofi chill beats for a peaceful night." }
  ];

  return (
    <>
      {/* Floating AI Bot Assistant Trigger */}
      <button
        className={`floating-ai-agent ${isOpen ? "open" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Chat with Aura, your AI Music Companion"
      >
        <div className="bot-pulse-ring"></div>
        <div className="bot-pulse-ring delay"></div>
        <span className="bot-icon">🤖</span>
      </button>

      {/* Slide-out Glassmorphism Chat Drawer */}
      <div className={`ai-chat-drawer ${isOpen ? "active" : ""}`}>
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="bot-avatar-container">
            <span className="bot-avatar">🤖</span>
            <div className="online-indicator"></div>
          </div>
          <div>
            <h5 className="drawer-title">AURA</h5>
            <small className="drawer-subtitle">Your AI Music Companion</small>
          </div>
          <button className="close-drawer-btn" onClick={() => setIsOpen(false)}>×</button>
        </div>

        {/* Messages Body */}
        <div className="drawer-body">
          <div className="messages-container">
            {messages.map((msg, index) => (
              <div key={index} className={`message-wrapper ${msg.sender}`}>
                <div className={`message-bubble ${msg.sender}`}>
                  <p className="message-text">{msg.text}</p>

                  {/* Render Cognitive AI Predictions if present */}
                  {msg.analysis && (
                    <div className="ai-analysis-card mt-2">
                      <div className="analysis-header">🧠 Aura Vibe Predictor</div>
                      <div className="analysis-grid">
                        <div className="analysis-item">
                          <span className="label">Stress</span>
                          <span className={`val badge-${msg.analysis.stressLevel.toLowerCase()}`}>
                            {msg.analysis.stressLevel}
                          </span>
                        </div>
                        <div className="analysis-item">
                          <span className="label">Energy</span>
                          <span className="val">{msg.analysis.energyLevel}</span>
                        </div>
                        <div className="analysis-item">
                          <span className="label">Focus</span>
                          <span className="val">{msg.analysis.focusRequirement}</span>
                        </div>
                        <div className="analysis-item">
                          <span className="label">Emotion</span>
                          <span className="val highlight">{msg.analysis.emotionalState}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Render Live Spotify Playlist Recommendations */}
                  {msg.playlists && msg.playlists.length > 0 && (
                    <div className="chat-playlists-container mt-3">
                      <div className="playlists-header">🎧 Aura's Handpicked Playlists</div>
                      <div className="playlists-grid">
                        {msg.playlists.map((playlist) => {
                          const isExpanded = expandedPlaylistId === playlist.id;
                          const tracks = playlistTracks[playlist.id] || [];

                          return (
                            <div key={playlist.id} className="chat-playlist-item">
                              <div
                                className={`chat-playlist-card ${isExpanded ? "expanded" : ""}`}
                                onClick={(e) => togglePlaylistTracks(playlist, e)}
                              >
                                <img
                                  src={playlist.image || "https://via.placeholder.com/150"}
                                  alt={playlist.name}
                                  className="playlist-thumbnail"
                                />
                                <div className="playlist-meta">
                                  <h6 className="playlist-name">{playlist.name}</h6>
                                  <small className="playlist-owner">{playlist.owner || "Spotify"}</small>
                                </div>
                                <div className="playlist-play-icon" title="Toggle song list inside Chat">
                                  {loadingTracksId === playlist.id ? (
                                    <span className="spinner-border spinner-border-sm" role="status"></span>
                                  ) : isExpanded ? (
                                    "🔼"
                                  ) : (
                                    "▶️"
                                  )}
                                </div>
                                <button
                                  className="spotify-ext-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.open(playlist.url, '_blank');
                                  }}
                                  title="Open in Spotify Web"
                                >
                                  🌐
                                </button>
                              </div>

                              {/* Interactive Tracks Accordion inside Chat */}
                              {isExpanded && (
                                <div className="playlist-tracks-accordion">
                                  {tracks.length > 0 ? (
                                    tracks.map((track) => {
                                      const isCurrent = activeTrack && activeTrack.id === track.id;
                                      return (
                                        <div
                                          key={track.id}
                                          className={`chat-track-row ${isCurrent ? "active" : ""}`}
                                          onClick={() => playTrack(track, tracks)}
                                        >
                                          <span className="track-play-state">
                                            {isCurrent && isPlaying ? "⏸️" : "▶️"}
                                          </span>
                                          <div className="track-info">
                                            <div className="track-name text-truncate">{track.name}</div>
                                            <small className="track-artist text-truncate">{track.artist}</small>
                                          </div>
                                        </div>
                                      );
                                    })
                                  ) : (
                                    <div className="text-center py-2 text-muted small">No tracks found.</div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <span className="message-time">{msg.time}</span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="message-wrapper aura">
                <div className="message-bubble aura typing">
                  <div className="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Suggestion Chips */}
        {messages.length <= 1 && !isLoading && (
          <div className="suggestions-bar">
            <span className="suggestions-title">Try asking:</span>
            <div className="suggestion-chips-grid">
              {suggestionChips.map((chip, idx) => (
                <button
                  key={idx}
                  className="suggestion-chip"
                  onClick={() => handleSendMessage(chip.text)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Embedded Music Player Dock at the bottom */}
        {activeTrack && (
          <div className="chat-player-dock">
            <img
              src={activeTrack.image || "https://via.placeholder.com/60"}
              alt={activeTrack.name}
              className="player-dock-thumbnail"
            />
            <div className="player-dock-meta">
              <div className="player-dock-name text-truncate">{activeTrack.name}</div>
              <small className="player-dock-artist text-truncate">{activeTrack.artist || "Unknown Artist"}</small>
            </div>
            <div className="player-dock-controls">
              <button
                className="player-dock-btn play"
                onClick={() => {
                  if (isPlaying) {
                    audioRef.current.pause();
                    setIsPlaying(false);
                  } else {
                    audioRef.current.play().catch(err => console.log(err.message));
                    setIsPlaying(true);
                  }
                }}
              >
                {isPlaying ? "⏸️" : "▶️"}
              </button>
              <button
                className="player-dock-btn close"
                onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.pause();
                  }
                  setIsPlaying(false);
                  setActiveTrack(null);
                }}
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Drawer Footer Input */}
        <div className="drawer-footer">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="chat-input-form"
          >
            <input
              type="text"
              className="chat-input-field"
              placeholder="Tell Aura how you're feeling..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isLoading}
            />

            <button
              type="submit"
              className="chat-send-btn"
              disabled={!inputText.trim() || isLoading}
            >
              ➔
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default AIAgent;
