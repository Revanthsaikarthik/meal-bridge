import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import APMap from "../components/APMap.jsx";
import TextType from "../components/TextType";
import "../styles/TextType.css";
import "../styles/HomePage.css";
import cityLocations from "../Data/cityLocations.jsx";
import { cities } from '../Data/data.jsx';
import { Row, Col, Card, Input, Select, Button, Rate, Tag, Alert, Slider, Skeleton, Tooltip, Badge, message } from "antd";
import { 
  FilterOutlined, 
  StarOutlined,
  StarFilled,
  SortAscendingOutlined, 
  SortDescendingOutlined, 
  CloseOutlined, 
  RadiusSettingOutlined,
  SearchOutlined,
  EnvironmentOutlined,
  CalendarOutlined,
  HeartOutlined,
  GlobalOutlined,
  TeamOutlined,
  ArrowsAltOutlined,
  ShrinkOutlined,
  UserOutlined,
  CompassOutlined
} from "@ant-design/icons";

const { Search } = Input;
const { Option } = Select;

const getDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const HomePage = () => {
  const navigate = useNavigate();
  const [ngos, setNGOs] = useState([]);
  const [filteredNGOs, setFilteredNGOs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState("all");
  const [sortBy, setSortBy] = useState("rating");
  const [sortOrder, setSortOrder] = useState("desc");
  const [mapClickedPos, setMapClickedPos] = useState(null);
  const [mapFilteredCities, setMapFilteredCities] = useState([]);
  const [isMapFilterActive, setIsMapFilterActive] = useState(false);
  const [mapRadius, setMapRadius] = useState(25);
  const [isMapWindowOpen, setIsMapWindowOpen] = useState(false);
  const [mapWindowPosition, setMapWindowPosition] = useState({ x: 50, y: 50 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [mapWindowSize, setMapWindowSize] = useState({ width: 400, height: 500 });
  const [cardHovered, setCardHovered] = useState(null);

  const getCurrentUser = useCallback(async () => {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        setUser(user);
        return;
      }
      
      const sessionUser = sessionStorage.getItem('user');
      if (sessionUser) {
        const user = JSON.parse(sessionUser);
        setUser(user);
        return;
      }
      
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (!token) {
          setUser(null);
          return;
        }
        
        const res = await axios.post("/api/v1/user/getUserData", {}, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        
        if (res.data.success) {
          setUser(res.data.data);
          localStorage.setItem('user', JSON.stringify(res.data.data));
          return;
        }
      } catch (apiError) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        localStorage.removeItem('user');
        sessionStorage.removeItem('user');
      }
      
      setUser(null);
    } catch (error) {
      setUser(null);
    }
  }, []);

  const getUserData = useCallback(async () => {
    try {
      const res = await axios.get("/api/v1/ngo/getAllNGOs");
      if (res.data.success) {
        const ngosWithUserIds = res.data.data.map(ngo => ({
          ...ngo,
          userId: ngo.userId?._id || ngo.userId
        }));
        
        setNGOs(ngosWithUserIds);
        setFilteredNGOs(ngosWithUserIds);
      } else {
        setError("Failed to fetch NGOs.");
      }
    } catch (err) {
      setError("Failed to fetch NGOs. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getUserData();
    getCurrentUser();
  }, [getUserData, getCurrentUser]);

  // synchronize all TextType instances to start together and re-start every 5 seconds
  useEffect(() => {
    const fire = () => window.dispatchEvent(new Event('textTypeSync'));
    // initial fire so all components start together
    fire();
    const id = setInterval(fire, 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let result = [...ngos];

    if (searchTerm) {
      result = result.filter(ngo =>
        (ngo.ngoName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (ngo.description || "").toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedCity !== "all") {
      result = result.filter(ngo => 
        ngo.city && ngo.city.toLowerCase() === selectedCity.toLowerCase()
      );
    }

    if (isMapFilterActive) {
      if (mapFilteredCities.length > 0) {
        // mapFilteredCities now contains NGO ids (strings). Filter using those ids.
        result = result.filter(ngo => mapFilteredCities.includes(ngo._id?.toString()));
      } else {
        result = [];
      }
    }

    switch (sortBy) {
      case "rating":
        result.sort((a,b) => sortOrder === "desc" ? (b.rating || 0) - (a.rating || 0) : (a.rating || 0) - (b.rating || 0));
        break;
      case "name":
        result.sort((a,b) => sortOrder === "desc" ? b.ngoName.localeCompare(a.ngoName) : a.ngoName.localeCompare(b.ngoName));
        break;
      case "year":
        result.sort((a,b) => {
          const ya = a.establishedYear || 0;
          const yb = b.establishedYear || 0;
          return sortOrder === "desc" ? yb - ya : ya - yb;
        });
        break;
      default:
        break;
    }

    setFilteredNGOs(result);
  }, [ngos, searchTerm, selectedCity, sortBy, sortOrder, mapFilteredCities, isMapFilterActive]);

  const handleMapSelect = useCallback(({ lat, lng }) => {
    const pos = { lat, lng };
    setMapClickedPos(pos);
    // reuse computeNearby to set filtered NGOs (see computeNearby definition below)
    computeNearby(pos);
  }, [mapRadius, selectedCity, ngos]);

  // computeNearby: shared logic to calculate NGOs within `mapRadius` of a lat/lng
  const computeNearby = useCallback((pos) => {
    if (!pos) {
      setMapFilteredCities([]);
      setIsMapFilterActive(false);
      return;
    }

    const { lat, lng } = pos;

    const nearbyNGOIds = ngos
      .filter(ngo => {
        if (ngo.latitude == null || ngo.longitude == null) return false;
        const distance = getDistanceKm(lat, lng, Number(ngo.latitude), Number(ngo.longitude));
        return distance <= mapRadius;
      })
      .map(ngo => ngo._id?.toString());

    setMapFilteredCities(nearbyNGOIds);
    setIsMapFilterActive(true);

    if (selectedCity !== "all") {
      setSelectedCity("all");
    }
  }, [mapRadius, ngos, selectedCity]);

  useEffect(() => {
    if (mapClickedPos) {
      computeNearby(mapClickedPos);
    }
  }, [mapRadius, mapClickedPos, ngos, computeNearby]);

  const clearMapFilter = useCallback(() => {
    setMapClickedPos(null);
    setMapFilteredCities([]);
    setIsMapFilterActive(false);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchTerm("");
    setSelectedCity("all");
    setSortBy("rating");
    setSortOrder("desc");
    setMapRadius(25);
    clearMapFilter();
  }, [clearMapFilter]);

  const toggleSortOrder = useCallback(() => setSortOrder(prev => prev === "asc" ? "desc" : "asc"), []);
  const getSortOrderIcon = () => sortOrder === "asc" ? <SortAscendingOutlined /> : <SortDescendingOutlined />;

  const isOwnNGO = useCallback((ngo) => {
    if (!user || !ngo || !ngo.userId) return false;
    const userIdStr = user._id?.toString();
    const ngoUserIdStr = ngo.userId?.toString();
    return userIdStr && ngoUserIdStr && userIdStr === ngoUserIdStr;
  }, [user]);

  const isDonateDisabled = useCallback((ngo) => {
    // admins should have donation action disabled but should NOT be marked as "Your NGO"
    if (user?.isAdmin) return true;
    return isOwnNGO(ngo);
  }, [user, isOwnNGO]);

  const handleDonateNow = useCallback((ngo) => {
    if (user && ngo.userId && user._id?.toString() === ngo.userId?.toString()) {
      message.warning("🚫 You cannot donate to your own NGO.");
      return;
    }
    
    if (user && user.isNGO && user._id?.toString() === ngo.userId?.toString()) {
      message.warning("🚫 As an NGO owner, you cannot donate to your own organization.");
      return;
    }
    
    navigate("/donate-now", { state: { ngoId: ngo._id } });
  }, [user, navigate]);

  const handleGetDirections = useCallback((ngo, e) => {
    e.stopPropagation(); // Prevent card click event
    
    if (!ngo.latitude || !ngo.longitude) {
      message.error("📍 Location not available for this NGO.");
      return;
    }

    // Get user's current location
    if (navigator.geolocation) {
      message.loading({ content: "🧭 Getting your location...", key: 'location' });
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLng = position.coords.longitude;
          
          // Open Google Maps with directions
          const url = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${ngo.latitude},${ngo.longitude}&travelmode=driving`;
          
          message.success({ content: "🗺️ Opening directions in Google Maps...", key: 'location', duration: 2 });
          window.open(url, '_blank');
        },
        (error) => {
          message.error({ content: "❌ Unable to get your location. Please enable location services.", key: 'location' });
          console.error("Geolocation error:", error);
          
          // Fallback: Open Google Maps with just the destination
          const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${ngo.latitude},${ngo.longitude}`;
          window.open(fallbackUrl, '_blank');
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      message.error("📍 Geolocation is not supported by your browser.");
      // Fallback: Open Google Maps with just the destination
      const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${ngo.latitude},${ngo.longitude}`;
      window.open(fallbackUrl, '_blank');
    }
  }, []);

  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('.map-window-header')) {
      setIsDragging(true);
      setDragOffset({
        x: e.clientX - mapWindowPosition.x,
        y: e.clientY - mapWindowPosition.y
      });
    }
  }, [mapWindowPosition]);

  const handleMouseMove = useCallback((e) => {
    if (isDragging) {
      setMapWindowPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y
      });
    }
  }, [isDragging, dragOffset]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const toggleMapWindow = useCallback(() => {
    setIsMapWindowOpen(!isMapWindowOpen);
  }, [isMapWindowOpen]);

  const radiusOptions = [
    { value: 5, label: "5 km" },
    { value: 10, label: "10 km" },
    { value: 20, label: "20 km" },
    { value: 25, label: "25 km" }
  ];

  const renderSkeletons = () => {
    return Array.from({ length: 8 }).map((_, index) => (
      <Col key={index} xs={24} sm={12} lg={8} xl={6} style={{ padding: '8px' }}>
        <Card style={{ borderRadius: '10px', height: '280px' }}>
          <Skeleton active paragraph={{ rows: 3 }} />
        </Card>
      </Col>
    ));
  };

  const NGOCard = ({ ngo }) => {
    const own = isOwnNGO(ngo);
    const disabled = isDonateDisabled(ngo);

    return (
      <Card 
        hoverable 
        onMouseEnter={() => setCardHovered(ngo._id)}
        onMouseLeave={() => setCardHovered(null)}
        onClick={() => { if (!disabled) handleDonateNow(ngo); }}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !disabled) { handleDonateNow(ngo); } }}
        tabIndex={!disabled ? 0 : -1}
        className="ngo-card"
        style={{ cursor: !disabled ? 'pointer' : 'default' }}
        bodyStyle={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}
      >
        {own && (
          <div className="own-ngo-badge">
            <UserOutlined />
            Your NGO
          </div>
        )}

        <div className="ngo-card-header">
          <div className="ngo-title-container">
            <h3 className={`ngo-title ${own ? 'own-ngo' : ''}`}>
              {ngo.ngoName}
            </h3>
            <div className="rating-and-directions">
              <Tooltip title={`Rating: ${ngo.rating?.toFixed(1) || '0.0'}`}>
                <div className="rating-badge">
                  <StarOutlined className="rating-icon" />
                  <span className="rating-text">
                    {ngo.rating?.toFixed(1) || '0.0'}
                  </span>
                </div>
              </Tooltip>
              
              {/* Directions button below rating badge */}
              {(ngo.latitude && ngo.longitude) && (
                <Tooltip title="Get directions to this NGO">
                  <Button
                    type="primary"
                    icon={<CompassOutlined />}
                    onClick={(e) => handleGetDirections(ngo, e)}
                    className="directions-button"
                    size="small"
                  >
                    Directions
                  </Button>
                </Tooltip>
              )}
            </div>
          </div>
          
          <Rate 
            disabled 
            allowHalf
            value={ngo.rating || 0} 
            className="ngo-rating" 
            character={<StarFilled />}
          />
        </div>

        <div className="ngo-card-content">
          <div className="ngo-info-item">
            <EnvironmentOutlined className="info-icon" />
            <div className="info-content">
              <strong className="info-label">City : </strong>
              <span className="info-value">
                {ngo.city}
              </span>
            </div>
          </div>
        </div>

        <div className="ngo-card-footer" aria-hidden={disabled}>
          {disabled ? (
            <div className="ngo-footer-note">
              {user?.isAdmin ? 'You are an admin' : 'Your NGO'}
            </div>
          ) : (
            <div className="ngo-footer-cta">

            </div>
          )}
        </div>
      </Card>
    );
  };

  return (
    <Layout>
      <div className="homepage-container">
        {isMapWindowOpen && (
          <div
            className="map-window"
            style={{
              left: `${mapWindowPosition.x}px`,
              top: `${mapWindowPosition.y}px`,
              width: `${mapWindowSize.width}px`,
              height: `${mapWindowSize.height}px`,
              cursor: isDragging ? 'grabbing' : 'default'
            }}
            onMouseDown={handleMouseDown}
          >
            <div 
              className="map-window-header"
            >
              <div className="map-window-title">
                <GlobalOutlined />
                <span>Explore NGOs on Map</span>
              </div>
              <div className="map-window-controls">
                <Tooltip title="Minimize">
                  <Button
                    type="text"
                    icon={<ShrinkOutlined />}
                    onClick={toggleMapWindow}
                    className="map-control-button"
                    size="small"
                  />
                </Tooltip>
              </div>
            </div>

            <div className="map-window-content">
              <div className="radius-controls">
                <div className="radius-header">
                  <div className="radius-label">
                    <RadiusSettingOutlined />
                    <span>Search Radius:</span>
                  </div>
                  <span className="radius-value">
                    {mapRadius} km
                  </span>
                </div>
                
                <Slider
                  min={5}
                  max={25}
                  step={5}
                  value={mapRadius}
                  onChange={setMapRadius}
                  className="radius-slider"
                  tooltip={{ formatter: (value) => `${value} km` }}
                  trackStyle={{ background: '#ff7875' }}
                  handleStyle={{ borderColor: '#ff7875' }}
                />
                
                <div className="radius-buttons">
                  {radiusOptions.map(option => (
                    <Button
                      key={option.value}
                      size="small"
                      type={mapRadius === option.value ? "primary" : "default"}
                      onClick={() => setMapRadius(option.value)}
                      className="radius-button"
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="map-container">
                <APMap
                  selectedPosition={mapClickedPos}
                  radiusKm={mapRadius}
                  onSelect={handleMapSelect}
                  cityLocations={cityLocations}
                  mapFilteredCities={mapFilteredCities}
                  ngos={ngos}
                />
              </div>

              <div className="map-alert-container">
                {isMapFilterActive ? (
                  <Alert 
                    message={
                      <span>
                        <strong>📍 Map Filter Active</strong> - 
                        {mapFilteredCities.length > 0 ? (
                          `Showing ${mapFilteredCities.length} NGOs within ${mapRadius}km`
                        ) : (
                          `No NGOs found within ${mapRadius}km radius`
                        )}
                      </span>
                    }
                    type={mapFilteredCities.length > 0 ? "success" : "warning"}
                    showIcon
                    className="map-alert"
                    action={
                      <Button 
                        onClick={clearMapFilter} 
                        icon={<CloseOutlined />}
                        type="text"
                        size="small"
                        className="alert-close-button"
                      />
                    }
                  />
                ) : (
                  <Alert 
                    message={`🗺️ Click on map to filter NGOs within ${mapRadius} km`}
                    type="info"
                    showIcon
                    className="map-alert"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {!isMapWindowOpen && (
          <Button
            type="primary"
            icon={<GlobalOutlined />}
            onClick={toggleMapWindow}
            className="map-toggle-button"
          />
        )}

        <div className="homepage-hero">
          <h1 className="homepage-hero-title">
            <TextType
              text={"MEAL BRIDGE"}
              typingSpeed={80}
              pauseDuration={10000}
              className="home-typing"
            />
          </h1>
          <h4>Connecting Compassion with Communities</h4>
          <p>Discover NGOs near you and make a difference today</p>
        </div>

        <Card className="filters-card">
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} sm={12} md={6}>
              <Search
                placeholder="Search NGOs by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                allowClear
                enterButton={<SearchOutlined />}
                className="search-input"
                size="large"
              />
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Tooltip title={isMapFilterActive ? "Map filter is active - clear it to use city filter" : "Filter by city"}>
                <Select
                  value={selectedCity}
                  onChange={setSelectedCity}
                  className="city-select"
                  placeholder="Filter by City"
                  showSearch
                  filterOption={(input, option) => 
                    option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                  }
                  disabled={isMapFilterActive}
                  size="large"
                  suffixIcon={<EnvironmentOutlined />}
                >
                  <Option value="all">All Cities</Option>
                  {cities.map(city => (
                    <Option key={city} value={city}>{city}</Option>
                  ))}
                </Select>
              </Tooltip>
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Select 
                value={sortBy} 
                onChange={setSortBy} 
                className="sort-select"
                placeholder="Sort by"
                size="large"
              >
                <Option value="rating"><StarOutlined /> Rating</Option>
                <Option value="name">Name</Option>
                <Option value="year"><CalendarOutlined /> Established Year</Option>
              </Select>
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Button 
                onClick={toggleSortOrder} 
                icon={getSortOrderIcon()} 
                className="sort-order-button"
                size="large"
                type={sortOrder === "desc" ? "primary" : "default"}
              >
                {sortOrder === "asc" ? "Ascending" : "Descending"}
              </Button>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <div className="filter-controls">
                <Button 
                  onClick={resetFilters} 
                  icon={<FilterOutlined />}
                  size="large"
                  type="default"
                  className="reset-button"
                >
                  Reset Filters
                </Button>
                <Badge 
                  count={filteredNGOs.length} 
                  showZero 
                  className="ngo-count-badge"
                >
                  <span className="ngo-count-text">
                    NGOs Found
                  </span>
                </Badge>
              </div>
            </Col>
          </Row>

          {(isMapFilterActive || selectedCity !== "all" || searchTerm) && (
            <div className="active-filters">
              <div className="filters-list">
                <span className="filters-label">Active filters:</span>
                {searchTerm && (
                  <Tag 
                    closable 
                    onClose={() => setSearchTerm("")}
                    color="blue"
                    className="filter-tag"
                  >
                    🔍 {searchTerm}
                  </Tag>
                )}
                {selectedCity !== "all" && (
                  <Tag 
                    closable 
                    onClose={() => setSelectedCity("all")}
                    color="green"
                    className="filter-tag"
                  >
                    <EnvironmentOutlined /> {selectedCity}
                  </Tag>
                )}
                {isMapFilterActive && (
                  <Tag 
                    closable 
                    onClose={clearMapFilter}
                    color={mapFilteredCities.length > 0 ? "orange" : "red"}
                    className="filter-tag"
                  >
                    🗺️ {mapFilteredCities.length > 0 
                      ? `${mapFilteredCities.length} NGOs within ${mapRadius}km`
                      : `No NGOs within ${mapRadius}km`
                    }
                  </Tag>
                )}
              </div>
            </div>
          )}
        </Card>

        <Card className="ngos-card">
          <div className="ngos-card-header">
            <div className="ngos-header-content">
              <TeamOutlined className="ngos-header-icon" />
              <div>
                <h3 className="ngos-header-title">Available NGOs</h3>
                <p className="ngos-header-subtitle">
                  {filteredNGOs.length} organizations ready to make a difference
                </p>
              </div>
            </div>
          </div>

          <div className="ngos-card-content">
            {loading ? (
              <Row gutter={[16, 16]} className="skeleton-row">
                {renderSkeletons()}
              </Row>
            ) : error ? (
              <div className="error-container">
                <div className="error-icon">⚠️</div>
                <h3 className="error-title">Unable to Load NGOs</h3>
                <p className="error-message">{error}</p>
                <Button type="primary" onClick={getUserData} size="large">
                  Try Again
                </Button>
              </div>
            ) : (
              <>
                <Row gutter={[16, 16]} className="ngos-row">
                  {filteredNGOs.map((ngo, index) => (
                    <Col key={ngo._id} xs={24} sm={12} lg={8} xl={6} className="ngo-col">
                      <NGOCard ngo={ngo} />
                    </Col>
                  ))}
                </Row>

                {filteredNGOs.length === 0 && !loading && (
                  <div className="no-results">
                    <div className="no-results-icon">🔍</div>
                    <h3 className="no-results-title">No NGOs Found</h3>
                    <p className="no-results-message">
                      {isMapFilterActive && mapFilteredCities.length === 0 
                        ? `No NGOs found within ${mapRadius}km radius. Try increasing the search radius.`
                        : 'Try adjusting your search criteria or filters to see more results.'
                      }
                    </p>
                    <Button type="primary" onClick={resetFilters} size="large" className="reset-filters-button">
                      Reset All Filters 
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default HomePage;