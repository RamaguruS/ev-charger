import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap
} from 'react-leaflet';
import polyline from '@mapbox/polyline';

import L from 'leaflet';

import { getRouteByMode } from '../services/api';

import './MapView.css';
import 'leaflet/dist/leaflet.css';

/* =========================
   LEAFLET DEFAULT ICON FIX
========================= */

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',

  iconUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',

  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

/* =========================
   CUSTOM MARKER ICONS
========================= */

const startIcon = new L.Icon({
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',

  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',

  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const endIcon = new L.Icon({
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',

  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',

  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const chargingIcon = new L.Icon({
  iconUrl:
    'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png',

  shadowUrl:
    'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',

  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

/* =========================
   MODE CONFIG
========================= */

const MODE_CONFIG = {
  fastest: {
    color: '#3b82f6',
    label: 'Fastest',
    icon: '⚡',
  },

  safety: {
    color: '#10b981',
    label: 'Safety',
    icon: '🛡️',
  },

  eco: {
    color: '#f59e0b',
    label: 'Eco',
    icon: '🌱',
  },

  emergency: {
    color: '#ef4444',
    label: 'Emergency',
    icon: '🚨',
  },

  infrastructure: {
    color: '#8b5cf6',
    label: 'Infrastructure',
    icon: '🏗️',
  },
};

/* =========================
   FIT MAP TO BOUNDS
========================= */

const FitBounds = ({ bounds }) => {
  const map = useMap();

  useEffect(() => {
    if (bounds && bounds.length > 0) {
      map.fitBounds(bounds, {
        padding: [50, 50],
      });
    }
  }, [bounds, map]);

  return null;
};

/* =========================
   FORMAT TIME
========================= */

const formatTime = (minutes) => {
  if (!minutes) return '—';

  return `${Math.floor(minutes / 60)}h ${Math.round(
    minutes % 60
  )}m`;
};

/* =========================
   MAIN COMPONENT
========================= */

const MapView = () => {
  const navigate = useNavigate();

  const [tripData, setTripData] = useState(null);

  const [routeData, setRouteData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  const [mapBounds, setMapBounds] = useState(null);

  const [activeTab, setActiveTab] =
    useState('fastest');

  /* =========================
     LOAD INITIAL DATA
  ========================= */

  useEffect(() => {
    const savedTrip =
      sessionStorage.getItem('tripData');

    if (!savedTrip) {
      navigate('/');
      return;
    }

    const parsedTrip = JSON.parse(savedTrip);

    setTripData(parsedTrip);

    loadRoute(
      parsedTrip,
      parsedTrip.mode || 'fastest'
    );
  }, [navigate]);

  /* =========================
     LOAD ROUTE
  ========================= */

  const loadRoute = async (trip, mode) => {
    try {
      setLoading(true);

      setError(null);

      const response = await getRouteByMode(
        trip,
        mode
      );

      console.log('FULL ROUTE RESPONSE:', response);
      console.log('TRIP ROUTE:', response.trip.route);
      console.log('GEOMETRY:', response.trip.route.geometry);

      setRouteData(response);

      // Build map bounds
      if (
        response.startCoords &&
        response.endCoords
      ) {
        const bounds = [
          [
            response.startCoords.latitude,
            response.startCoords.longitude,
          ],

          [
            response.endCoords.latitude,
            response.endCoords.longitude,
          ],
        ];

        // Add charging stops to bounds
        if (
          response.trip?.chargingStops?.length >
          0
        ) {
          response.trip.chargingStops.forEach(
            (stop) => {
              bounds.push([
                Number(stop.latitude),
                Number(stop.longitude),
              ]);
            }
          );
        }

        setMapBounds(bounds);
      }
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.error ||
          'Failed to load route'
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================
     MODE SWITCH
  ========================= */

  const handleModeChange = (mode) => {
    setActiveTab(mode);

    if (tripData) {
      loadRoute(tripData, mode);
    }
  };

  /* =========================
     LOADING
  ========================= */

  if (loading) {
    return (
      <div className="map-page">
        <div className="loading-container">
          <h2>Loading Route...</h2>
        </div>
      </div>
    );
  }

  /* =========================
     ERROR
  ========================= */

  if (error) {
    return (
      <div className="map-page">
        <div className="loading-container">
          <h2>⚠️ Error</h2>

          <p>{error}</p>

          <button
            className="btn-primary"
            onClick={() => navigate('/')}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  /* =========================
     NO ROUTE
  ========================= */

  if (!routeData) {
    return null;
  }

  const { trip, startCoords, endCoords } =
    routeData;

  /* =========================
     ROUTE COORDINATES
  ========================= */

 /* =========================
   ROUTE COORDINATES
========================= */

let routeCoordinates = [];

/* =========================================
   ENCODED POLYLINE ROUTE
========================================= */

if (
  trip?.route?.geometry &&
  typeof trip.route.geometry === 'string'
) {

  try {

    routeCoordinates = polyline
      .decode(
        trip.route.geometry,
        5
      )
      .map(([lat, lng]) => [
        lat,
        lng
      ]);

    console.log(
      '✅ DECODED ROUTE:',
      routeCoordinates
    );

  } catch (err) {

    console.error(
      '❌ Polyline decode failed:',
      err
    );
  }
}

/* =========================================
   STANDARD GEOJSON
========================================= */

else if (
  trip?.route?.geometry?.coordinates
) {

  routeCoordinates =
    trip.route.geometry.coordinates.map(
      (coord) => [
        coord[1],
        coord[0]
      ]
    );
}

/* =========================================
   FEATURE COLLECTION
========================================= */

else if (
  trip?.route?.features &&
  trip.route.features[0]?.geometry
    ?.coordinates
) {

  routeCoordinates =
    trip.route.features[0].geometry.coordinates.map(
      (coord) => [
        coord[1],
        coord[0]
      ]
    );
}

/* =========================================
   CHARGING STOPS
========================================= */

const chargingStops =
  trip?.recommendedStops ||
  trip?.chargingStops ||
  [];

console.log(
  'ROUTE COORDINATES:',
  routeCoordinates
);

console.log(
  'CHARGING STOPS:',
  chargingStops
);
  const modeColor =
    MODE_CONFIG[activeTab]?.color ||
    '#3b82f6';

  /* =========================
     RENDER
  ========================= */

  return (
    <div className="map-page">
      {/* ================= HEADER ================= */}

      <header className="app-header">
        <div className="header-content">
          <h1>EV Route Planner</h1>

          <button
            className="btn-secondary"
            onClick={() => navigate('/')}
          >
            ← Back
          </button>
        </div>
      </header>

      {/* ================= MAIN ================= */}

      <div className="map-container-wrapper">
        {/* ================= SIDEBAR ================= */}

        <aside className="route-sidebar">
          {/* MODE BUTTONS */}

          <div className="mode-tabs">
            {Object.entries(MODE_CONFIG).map(
              ([key, config]) => (
                <button
                  key={key}
                  className={`mode-tab ${
                    activeTab === key
                      ? 'active'
                      : ''
                  }`}
                  onClick={() =>
                    handleModeChange(key)
                  }
                  style={
                    activeTab === key
                      ? {
                          borderColor:
                            config.color,
                          color: config.color,
                        }
                      : {}
                  }
                >
                  {config.icon} {config.label}
                </button>
              )
            )}
          </div>

          {/* ROUTE DETAILS */}

          <div className="route-details">
            <h2
              style={{
                color: modeColor,
              }}
            >
              {MODE_CONFIG[activeTab]?.label}{' '}
              Route
            </h2>

            <div className="stat-grid">
              <div className="stat-item">
                <span>Total Time</span>

                <strong>
                  {formatTime(
                    trip.totalTime
                  )}
                </strong>
              </div>

              <div className="stat-item">
                <span>Distance</span>

                <strong>
                  {trip.totalDistance?.toFixed(
                    1
                  )}{' '}
                  km
                </strong>
              </div>

              <div className="stat-item">
                <span>Energy</span>

                <strong>
                  {trip.energyConsumed?.toFixed(
                    1
                  )}{' '}
                  kWh
                </strong>
              </div>

              <div className="stat-item">
                <span>Risk</span>

                <strong>
                  {trip.riskLevel}
                </strong>
              </div>
            </div>

            {/* CHARGING STOPS */}

            {trip?.chargingStops?.length >
              0 && (
              <div className="charging-stops">
                <h3>
                  Charging Stops (
                  {
                    chargingStops
                      .length
                  }
                  )
                </h3>

                {chargingStops.map(
                  (stop, index) => (
                    <div
                      key={index}
                      className="stop-item"
                    >
                      <h4>
                        {index + 1}.{' '}
                        {
                          stop.stationName
                        }
                      </h4>

                      <p>
                        ⚡{' '}
                        {stop.powerKW}
                        kW
                      </p>

                      <p>
                        🔋{' '}
                        {
                          stop.chargerType
                        }
                      </p>

                      <p>
                        🕐{' '}
                        {
                          stop.chargingTime
                        }{' '}
                        mins
                      </p>

                      <p>
                        📍{' '}
                        {stop.distanceFromStart?.toFixed(
                          1
                        )}{' '}
                        km
                      </p>
                    </div>
                  )
                )}
              </div>
            )}

            {/* REASON */}

            <div className="route-reason">
              <h3>Why this route?</h3>

              <p>{trip.reason}</p>
            </div>

            {/* CONFIRM */}

            <button
              className="btn-primary btn-large"
              onClick={() =>
                navigate('/confirm')
              }
            >
              Confirm Route →
            </button>
          </div>
        </aside>

        {/* ================= MAP ================= */}

        <div className="map-view">
          <MapContainer
            center={
              startCoords
                ? [
                    startCoords.latitude,
                    startCoords.longitude,
                  ]
                : [12.9716, 77.5946]
            }
            zoom={7}
            style={{
              height: '100%',
              width: '100%',
            }}
          >
            {/* MAP TILE */}

            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution="© OpenStreetMap © CARTO"
            />

            {/* FIT BOUNDS */}

            {mapBounds && (
              <FitBounds bounds={mapBounds} />
            )}

            {/* START MARKER */}

            {startCoords && (
              <Marker
                position={[
                  startCoords.latitude,
                  startCoords.longitude,
                ]}
                icon={startIcon}
              >
                <Popup>
                  <strong>
                    Start
                  </strong>
                  <br />
                  {
                    tripData?.fromCity
                  }
                </Popup>
              </Marker>
            )}

            {/* END MARKER */}

            {endCoords && (
              <Marker
                position={[
                  endCoords.latitude,
                  endCoords.longitude,
                ]}
                icon={endIcon}
              >
                <Popup>
                  <strong>
                    Destination
                  </strong>
                  <br />
                  {tripData?.toCity}
                </Popup>
              </Marker>
            )}

            {/* CHARGING STATIONS */}

            {trip?.chargingStops?.length >
              0 &&
              chargingStops.map(
                (stop, index) => (
                  <Marker
                    key={index}
                    position={[
                      Number(
                        stop.latitude
                      ),
                      Number(
                        stop.longitude
                      ),
                    ]}
                    icon={chargingIcon}
                  >
                    <Popup>
                      <strong>
                        {
                          stop.stationName
                        }
                      </strong>

                      <br />

                      ⚡{' '}
                      {
                        stop.powerKW
                      }
                      kW

                      <br />

                      🔋{' '}
                      {
                        stop.chargerType
                      }

                      <br />

                      🕐{' '}
                      {
                        stop.chargingTime
                      }{' '}
                      mins
                    </Popup>
                  </Marker>
                )
              )}

            {/* ROUTE POLYLINE */}

            {routeCoordinates.length >
              0 && (
              <Polyline
                positions={
                  routeCoordinates
                }
                pathOptions={{
                  color: modeColor,
                  weight: 6,
                  opacity: 0.85,
                }}
              />
            )}
          </MapContainer>
        </div>
      </div>
    </div>
  );
};

export default MapView;