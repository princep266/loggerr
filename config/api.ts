// API Configuration
// For physical devices/emulators, replace 'localhost' with your computer's IP address
// Example: 'http://192.168.1.100:8000/api/v1'
// To find your IP: Windows (ipconfig), Mac/Linux (ifconfig)
const API_BASE_URL = __DEV__ 
  ? 'http://10.22.165.113:3000/api/v1' // Development - use your machine's IP for physical devices
  : 'https://your-production-url.com/api/v1'; // Production URL

export const API_ENDPOINTS = {
  REGISTER: `${API_BASE_URL}/users/register`,
  LOGIN: `${API_BASE_URL}/users/login`,
  LOGOUT: `${API_BASE_URL}/users/logout`,
  REFRESH_TOKEN: `${API_BASE_URL}/users/refresh-token`,
  GET_CURRENT_USER: `${API_BASE_URL}/users/current-user`,
  CHANGE_PASSWORD: `${API_BASE_URL}/users/change-password`,
  UPDATE_PROFILE: `${API_BASE_URL}/users/update-profile`,
  WORKOUT_ACTIVITY: `${API_BASE_URL}/users/workout-activity`,
  WORKOUT_LOG: `${API_BASE_URL}/users/workout-log`,
};

export default API_BASE_URL;
