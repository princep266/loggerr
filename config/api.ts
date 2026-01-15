// API Configuration
// For physical devices/emulators, replace 'localhost' with your computer's IP address
// Example: 'http://192.168.1.100:8000/api/v1'
// To find your IP: Windows (ipconfig), Mac/Linux (ifconfig)

// Force production URL for now - set to false to use development
const FORCE_PRODUCTION = true;

const API_BASE_URL = (__DEV__ && !FORCE_PRODUCTION)
  ? 'http://172.18.152.113:3000/api/v1' // Development - use your machine's IP for physical devices
  : 'https://loggerbackend-2.onrender.com/api/v1'; // Production URL

// Debug logging
console.log('API Configuration:', {
  __DEV__,
  FORCE_PRODUCTION,
  API_BASE_URL,
});

export const API_ENDPOINTS = {
  REGISTER: `${API_BASE_URL}/users/register`,
  LOGIN: `${API_BASE_URL}/users/login`,
  GOOGLE_SIGNIN: `${API_BASE_URL}/users/google-signin`,
  LOGOUT: `${API_BASE_URL}/users/logout`,
  REFRESH_TOKEN: `${API_BASE_URL}/users/refresh-token`,
  GET_CURRENT_USER: `${API_BASE_URL}/users/current-user`,
  CHANGE_PASSWORD: `${API_BASE_URL}/users/change-password`,
  UPDATE_ACCOUNT: `${API_BASE_URL}/users/update-account`,
  UPDATE_PROFILE: `${API_BASE_URL}/users/update-profile`,
  FORGOT_PASSWORD: `${API_BASE_URL}/users/forgot-password`,
  RESET_PASSWORD: `${API_BASE_URL}/users/reset-password`,
  WORKOUT_ACTIVITY: `${API_BASE_URL}/users/workout-activity`,
  WORKOUT_LOG: `${API_BASE_URL}/users/workout-log`,
};

export default API_BASE_URL;
