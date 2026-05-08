import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { checkFeasibility } from '../services/api';
import './FeasibilityCheck.css';

const FeasibilityCheck = () => {
  const navigate = useNavigate();
  const [tripData, setTripData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const savedData = sessionStorage.getItem('tripData');
    if (!savedData) {
      navigate('/');
      return;
    }

    const data = JSON.parse(savedData);
    setTripData(data);
    performFeasibilityCheck(data);
  }, [navigate]);

  const performFeasibilityCheck = async (data) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await checkFeasibility(data);
      setResult(response);
      // Save result for next steps
      sessionStorage.setItem('feasibilityResult', JSON.stringify(response));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to check feasibility');
    } finally {
      setLoading(false);
    }
  };

  const handleProceed = () => {
    if (result?.feasibility?.feasible) {
      navigate('/map');
    }
  };

  const handleRecalculate = () => {
    navigate('/');
  };

  if (loading) {
    return (
      <div className="feasibility-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Analyzing trip feasibility...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="feasibility-page">
        <div className="error-card">
          <span className="error-icon">⚠️</span>
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={handleRecalculate} className="btn-primary">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const { feasibility } = result;

  return (
    <div className="feasibility-page">
      <header className="app-header">
        <div className="header-content">
          <div className="app-logo">
            <span className="logo-icon">✓</span>
            <h1>Feasibility Analysis</h1>
          </div>
          <nav className="app-nav">
            <button className="nav-link" onClick={() => navigate('/')}>← Home</button>
          </nav>
        </div>
      </header>

      <div className="feasibility-content">
        <div className="trip-summary">
          <h3>Trip Details</h3>
          <div className="summary-item">
            <span>From:</span>
            <strong>{tripData?.fromCity}</strong>
          </div>
          <div className="summary-item">
            <span>To:</span>
            <strong>{tripData?.toCity}</strong>
          </div>
          <div className="summary-item">
            <span>Battery:</span>
            <strong>{tripData?.batteryPercentage}%</strong>
          </div>
          <div className="summary-item">
            <span>Vehicle Efficiency:</span>
            <strong>{tripData?.vehicleEfficiency} km/kWh</strong>
          </div>
        </div>

        <div className="result-card">
          {feasibility.feasible ? (
            <div className="success-result">
              <div className="result-icon success">✓</div>
              <h2>Trip is Feasible</h2>
              
              {/* Range vs Distance visual bar */}
              <div style={{ margin: '0 0 20px', padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12, color: 'var(--text-muted)' }}>
                  <span>Range: {feasibility.usableRange?.toFixed(0)} km</span>
                  <span>Distance: {feasibility.distance?.toFixed(0)} km</span>
                </div>
                <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden', position: 'relative' }}>
                  <div style={{ position: 'absolute', height: '100%', width: `${Math.min(100, (feasibility.distance / feasibility.usableRange) * 100)}%`, background: feasibility.chargingRequired ? '#f59e0b' : '#10b981', borderRadius: 4, transition: 'width 0.6s ease' }} />
                </div>
              </div>
              
              <div className="result-details">
                <div className="detail-item">
                  <span className="detail-label">Total Distance</span>
                  <span className="detail-value">{feasibility.distance?.toFixed(1)} km</span>
                </div>
                
                <div className="detail-item">
                  <span className="detail-label">Estimated Time</span>
                  <span className="detail-value">
                    {Math.floor(feasibility.estimatedTime / 60)}h {Math.round(feasibility.estimatedTime % 60)}m
                  </span>
                </div>
                
                {feasibility.chargingRequired && (
                  <>
                    <div className="detail-item highlight">
                      <span className="detail-label">Charging Required At</span>
                      <span className="detail-value">{feasibility.chargeNeededAt?.toFixed(1)} km</span>
                    </div>
                    
                    <div className="detail-item">
                      <span className="detail-label">Available Stations</span>
                      <span className="detail-value">{feasibility.availableStations}</span>
                    </div>
                  </>
                )}
                
                {!feasibility.chargingRequired && (
                  <div className="info-message">
                    <span className="info-icon">ℹ️</span>
                    <p>Your vehicle has sufficient battery to reach the destination without charging.</p>
                  </div>
                )}
              </div>
              
              <div className="action-buttons">
                <button onClick={handleProceed} className="btn-primary btn-large">
                  Proceed →
                </button>
                <button onClick={handleRecalculate} className="btn-secondary">
                  Recalculate
                </button>
              </div>
            </div>
          ) : (
            <div className="failure-result">
              <div className="result-icon failure">✗</div>
              <h2>Trip is Not Feasible</h2>
              <p className="failure-message">{feasibility.message}</p>
              
              <div className="result-details">
                <div className="detail-item">
                  <span className="detail-label">Distance to Destination</span>
                  <span className="detail-value">{feasibility.distance?.toFixed(1)} km</span>
                </div>
                
                <div className="detail-item">
                  <span className="detail-label">Your Maximum Range</span>
                  <span className="detail-value">{feasibility.usableRange?.toFixed(1)} km</span>
                </div>
              </div>
              
              <div className="suggestions">
                <h4>Suggestions:</h4>
                <ul>
                  <li>Charge your vehicle to at least 80% before starting</li>
                  <li>Consider a different route with more charging stations</li>
                  <li>Check your vehicle efficiency settings</li>
                </ul>
              </div>
              
              <button onClick={handleRecalculate} className="btn-primary btn-large">
                Adjust Trip Parameters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FeasibilityCheck;
