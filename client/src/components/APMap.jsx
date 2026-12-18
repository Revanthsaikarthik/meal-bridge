import React, { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Circle, Popup, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "../styles/APMap.css";
import L from "leaflet";
import { Card, Button, Tag, message } from "antd";
import { EnvironmentOutlined, ZoomInOutlined, AimOutlined, UpOutlined, DownOutlined, LeftOutlined, RightOutlined } from "@ant-design/icons";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const createCityIcon = (isSelected = false) => {
  const classes = isSelected ? 'city-icon city-icon--selected' : 'city-icon';
  const size = isSelected ? 28 : 24;
  return L.divIcon({
    html: `<div class="${classes}">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="${isSelected ? '#ff0000' : '#dc143c'}" stroke="#fff" stroke-width="1"/>
      </svg>
    </div>`,
    className: "custom-city-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
  });
};

const createUserLocationIcon = () => {
  return L.divIcon({
    html: `<div class="user-location-dot"></div>`,
    className: "user-location-marker",
    iconSize: [16, 16],
  });
};

// Forward raw map click coordinates to parent; do not snap to predefined city points.
const MapClickHandler = ({ onSelect /*, cityLocations (unused) */ }) => {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      // Send the exact clicked coordinates so the caller can compute accurate distances
      onSelect({ lat, lng });
    }
  });
  return null;
};

const MapController = ({ selectedPosition, cityLocations, mapFilteredCities, userLocation, ngos = [] }) => {
  const map = useMap();

  useEffect(() => {
    if (selectedPosition || userLocation) {
      const group = new L.FeatureGroup();
      
      if (selectedPosition) {
        group.addLayer(L.marker([selectedPosition.lat, selectedPosition.lon || selectedPosition.lng]));
      }
      
      if (userLocation) {
        group.addLayer(L.marker([userLocation.lat, userLocation.lng]));
      }
      // Include NGO markers in fit bounds so map can zoom to show NGOs + selection
      ngos.forEach(ngo => {
        if (ngo?.latitude != null && ngo?.longitude != null) {
          group.addLayer(L.marker([Number(ngo.latitude), Number(ngo.longitude)]));
        }
      });

      if (group.getLayers().length > 0) {
        map.fitBounds(group.getBounds().pad(0.1), { maxZoom: 10 });
      }
    }
  }, [selectedPosition, cityLocations, mapFilteredCities, userLocation, ngos, map]);

  return null;
};

// Render NGO markers as pins. Highlights markers whose ids are present in `mapFilteredCities` (these are NGO ids).
const CityMarkers = ({ ngos = [], mapFilteredCities = [], selectedPosition, onCityClick }) => {
  return (
    <>
      {ngos.map((ngo, index) => {
        if (ngo.latitude == null || ngo.longitude == null) return null;

        const isSelected = selectedPosition && (
          Number(ngo.latitude) === Number(selectedPosition.lat) &&
          Number(ngo.longitude) === Number(selectedPosition.lon || selectedPosition.lng)
        );

        const isFiltered = mapFilteredCities && mapFilteredCities.length > 0 && mapFilteredCities.includes(ngo._id?.toString());

        return (
          <Marker
            key={ngo._id || `${ngo.ngoName}-${index}`}
            position={[Number(ngo.latitude), Number(ngo.longitude)]}
            icon={createCityIcon(isSelected || isFiltered)}
            eventHandlers={{
              click: () => onCityClick(ngo),
              mouseover: (e) => e.target.openPopup(),
              mouseout: (e) => e.target.closePopup()
            }}
          >
            <Popup>
              <div className="apmap-popup-content">
                <h4 className="apmap-popup-title">
                  <EnvironmentOutlined /> {ngo.ngoName}
                </h4>
                <div className="apmap-popup-meta">
                  {ngo.city && <div>{ngo.city}</div>}
                  <div>Lat: {Number(ngo.latitude).toFixed(4)} • Lng: {Number(ngo.longitude).toFixed(4)}</div>
                </div>
                <div className="apmap-popup-actions">
                  <Button
                    type="primary"
                    size="small"
                    onClick={() => {
                      onCityClick(ngo);
                    }}
                  >
                    Focus
                  </Button>
                </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
};

const APMap = ({ 
  selectedPosition, 
  radiusKm = 100, 
  onSelect, 
  cityLocations = [],
  mapFilteredCities = [],
  ngos = [],
  readOnly = false
}) => {
  const mapRef = useRef();
  const location = useLocation();
  const isHomePage = location?.pathname === "/";
  const [userLocation, setUserLocation] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  const center = [15.9129, 79.7400];
  const getUserLocation = () => {
    if (!navigator.geolocation) {
      message.error("Geolocation is not supported by this browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const userLoc = {
          lat: latitude,
          lng: longitude
        };
        setUserLocation(userLoc);
        setIsLocating(false);
        message.success("Location found! Auto-selecting for filtering.");
        onSelect(userLoc);
      },
      (error) => {
        setIsLocating(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message.error("Location access denied. Please enable location permissions.");
            break;
          case error.POSITION_UNAVAILABLE:
            message.error("Location information unavailable.");
            break;
          case error.TIMEOUT:
            message.error("Location request timed out.");
            break;
          default:
            message.error("An unknown error occurred while getting location.");
            break;
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  const handleCityClick = (ngo) => {
    onSelect({ lat: Number(ngo.latitude), lng: Number(ngo.longitude) });
  };

  const fitToAndhraPradesh = () => {
    if (mapRef.current) {
      const bounds = new L.LatLngBounds([12.6, 76.8], [19.8, 84.8]);
      mapRef.current.fitBounds(bounds);
    }
  };

  // Nudge selected position by small delta and notify parent via onSelect
  const NUDGE_STEP = 0.0005;
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const nudge = (dLat = 0, dLon = 0) => {
    if (!onSelect) return;
    if (!selectedPosition || Number.isNaN(selectedPosition.lat) || Number.isNaN(selectedPosition.lng ?? selectedPosition.lon)) {
      message.warning("Set latitude and longitude (or use My Location) before nudging");
      return;
    }
    const lat = Number(selectedPosition.lat);
    const lon = Number(selectedPosition.lng ?? selectedPosition.lon);
    const newLat = clamp(+(lat + dLat).toFixed(6), -90, 90);
    const newLon = clamp(+(lon + dLon).toFixed(6), -180, 180);
    onSelect({ lat: newLat, lng: newLon });
  };

  

  return (
    <div className="apmap-container">
      {/* Map Controls (hidden in readOnly mode) */}
      {!readOnly && (
        <div className="apmap-controls">
          <Button
            type="primary"
            size="small"
            onClick={fitToAndhraPradesh}
            className="apmap-control-btn"
          >
            Fit to AP
          </Button>
          
          <Button
            type="default"
            size="small"
            icon={<AimOutlined />}
            loading={isLocating}
            onClick={getUserLocation}
            className="apmap-control-btn"
          >
            {isLocating ? "Locating..." : "My Location"}
          </Button>
        </div>
      )}

  {/* Nudge arrows in top-right corner (hidden on homepage or when readOnly) */}
  {!isHomePage && !readOnly && (
        <div className="apmap-nudge-controls" aria-label="Map nudge controls">
          <div className="apmap-nudge-grid">
            <span />
            <Button type="default" size="small" aria-label="Nudge Up" onClick={() => nudge(NUDGE_STEP, 0)} icon={<UpOutlined />} className="apmap-nudge-btn apmap-square-btn" />
            <span />
            <Button type="default" size="small" aria-label="Nudge Left" onClick={() => nudge(0, -NUDGE_STEP)} icon={<LeftOutlined />} className="apmap-nudge-btn apmap-square-btn" />
            <span />
            <Button type="default" size="small" aria-label="Nudge Right" onClick={() => nudge(0, NUDGE_STEP)} icon={<RightOutlined />} className="apmap-nudge-btn apmap-square-btn" />
            <span />
            <Button type="default" size="small" aria-label="Nudge Down" onClick={() => nudge(-NUDGE_STEP, 0)} icon={<DownOutlined />} className="apmap-nudge-btn apmap-square-btn" />
            <span />
          </div>
          <div className="apmap-nudge-hint">Use arrows to adjust</div>
        </div>
      )}

  {/* Bottom-right floating Fit-to-Map button (hidden on homepage or when readOnly) */}
  {!isHomePage && !readOnly && (
        <div className="apmap-fit-floating">
          <Button type="primary" size="small" className="apmap-fit-btn" onClick={fitToAndhraPradesh}>
            Fit to Map
          </Button>
        </div>
      )}

      {/* Selection Info */}
      {selectedPosition && (
        <Card size="small" className="apmap-focus-card" />
      )}

      <MapContainer 
        center={center} 
        zoom={7.2} 
        scrollWheelZoom 
        zoomControl={!readOnly}
        className="leaflet-container apmap-map"
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

  {!readOnly && <MapClickHandler onSelect={onSelect} />}

        <MapController 
          selectedPosition={selectedPosition}
          cityLocations={cityLocations}
          mapFilteredCities={mapFilteredCities}
          userLocation={userLocation}
        />

        <CityMarkers
          ngos={ngos}
          mapFilteredCities={mapFilteredCities}
          selectedPosition={selectedPosition}
          onCityClick={handleCityClick}
        />

        {/* User Location Marker */}
        {userLocation && (
          <Marker 
            position={[userLocation.lat, userLocation.lng]}
            icon={createUserLocationIcon()}
          >
            <Popup>
              <div className="apmap-popup-content">
                <strong className="apmap-popup-title">
                  <AimOutlined className="aim-icon" />
                  Your Location
                </strong>
                <div>Lat: {userLocation.lat.toFixed(6)}</div>
                <div>Lng: {userLocation.lng.toFixed(6)}</div>
                <Button 
                  type="primary" 
                  size="small" 
                  className="apmap-focus-btn"
                  onClick={() => onSelect(userLocation)}
                >
                  Select This Location
                </Button>
              </div>
            </Popup>
          </Marker>
        )}

        {selectedPosition && (
          <>
            <Marker 
              position={[selectedPosition.lat, selectedPosition.lon || selectedPosition.lng]}
              icon={L.divIcon({
                html: `<div class="selection-marker-dot"></div>`,
                className: "selection-marker",
                iconSize: [20, 20]
              })}
            >
              <Popup>
                <div className="apmap-popup-content">
                  <strong>Selected Location</strong>
                  <div>Lat: {selectedPosition.lat.toFixed(4)}</div>
                  <div>Lng: {selectedPosition.lon?.toFixed(4) || selectedPosition.lng?.toFixed(4)}</div>
                  <div>Radius: {radiusKm} km</div>
                </div>
              </Popup>
            </Marker>

            <Circle
              center={[selectedPosition.lat, selectedPosition.lon || selectedPosition.lng]}
              radius={radiusKm * 1000}
              pathOptions={{
                color: '#ff4d4f',
                fillColor: '#ff4d4f',
                fillOpacity: 0.1,
                weight: 2
              }}
            />
          </>
        )}
      </MapContainer>

      
    </div>
  );
};

export default APMap;