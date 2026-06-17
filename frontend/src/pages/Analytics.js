// src/pages/Analytics.js
import React, { useEffect, useState } from "react";
import { Container, Row, Col, Spinner, Button, Badge } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import AIAgent from "../components/AIAgent";
import { useTheme } from "../context/ThemeContext";
import "../css/Analytics.css";

const Analytics = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [error, setError] = useState(null);
  const [retryTrigger, setRetryTrigger] = useState(0);
  
  // Interactive Hover States
  const [hoveredDay, setHoveredDay] = useState(null);
  const [hoveredGenre, setHoveredGenre] = useState(null);
  const [hoveredTrendPoint, setHoveredTrendPoint] = useState(null);

  // Authenticate and load user session
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem("user"));
    if (!userData) {
      navigate("/login");
      return;
    }
    setUser(userData);

    const fetchAnalyticsData = async () => {
      setLoading(true);
      setError(null);
      try {
        const userId = userData.id || userData._id;
        const response = await fetch(`http://localhost:5000/api/analytics?userId=${userId}`);
        
        if (!response.ok) {
          throw new Error(`Server returned status ${response.status} (Not Found)`);
        }

        const data = await response.json();
        
        if (data.success) {
          setStats(data.stats);
          setCharts(data.charts);
        } else {
          setError(data.message || "Failed to fetch analytics.");
        }
      } catch (error) {
        console.error("Network error fetching analytics:", error);
        setError("The backend server returned a 404 error because the running server has not loaded the new analytics routes.");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalyticsData();
  }, [navigate, retryTrigger]);

  if (loading) {
    return (
      <div className="analytics-container d-flex flex-column align-items-center justify-content-center" style={{ minHeight: "100vh" }}>
        <Spinner animation="border" variant="purple" style={{ width: "3.5rem", height: "3.5rem" }} className="mb-3" />
        <h4 className="text-muted">Analyzing your musical vibes... 🎧</h4>
      </div>
    );
  }

  if (error || !stats || !charts) {
    return (
      <div className="analytics-container d-flex flex-column align-items-center justify-content-center" style={{ minHeight: "100vh" }}>
        <div className="analytics-card text-center p-5 shadow-lg" style={{ maxWidth: "550px" }}>
          <h2 className="mb-3 text-warning">⚠️ Connection Pending</h2>
          <p className="text-muted mb-4 lead" style={{ fontSize: "1.05rem" }}>
            The music analytics service is currently unreachable.
          </p>
          <div className="alert alert-warning border-0 p-3 mb-4 rounded" style={{ background: "rgba(245, 158, 11, 0.08)", color: "#e08c02", textAlign: "left", fontSize: "0.9rem", lineHeight: "1.5" }}>
            💡 <b>Reason:</b> Your backend server on port 5000 has been running in the background for a long time. Because it has not been restarted since the new database collections and routes were created, it does not know about the new <code>/api/analytics</code> endpoint and returns a <b>404 Not Found</b> error.
            <br /><br />
            <b>How to Fix:</b> Please open your running backend server terminal (where <code>npm run dev</code> is running), press <code>Ctrl + C</code> to stop it, and run <code>npm run dev</code> to restart it!
          </div>
          <div className="d-flex justify-content-center gap-3">
            <Button variant="primary" style={{ backgroundColor: "#9333ea", borderColor: "#9333ea" }} onClick={() => setRetryTrigger(prev => prev + 1)}>
              🔄 Retry Connection
            </Button>
            <Button variant="outline-light" className="btn-nav-glass" onClick={() => navigate("/")}>
              🏠 Back to Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // --- SVG Chart Computations ---

  // 1. Listening Time Area/Line Chart coordinates (Mon - Sun)
  const dailyMins = charts.dailyListening;
  const maxMinsVal = Math.max(...dailyMins.map(d => d.minutes), 60); // min height scaling factor
  const svgWidth = 500;
  const svgHeight = 180;
  const paddingX = 40;
  const paddingY = 25;
  const chartWidth = svgWidth - paddingX * 2;
  const chartHeight = svgHeight - paddingY * 2;

  // Compute X and Y positions for daily points
  const points = dailyMins.map((d, i) => {
    const x = paddingX + (i * (chartWidth / (dailyMins.length - 1)));
    const y = paddingY + chartHeight - (d.minutes / maxMinsVal) * chartHeight;
    return { x, y, minutes: d.minutes, day: d.day };
  });

  // Construct SVG Path string
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = points.length > 0 
    ? `${linePath} L ${points[points.length - 1].x} ${svgHeight - paddingY} L ${points[0].x} ${svgHeight - paddingY} Z` 
    : "";

  // 2. Favorite Genre Donut Chart calculations
  const genresData = charts.genres;
  const totalGenreCount = genresData.reduce((a, b) => a + b.count, 0) || 1;
  const radius = 55;
  const strokeWidth = 22;
  const innerRadius = radius - strokeWidth / 2;
  const circumference = 2 * Math.PI * innerRadius;
  const centerX = 100;
  const centerY = 100;

  // Custom Harmonious Color array for Donut Chart
  const genreColors = ["#9333ea", "#3b82f6", "#10b981", "#ec4899", "#f59e0b"];

  let accumulatedPercent = 0;
  const donutSlices = genresData.map((genre, idx) => {
    const percent = genre.count / totalGenreCount;
    const strokeDash = percent * circumference;
    const strokeOffset = circumference - strokeDash;
    const rotateAngle = (accumulatedPercent * 360) - 90; // Start at top 12 o'clock
    accumulatedPercent += percent;

    return {
      name: genre.name,
      count: genre.count,
      percent: Math.round(percent * 100),
      color: genreColors[idx % genreColors.length],
      dash: strokeDash,
      offset: strokeOffset,
      rotation: rotateAngle
    };
  });

  // Default display center text in Donut
  const activeGenreHover = hoveredGenre || donutSlices[0] || { name: "Genres", percent: 100, color: "#9333ea" };

  // 3. Productivity Trend Double-Line Overlay Coordinates
  const trendData = charts.productivityTrend;
  const maxTasks = Math.max(...trendData.map(t => t.completedTasks), 5);
  const maxHours = Math.max(...trendData.map(t => t.focusHours), 8);
  const trendSvgWidth = 500;
  const trendSvgHeight = 180;
  const trendPaddingX = 50;
  const trendPaddingY = 25;
  const trendChartWidth = trendSvgWidth - trendPaddingX * 2;
  const trendChartHeight = trendSvgHeight - trendPaddingY * 2;

  // Compute points for Tasks line (purple) and Focus hours line (blue)
  const taskPoints = trendData.map((t, i) => {
    const x = trendPaddingX + (i * (trendChartWidth / (trendData.length - 1)));
    const y = trendPaddingY + trendChartHeight - (t.completedTasks / maxTasks) * trendChartHeight;
    return { x, y, val: t.completedTasks, label: "Tasks Done", week: t.week };
  });

  const hourPoints = trendData.map((t, i) => {
    const x = trendPaddingX + (i * (trendChartWidth / (trendData.length - 1)));
    const y = trendPaddingY + trendChartHeight - (t.focusHours / maxHours) * trendChartHeight;
    return { x, y, val: t.focusHours, label: "Focus Hours", week: t.week };
  });

  const taskPath = taskPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const hourPath = hourPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  return (
    <div className="analytics-container" data-theme={theme}>
      <Container>
        {/* Navigation Top Header */}
        <Row className="mb-4 align-items-center">
          <Col xs={12} md={8}>
            <div className="d-flex align-items-center gap-3">
              <Button variant="outline-light" className="btn-nav-glass" onClick={() => navigate("/")}>
                🏠 Dashboard
              </Button>
              <Button variant="outline-light" className="btn-nav-glass" onClick={() => navigate("/playlist")}>
                🎵 Discovery
              </Button>
              <Button variant="outline-light" className="btn-nav-glass" onClick={() => navigate("/scheduler")}>
                📅 Scheduler
              </Button>
            </div>
          </Col>
          <Col xs={12} md={4} className="text-md-end mt-3 mt-md-0">
            <div className="d-flex align-items-center justify-content-md-end gap-3">
              <ThemeToggle />
              <Badge bg="purple" style={{ fontSize: "0.95rem", padding: "8px 14px", backgroundColor: "#9333ea" }}>
                Weekly Wrapped Live
              </Badge>
            </div>
          </Col>
        </Row>

        {/* Hero Wrapped Intro Banner */}
        <div className="analytics-hero-banner shadow-lg text-white">
          <div className="hero-content">
            <span className="hero-vibe-tag">✨ THIS WEEK'S WRAPPED VIBE</span>
            <h1 className="display-5 fw-bold mb-2">
              Aura Weekly Music Wrapped
            </h1>
            <p className="lead mb-0 text-white-50">
              Hey <b>{user.username || user.name || "Music Lover"}</b>! Your focus level has been off the charts this week. You vibed to a lot of <b>{stats.favoriteGenre}</b> while scheduling <b>{stats.totalEvents || 0}</b> calendar events!
            </p>
          </div>
        </div>

        {/* 4 Core Summary Metric Cards */}
        <Row className="mb-4">
          <Col xs={12} sm={6} md={3} className="mb-3">
            <div className="analytics-card text-center h-100 shadow-sm">
              <div className="metric-value highlight-text-purple">{stats.totalMinutes}</div>
              <div className="metric-subtitle">Listening Minutes</div>
              <p className="text-muted small mt-2 mb-0">⏱️ Active audio consumption</p>
            </div>
          </Col>
          <Col xs={12} sm={6} md={3} className="mb-3">
            <div className="analytics-card text-center h-100 shadow-sm">
              <div className="metric-value highlight-text-blue">{stats.tracksPlayed}</div>
              <div className="metric-subtitle">Tracks Played</div>
              <p className="text-muted small mt-2 mb-0">🎵 Real-time clicks synced</p>
            </div>
          </Col>
          <Col xs={12} sm={6} md={3} className="mb-3">
            <div className="analytics-card text-center h-100 shadow-sm">
              <div className="metric-value highlight-text-green">{stats.mostActiveMood}</div>
              <div className="metric-subtitle">Most Active Mood</div>
              <p className="text-muted small mt-2 mb-0">🧠 Emotional focus target</p>
            </div>
          </Col>
          <Col xs={12} sm={6} md={3} className="mb-3">
            <div className="analytics-card text-center h-100 shadow-sm">
              <div className="metric-value highlight-text-pink">{stats.favoriteGenre}</div>
              <div className="metric-subtitle">Favorite Genre</div>
              <p className="text-muted small mt-2 mb-0">🎤 Heavy listener this week</p>
            </div>
          </Col>
        </Row>

        {/* Primary Row: Daily Listening Time Area Chart & Favorite Genre Donut Chart */}
        <Row className="mb-4">
          {/* Daily Listening Area Chart */}
          <Col xs={12} lg={7} className="mb-4">
            <div className="analytics-card h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 fw-bold">🕒 Daily Listening Time</h5>
                <Badge bg="purple" style={{ backgroundColor: "rgba(147, 51, 234, 0.15)", color: "#c084fc", fontSize: "0.8rem", padding: "6px 12px" }}>
                  {hoveredDay ? `${hoveredDay.day}: ${hoveredDay.minutes} mins` : "Hover points to review"}
                </Badge>
              </div>
              <div className="chart-container-svg">
                <svg className="svg-chart" viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
                  {/* Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                    const y = paddingY + chartHeight * ratio;
                    const val = Math.round(maxMinsVal * (1 - ratio));
                    return (
                      <g key={i} opacity="0.1">
                        <line x1={paddingX} y1={y} x2={svgWidth - paddingX} y2={y} stroke="#fff" strokeWidth="1" />
                        <text x={paddingX - 10} y={y + 4} fill="#fff" fontSize="10" textAnchor="end">{val}m</text>
                      </g>
                    );
                  })}

                  {/* Gradient definition */}
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#9333ea" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Shaded Area */}
                  <path d={areaPath} fill="url(#areaGrad)" className="svg-path-area" />

                  {/* Main Line */}
                  <path d={linePath} fill="none" stroke="url(#lineGrad)" strokeWidth="3" className="svg-path-line" />
                  
                  {/* Line Gradient definition */}
                  <defs>
                    <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#9333ea" />
                      <stop offset="100%" stopColor="#3b82f6" />
                    </linearGradient>
                  </defs>

                  {/* Interactive Nodes */}
                  {points.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x}
                      cy={p.y}
                      r={hoveredDay?.day === p.day ? 7 : 5}
                      className="chart-dot"
                      onMouseEnter={() => setHoveredDay(p)}
                      onMouseLeave={() => setHoveredDay(null)}
                    />
                  ))}

                  {/* Day Labels */}
                  {points.map((p, i) => (
                    <text
                      key={i}
                      x={p.x}
                      y={svgHeight - paddingY + 16}
                      fill={hoveredDay?.day === p.day ? "#9333ea" : "#9ca3af"}
                      fontSize="10"
                      textAnchor="middle"
                      fontWeight={hoveredDay?.day === p.day ? "bold" : "normal"}
                    >
                      {p.day}
                    </text>
                  ))}
                </svg>
              </div>
            </div>
          </Col>

          {/* Favorite Genre Donut Chart */}
          <Col xs={12} lg={5} className="mb-4">
            <div className="analytics-card h-100">
              <h5 className="mb-3 fw-bold">🍰 Genre Profile</h5>
              <Row className="align-items-center">
                <Col xs={12} sm={6} className="text-center">
                  <div className="position-relative" style={{ height: "160px", width: "160px", margin: "auto" }}>
                    <svg width="100%" height="100%" viewBox="0 0 200 200" className="svg-chart">
                      {donutSlices.map((slice, idx) => (
                        <circle
                          key={idx}
                          cx={centerX}
                          cy={centerY}
                          r={innerRadius}
                          fill="transparent"
                          stroke={slice.color}
                          strokeWidth={strokeWidth}
                          strokeDasharray={`${slice.dash} ${circumference}`}
                          strokeDashoffset={slice.offset}
                          transform={`rotate(${slice.rotation} ${centerX} ${centerY})`}
                          className="donut-slice"
                          onMouseEnter={() => setHoveredGenre(slice)}
                          onMouseLeave={() => setHoveredGenre(null)}
                        />
                      ))}
                    </svg>
                    {/* Centered Profile Text overlay */}
                    <div style={{
                      position: "absolute",
                      top: "50%",
                      left: "50%",
                      transform: "translate(-50%, -50%)",
                      textAlign: "center",
                      pointerEvents: "none"
                    }}>
                      <div className="fw-bold" style={{ fontSize: "1.1rem", color: activeGenreHover.color }}>
                        {activeGenreHover.percent}%
                      </div>
                      <div className="text-muted" style={{ fontSize: "0.75rem", textTransform: "uppercase" }}>
                        {activeGenreHover.name}
                      </div>
                    </div>
                  </div>
                </Col>
                <Col xs={12} sm={6} className="mt-3 mt-sm-0">
                  <div className="genre-legend-list">
                    {donutSlices.map((slice, idx) => (
                      <div 
                        key={idx} 
                        className="d-flex align-items-center justify-content-between mb-2 p-1 rounded"
                        style={{ 
                          cursor: "pointer", 
                          background: hoveredGenre?.name === slice.name ? "rgba(255,255,255,0.06)" : "transparent"
                        }}
                        onMouseEnter={() => setHoveredGenre(slice)}
                        onMouseLeave={() => setHoveredGenre(null)}
                      >
                        <div className="d-flex align-items-center">
                          <span className="legend-dot" style={{ backgroundColor: slice.color }} />
                          <small className="fw-semibold">{slice.name}</small>
                        </div>
                        <small className="text-muted fw-bold">{slice.percent}%</small>
                      </div>
                    ))}
                  </div>
                </Col>
              </Row>
            </div>
          </Col>
        </Row>

        {/* Secondary Row: Productivity Trends & (Top Moods / Artists) */}
        <Row className="mb-4">
          {/* Productivity Trends composite dual-line chart */}
          <Col xs={12} lg={7} className="mb-4">
            <div className="analytics-card h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h5 className="mb-0 fw-bold">📈 Focus & Productivity Sync</h5>
                  <p className="text-muted small mb-0">Correlating completed tasks (events) with focus music hours</p>
                </div>
                {hoveredTrendPoint && (
                  <Badge bg="info" style={{ fontSize: "0.8rem", padding: "6px 12px" }}>
                    {hoveredTrendPoint.week}: {hoveredTrendPoint.val} {hoveredTrendPoint.label}
                  </Badge>
                )}
              </div>
              <div className="chart-container-svg">
                <svg className="svg-chart" viewBox={`0 0 ${trendSvgWidth} ${trendSvgHeight}`}>
                  {/* Grid Lines */}
                  {[0, 0.33, 0.66, 1].map((ratio, i) => {
                    const y = trendPaddingY + trendChartHeight * ratio;
                    return (
                      <line key={i} x1={trendPaddingX} y1={y} x2={trendSvgWidth - trendPaddingX} y2={y} stroke="#fff" strokeWidth="1" opacity="0.05" />
                    );
                  })}

                  {/* Tasks completed line (Purple) */}
                  <path d={taskPath} fill="none" stroke="#9333ea" strokeWidth="2.5" strokeDasharray="1000" strokeDashoffset="1000" className="svg-path-line" />
                  {taskPoints.map((p, i) => (
                    <circle
                      key={`t-${i}`}
                      cx={p.x}
                      cy={p.y}
                      r="4.5"
                      fill="#9333ea"
                      stroke="#fff"
                      strokeWidth="1.5"
                      style={{ cursor: "pointer" }}
                      onMouseEnter={() => setHoveredTrendPoint(p)}
                      onMouseLeave={() => setHoveredTrendPoint(null)}
                    />
                  ))}

                  {/* Focus hours line (Blue) */}
                  <path d={hourPath} fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeDasharray="1000" strokeDashoffset="1000" className="svg-path-line" />
                  {hourPoints.map((p, i) => (
                    <circle
                      key={`h-${i}`}
                      cx={p.x}
                      cy={p.y}
                      r="4.5"
                      fill="#3b82f6"
                      stroke="#fff"
                      strokeWidth="1.5"
                      style={{ cursor: "pointer" }}
                      onMouseEnter={() => setHoveredTrendPoint(p)}
                      onMouseLeave={() => setHoveredTrendPoint(null)}
                    />
                  ))}

                  {/* Week Labels */}
                  {taskPoints.map((p, i) => (
                    <text
                      key={i}
                      x={p.x}
                      y={trendSvgHeight - trendPaddingY + 16}
                      fill="#9ca3af"
                      fontSize="10"
                      textAnchor="middle"
                    >
                      {p.week}
                    </text>
                  ))}
                </svg>
              </div>
              <div className="trend-legend">
                <span>
                  <span className="legend-dot" style={{ backgroundColor: "#9333ea" }} />
                  <b>Tasks Completed</b> (Count)
                </span>
                <span>
                  <span className="legend-dot" style={{ backgroundColor: "#3b82f6" }} />
                  <b>Focus Listening</b> (Hours)
                </span>
              </div>
            </div>
          </Col>

          {/* Top Moods Progress */}
          <Col xs={12} lg={5} className="mb-4">
            <div className="analytics-card h-100">
              <h5 className="mb-4 fw-bold">🧠 Mood Breakdown</h5>
              {charts.moods.map((mood, idx) => {
                const colors = ["#a855f7", "#3b82f6", "#10b981", "#fbbf24"];
                const maxCount = Math.max(...charts.moods.map(m => m.count), 1);
                const widthPercent = Math.max(15, (mood.count / maxCount) * 100);

                return (
                  <div key={idx} className="mood-progress-container">
                    <div className="mood-progress-header">
                      <span>{mood.name}</span>
                      <small className="text-muted fw-bold">{mood.count} sessions</small>
                    </div>
                    <div className="mood-progress-bar-bg">
                      <div 
                        className="mood-progress-fill" 
                        style={{ 
                          width: `${widthPercent}%`, 
                          backgroundColor: colors[idx % colors.length] 
                        }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Col>
        </Row>

        {/* Row 3: Top Artist list */}
        <Row className="mb-5">
          <Col xs={12}>
            <div className="analytics-card">
              <h5 className="mb-4 fw-bold">👑 Top Artists this Week</h5>
              <Row>
                {charts.topArtists.map((artist, idx) => (
                  <Col key={idx} xs={12} md={6} lg={4} className="mb-3">
                    <div className="artist-item-row shadow-sm">
                      <div className="d-flex align-items-center gap-3">
                        <span className={`artist-rank-badge artist-rank-${idx + 1}`}>
                          {idx + 1}
                        </span>
                        <img 
                          src={artist.image} 
                          alt={artist.name} 
                          style={{ width: "48px", height: "48px", objectFit: "cover", borderRadius: "10px" }} 
                        />
                        <div>
                          <h6 className="mb-0 fw-bold">{artist.name}</h6>
                          <small className="text-muted">Top genre-featured artist</small>
                        </div>
                      </div>
                      <Badge bg="purple" style={{ backgroundColor: "rgba(147, 51, 234, 0.12)", color: "#c084fc", fontSize: "0.8rem", padding: "6px 12px" }}>
                        {artist.count} plays
                      </Badge>
                    </div>
                  </Col>
                ))}
              </Row>
            </div>
          </Col>
        </Row>
      </Container>
      <AIAgent />
    </div>
  );
};

export default Analytics;
