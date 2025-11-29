import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login';
import Home from './Home';
import './App.css';

function App() {
  return (
    // The Router component enables "Client-Side Routing" (No Reloads)
    <Router>
      <Routes>
        {/* Route for Login Page - Default */}
        <Route path="/" element={<Login />} />
        
        {/* Route for Home Page - Protected inside Home.js logic */}
        <Route path="/home" element={<Home />} />

        {/* Catch-all: If user types random URL, go back to Login */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;