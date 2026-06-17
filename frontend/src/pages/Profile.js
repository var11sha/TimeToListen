import React, { useState, useEffect } from "react";
import { Container, Row, Col, Card, Form, Button, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import ThemeToggle from "../components/ThemeToggle";
import AIAgent from "../components/AIAgent";
import { useTheme } from "../context/ThemeContext";
import "../css/profile.css";

const Profile = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [stats, setStats] = useState({
    eventsCount: 0,
    historyCount: 0,
    favoriteGenre: "None yet",
    favoriteArtist: "None yet"
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  // Load profile details and statistics
  const fetchProfile = async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/auth/profile", {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (response.ok) {
        setProfileData(data.user);
        setStats(data.stats);
        setFormData({
          name: data.user.name,
          email: data.user.email,
          password: "",
          confirmPassword: ""
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Session Expired",
          text: data.message || "Please login again.",
          confirmButtonColor: "#3085d6"
        });
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        navigate("/login");
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      Swal.fire({
        icon: "error",
        title: "Server Error",
        text: "Could not fetch profile details at this time."
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password && formData.password !== formData.confirmPassword) {
      Swal.fire({
        icon: "warning",
        title: "Validation Error",
        text: "Passwords do not match!"
      });
      return;
    }

    setUpdating(true);
    const token = localStorage.getItem("authToken");

    try {
      const response = await fetch("http://localhost:5000/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password || undefined
        })
      });

      const data = await response.json();

      if (response.ok) {
        Swal.fire({
          icon: "success",
          title: "Profile Updated",
          text: "Your profile has been updated successfully!",
          timer: 2000,
          showConfirmButton: false
        });

        // Sync local storage user details
        localStorage.setItem("user", JSON.stringify(data.user));
        
        // Refresh component state
        setProfileData(data.user);
        setFormData(prev => ({
          ...prev,
          password: "",
          confirmPassword: ""
        }));
      } else {
        Swal.fire({
          icon: "error",
          title: "Update Failed",
          text: data.message || "Failed to update profile details."
        });
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      Swal.fire({
        icon: "error",
        title: "Server Error",
        text: "Something went wrong while saving changes."
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-loading-screen">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3">Loading your profile vibe...</p>
      </div>
    );
  }

  // Generate avatar initials
  const initials = profileData?.name
    ? profileData.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  // Format joined date
  const joinedDate = profileData?.createdAt
    ? new Date(profileData.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
      })
    : "Unknown Date";

  return (
    <>
      <div className={`profile-page-wrapper ${theme}`}>
        <Container className="py-5">
          {/* Header row */}
          <Row className="mb-4 align-items-center">
            <Col xs={6}>
              <Button variant="outline-primary" onClick={() => navigate("/")} className="d-flex align-items-center gap-2">
                ← Dashboard
              </Button>
            </Col>
            <Col xs={6} className="d-flex justify-content-end align-items-center gap-3">
              <ThemeToggle />
            </Col>
          </Row>

          <Row className="g-4">
            {/* Left side card - Profile Information */}
            <Col lg={4}>
              <Card className="profile-card shadow border-0 text-center glass-card">
                <Card.Body className="py-5">
                  <div className="profile-avatar-circle mx-auto mb-4">
                    {initials}
                  </div>
                  <h3 className="profile-name mb-1">{profileData?.name}</h3>
                  <p className="profile-email text-muted mb-3">{profileData?.email}</p>
                  
                  <div className="profile-badge-role mb-4">
                    <span className="badge rounded-pill bg-primary px-3 py-2 text-uppercase">
                      {profileData?.role || "User"}
                    </span>
                  </div>

                  <hr className="my-4" />

                  <div className="text-start px-3">
                    <div className="mb-2">
                      <small className="text-muted d-block">Member Since</small>
                      <strong className="profile-info-text">{joinedDate}</strong>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>

            {/* Right side - Stats and Edit Form */}
            <Col lg={8}>
              {/* Statistics Row */}
              <Row className="g-3 mb-4">
                <Col sm={6} md={3}>
                  <Card className="stat-card border-0 shadow-sm glass-card text-center h-100">
                    <Card.Body>
                      <div className="stat-icon mb-2">📅</div>
                      <h3 className="stat-value text-primary mb-1">{stats.eventsCount}</h3>
                      <small className="text-muted">Events Tasked</small>
                    </Card.Body>
                  </Card>
                </Col>
                <Col sm={6} md={3}>
                  <Card className="stat-card border-0 shadow-sm glass-card text-center h-100">
                    <Card.Body>
                      <div className="stat-icon mb-2">🎵</div>
                      <h3 className="stat-value text-success mb-1">{stats.historyCount}</h3>
                      <small className="text-muted">Songs Played</small>
                    </Card.Body>
                  </Card>
                </Col>
                <Col sm={6} md={3}>
                  <Card className="stat-card border-0 shadow-sm glass-card text-center h-100">
                    <Card.Body>
                      <div className="stat-icon mb-2">🎧</div>
                      <h3 className="stat-value text-warning mb-1 text-truncate" title={stats.favoriteGenre}>
                        {stats.favoriteGenre}
                      </h3>
                      <small className="text-muted">Top Genre</small>
                    </Card.Body>
                  </Card>
                </Col>
                <Col sm={6} md={3}>
                  <Card className="stat-card border-0 shadow-sm glass-card text-center h-100">
                    <Card.Body>
                      <div className="stat-icon mb-2">🎤</div>
                      <h3 className="stat-value text-info mb-1 text-truncate" title={stats.favoriteArtist}>
                        {stats.favoriteArtist}
                      </h3>
                      <small className="text-muted">Top Artist</small>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Edit Details Card */}
              <Card className="shadow border-0 glass-card">
                <Card.Body className="p-4">
                  <h4 className="card-title mb-4">Edit Profile Info</h4>
                  <Form onSubmit={handleSubmit}>
                    <Row className="g-3">
                      {/* Name input */}
                      <Col md={6}>
                        <Form.Group controlId="profileName">
                          <Form.Label>Full Name</Form.Label>
                          <Form.Control
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Enter your name"
                            required
                          />
                        </Form.Group>
                      </Col>

                      {/* Email input */}
                      <Col md={6}>
                        <Form.Group controlId="profileEmail">
                          <Form.Label>Email Address</Form.Label>
                          <Form.Control
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="Enter email address"
                            required
                          />
                        </Form.Group>
                      </Col>

                      {/* Password input */}
                      <Col md={6}>
                        <Form.Group controlId="profilePassword">
                          <Form.Label>New Password (Optional)</Form.Label>
                          <Form.Control
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Min 6 characters"
                          />
                        </Form.Group>
                      </Col>

                      {/* Confirm Password input */}
                      <Col md={6}>
                        <Form.Group controlId="profileConfirmPassword">
                          <Form.Label>Confirm New Password</Form.Label>
                          <Form.Control
                            type="password"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder="Repeat new password"
                          />
                        </Form.Group>
                      </Col>
                    </Row>

                    <div className="mt-4 text-end">
                      <Button
                        type="submit"
                        variant="primary"
                        className="px-4 d-inline-flex align-items-center justify-content-center"
                        disabled={updating}
                      >
                        {updating ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Updating...
                          </>
                        ) : (
                          "Save Changes"
                        )}
                      </Button>
                    </div>
                  </Form>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </div>
      <AIAgent />
    </>
  );
};

export default Profile;
