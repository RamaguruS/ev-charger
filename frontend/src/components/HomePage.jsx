import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer } from 'react-leaflet';
import TripModeSelector from './TripModeSelector';
import './HomePage.css';
import 'leaflet/dist/leaflet.css';

/* ── Default form values ── */
const DEFAULTS = {
  fromCity: 'Bengaluru',
  toCity: 'Chennai',
  batteryPercentage: 70,
  vehicleEfficiency: 60,
  batteryCapacityKWh: 80,
  preferredAmenities: []
};

const HomePage = () => {
  const navigate = useNavigate();
  const [tripData, setTripData] = useState({ ...DEFAULTS });
  const [selectedMode, setSelectedMode] = useState('fastest');
  const [errors, setErrors] = useState({});

  /* ── Input handler ── */
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === 'checkbox' && name === 'amenity') {
      setTripData(prev => ({
        ...prev,
        preferredAmenities: checked
          ? [...prev.preferredAmenities, value]
          : prev.preferredAmenities.filter(a => a !== value)
      }));
    } else {
      setTripData(prev => ({
        ...prev,
        [name]: ['batteryPercentage', 'vehicleEfficiency', 'batteryCapacityKWh'].includes(name)
          ? parseFloat(value) || 0
          : value
      }));
    }
    // Clear field error on change
    setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  /* ── Validation ── */
  const validate = () => {
    const errs = {};
    if (!tripData.fromCity.trim()) errs.fromCity = 'Start location is required';
    if (!tripData.toCity.trim()) errs.toCity = 'Destination is required';
    if (tripData.batteryPercentage < 5) errs.batteryPercentage = 'Battery too low';
    if (tripData.vehicleEfficiency < 1) errs.vehicleEfficiency = 'Invalid efficiency';
    if (tripData.batteryCapacityKWh < 10) errs.batteryCapacityKWh = 'Invalid capacity';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* ── Actions ── */
  const handleAnalyze = () => {
    if (!validate()) return;
    sessionStorage.setItem('tripData', JSON.stringify({ ...tripData, mode: selectedMode }));
    navigate('/feasibility');
  };

  const handleReset = () => {
    setTripData({ ...DEFAULTS });
    setSelectedMode('fastest');
    setErrors({});
  };

  /* ── Battery gauge color ── */
  const batteryColor = tripData.batteryPercentage > 60
    ? '#10b981'
    : tripData.batteryPercentage > 25
      ? '#f59e0b'
      : '#ef4444';

  /* ── Estimated range ── */
  const estimatedRange = ((tripData.batteryPercentage / 100) * tripData.batteryCapacityKWh * tripData.vehicleEfficiency).toFixed(0);

  return (
    <div className="home-page fade-in">
      {/* Background Map */}
      <div className="map-background">
        <MapContainer
          center={[12.9716, 77.5946]}
          zoom={6}
          zoomControl={false}
          dragging={false}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; OpenStreetMap &copy; CARTO'
          />
        </MapContainer>
      </div>

      <div className="overlay-container">
        {/* ── Header ── */}
        <header className="app-header slide-in">
          <div className="header-content">
            <div className="app-logo">
              <span className="logo-icon">⚡</span>
              <h1>EV Planner Pro</h1>
            </div>
            <nav className="app-nav">
              <button className="nav-link active">Plan Trip</button>
            </nav>
          </div>
        </header>

        {/* ── Main Content ── */}
        <div className="page-container">
          {/* Sidebar — Mode Selector */}
          <aside className="sidebar slide-in" style={{ animationDelay: '0.1s' }}>
            <TripModeSelector selectedMode={selectedMode} onModeChange={setSelectedMode} />
          </aside>

          {/* Form Card */}
          <main className="main-content slide-in" style={{ animationDelay: '0.2s' }}>
            <div className="content-card glass-panel">
              <h2 className="card-title neon-text">New Journey</h2>

              {/* Source & Destination */}
              <div className="form-group">
                <label htmlFor="fromCity">Start Location</label>
                <input id="fromCity" type="text" name="fromCity" value={tripData.fromCity} onChange={handleInputChange} placeholder="e.g. Bengaluru" className="form-input" />
                {errors.fromCity && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.fromCity}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="toCity">Destination</label>
                <input id="toCity" type="text" name="toCity" value={tripData.toCity} onChange={handleInputChange} placeholder="e.g. Chennai" className="form-input" />
                {errors.toCity && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.toCity}</span>}
              </div>

              {/* Battery Slider + Gauge */}
              <div className="form-group">
                <label htmlFor="batteryPercentage">
                  Battery Level: <span className="neon-text">{tripData.batteryPercentage}%</span>
                </label>
                <input id="batteryPercentage" type="range" name="batteryPercentage" min="5" max="100" value={tripData.batteryPercentage} onChange={handleInputChange} className="form-range" />
                <div className="battery-gauge">
                  <div className="battery-gauge-fill" style={{ width: `${tripData.batteryPercentage}%`, background: batteryColor }} />
                </div>
                <div className="range-labels">
                  <span>5%</span>
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>~{estimatedRange} km range</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Capacity & Efficiency side-by-side */}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="batteryCapacityKWh">Battery Capacity (kWh)</label>
                  <input id="batteryCapacityKWh" type="number" name="batteryCapacityKWh" min="10" max="200" value={tripData.batteryCapacityKWh} onChange={handleInputChange} className="form-input" />
                  {errors.batteryCapacityKWh && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.batteryCapacityKWh}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="vehicleEfficiency">Efficiency (km/kWh)</label>
                  <input id="vehicleEfficiency" type="number" name="vehicleEfficiency" min="1" max="12" step="0.5" value={tripData.vehicleEfficiency} onChange={handleInputChange} className="form-input" />
                  {errors.vehicleEfficiency && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.vehicleEfficiency}</span>}
                </div>
              </div>

              {/* Amenities */}
              <div className="form-group">
                <label>Preferred Amenities</label>
                <div className="checkbox-group">
                  {['Cafe', 'WiFi', 'Restroom'].map(a => (
                    <label key={a} className="custom-checkbox">
                      <input type="checkbox" name="amenity" value={a} checked={tripData.preferredAmenities.includes(a)} onChange={handleInputChange} />
                      {a === 'Cafe' ? '☕' : a === 'WiFi' ? '📶' : '🚻'} {a}
                    </label>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="button-row">
                <button onClick={handleAnalyze} className="btn-primary btn-large">
                  Analyze Route →
                </button>
                <button onClick={handleReset} className="btn-secondary">
                  Reset
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
