import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './components/HomePage';
import FeasibilityCheck from './components/FeasibilityCheck';
import MapView from './components/MapView';
import ConfirmDispatch from './components/ConfirmDispatch';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/feasibility" element={<FeasibilityCheck />} />
          <Route path="/map" element={<MapView />} />
          <Route path="/confirm" element={<ConfirmDispatch />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
