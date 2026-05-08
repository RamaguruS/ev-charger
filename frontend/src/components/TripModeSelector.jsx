import React from 'react';
import './TripModeSelector.css';

const TripModeSelector = ({ selectedMode, onModeChange }) => {
  const modes = [
    { id: 'fastest',        name: 'Fastest Trip',          icon: '⚡', description: 'Minimize total travel time' },
    { id: 'safety',         name: 'Maximum Safety',        icon: '🛡️', description: 'High reliability & backup stops' },
    { id: 'eco',            name: 'Eco Efficient',         icon: '🌱', description: 'Minimize energy consumption' },
    { id: 'emergency',      name: 'Emergency',             icon: '🚨', description: 'Nearest station immediately' },
    { id: 'infrastructure', name: 'Infrastructure Aware',  icon: '🏗️', description: 'Balance network load' },
  ];

  return (
    <div className="trip-mode-selector">
      <div className="mode-selector-header">
        <h3>Trip Mode</h3>
      </div>
      <div className="mode-list">
        {modes.map((mode) => (
          <button
            key={mode.id}
            data-mode={mode.id}
            className={`mode-item ${selectedMode === mode.id ? 'active' : ''}`}
            onClick={() => onModeChange(mode.id)}
          >
            <span className="mode-icon">{mode.icon}</span>
            <div className="mode-info">
              <div className="mode-name">{mode.name}</div>
              <div className="mode-description">{mode.description}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default TripModeSelector;
