import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ConfirmDispatch.css';

const ConfirmDispatch = () => {
  const navigate = useNavigate();
  const [tripData, setTripData] = useState(null);
  const [routeData, setRouteData] = useState(null);
  const [dispatched, setDispatched] = useState(false);

  useEffect(() => {
    const savedTrip = sessionStorage.getItem('tripData');
    const savedRoute = sessionStorage.getItem(`route_${JSON.parse(savedTrip)?.mode || 'fastest'}`);
    
    if (!savedTrip || !savedRoute) {
      navigate('/');
      return;
    }

    setTripData(JSON.parse(savedTrip));
    setRouteData(JSON.parse(savedRoute));
  }, [navigate]);

  const handleStartTrip = () => {
    setDispatched(true);
    
    // Simulate trip start
    setTimeout(() => {
      // Clear session data
      sessionStorage.clear();
      // Return to home
      navigate('/');
    }, 3000);
  };

  const handleGoBack = () => {
    navigate('/map');
  };

  if (!tripData || !routeData) {
    return (
      <div className="confirm-page">
        <div className="loading-container">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  const { trip } = routeData;

  if (dispatched) {
    return (
      <div className="confirm-page success-screen">
        <div className="success-animation">
          <div className="checkmark-circle">
            <div className="checkmark"></div>
          </div>
          <h1>Trip Started!</h1>
          <p>Follow the route on your vehicle's navigation system</p>
          <div className="trip-code">
            Trip Code: <strong>EV-{Date.now().toString().slice(-6)}</strong>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="confirm-page">
      <header className="app-header">
        <div className="header-content">
          <div className="app-logo">
            <span className="logo-icon">🚗</span>
            <h1>Confirm Dispatch</h1>
          </div>
          <nav className="app-nav">
            <button className="nav-link" onClick={() => navigate('/')}>← Home</button>
          </nav>
        </div>
      </header>

      <div className="confirm-content">
        <div className="confirm-card">
          <div className="confirm-icon">🚗</div>
          <h1>Route Confirmed!</h1>
          <p className="confirm-subtitle">Ready to Dispatch Vehicle</p>

          <div className="trip-summary-grid">
            <div className="summary-section">
              <h3>Journey Details</h3>
              <div className="detail-row">
                <span>From</span>
                <strong>{tripData.fromCity}</strong>
              </div>
              <div className="detail-row">
                <span>To</span>
                <strong>{tripData.toCity}</strong>
              </div>
              <div className="detail-row">
                <span>Mode</span>
                <strong className="mode-badge">{trip.mode?.toUpperCase()}</strong>
              </div>
            </div>

            <div className="summary-section">
              <h3>Route Statistics</h3>
              <div className="detail-row">
                <span>Total Distance</span>
                <strong>{trip.totalDistance?.toFixed(1)} km</strong>
              </div>
              <div className="detail-row">
                <span>Estimated Time</span>
                <strong>
                  {Math.floor(trip.totalTime / 60)}h {Math.round(trip.totalTime % 60)}m
                </strong>
              </div>
              <div className="detail-row">
                <span>Energy Required</span>
                <strong>{trip.energyConsumed?.toFixed(1)} kWh</strong>
              </div>
            </div>

            {trip.chargingStops && trip.chargingStops.length > 0 && (
              <div className="summary-section full-width">
                <h3>Charging Stops</h3>
                {trip.chargingStops.map((stop, index) => (
                  <div key={index} className="charging-summary-item">
                    <div className="stop-badge">{index + 1}</div>
                    <div className="stop-info">
                      <strong>{stop.stationName}</strong>
                      <div className="stop-meta">
                        {stop.powerKW}kW • {stop.chargingTime} min • {stop.distanceFromStart?.toFixed(1)} km from start
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="action-buttons-confirm">
            <button onClick={handleGoBack} className="btn-secondary-lg">
              ← Back to Map
            </button>
            <button onClick={handleStartTrip} className="btn-success-lg">
              Start Trip 🚀
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDispatch;
