// Configuration for Prospera AI
export const config = {
  // Backend API URL - Use environment variable or fallback to production
  API_URL: process.env.NEXT_PUBLIC_API_URL || 'https://web-production-98401.up.railway.app',
  
  // App settings
  APP_NAME: 'Prospera AI',
  VERSION: '1.0.1',
  
  // API endpoints
  ENDPOINTS: {
    CHAT: '/api/chat',
    OPPORTUNITIES: '/api/opportunities',
    INDUSTRIES: '/api/industries',
    HEALTH: '/health',
    PING: '/ping'
  }
};

// Helper function to get full API URL
export const getApiUrl = (endpoint) => {
  return `${config.API_URL}${endpoint}`;
}; 