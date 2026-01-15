import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';

// Configure Google Sign-In
// IMPORTANT: Replace 'YOUR_WEB_CLIENT_ID' with your actual Web Client ID from Google Cloud Console
// Steps to get Web Client ID:
// 1. Go to https://console.cloud.google.com/
// 2. Create or select your project
// 3. Enable Google Sign-In API
// 4. Go to "Credentials" and create an OAuth 2.0 Client ID
// 5. Select "Web application" type
// 6. Copy the "Client ID" (this is your webClientId)
// For Android, use the same Web Client ID (not the Android Client ID)
GoogleSignin.configure({
  webClientId: '928840481876-mfcuobhja0ni80lf00e94pqfka4sjmkl.apps.googleusercontent.com', // Web Client ID from Google Cloud Console
  offlineAccess: true, // if you want to access Google API on behalf of the user FROM YOUR SERVER
  forceCodeForRefreshToken: true, // [Android] related to `serverAuthCode`, read the docs link below *.
});

export const signInWithGoogle = async () => {
  try {
    // Check if your device supports Google Play Services
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    
    // Sign in with Google - this returns user data directly
    await GoogleSignin.signIn();
    
    // Get current user info after sign-in
    const currentUser = await GoogleSignin.getCurrentUser();
    
    if (!currentUser || !currentUser.user) {
      return {
        success: false,
        error: 'Failed to get user information from Google',
      };
    }
    
    // Get the ID token for backend verification (optional but good to have)
    let idToken = '';
    try {
      const tokens = await GoogleSignin.getTokens();
      idToken = tokens.idToken || '';
    } catch (tokenError) {
      console.warn('Could not get tokens:', tokenError);
      // Continue without token, backend will work with googleId and email
    }
    
    // Extract user information
    const userInfo = currentUser.user;
    
    return {
      success: true,
      user: {
        id: userInfo.id || '',
        email: userInfo.email || '',
        name: userInfo.name || '',
        photo: userInfo.photo || '',
        idToken: idToken,
        serverAuthCode: '', // Not needed for basic flow
      },
    };
  } catch (error: any) {
    console.error('Google Sign-In Error:', error);
    
    if (error.code === statusCodes.SIGN_IN_CANCELLED) {
      return {
        success: false,
        error: 'Sign in was cancelled',
      };
    } else if (error.code === statusCodes.IN_PROGRESS) {
      return {
        success: false,
        error: 'Sign in is already in progress',
      };
    } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return {
        success: false,
        error: 'Google Play Services not available. Please install Google Play Services.',
      };
    } else if (error.code === 'DEVELOPER_ERROR') {
      return {
        success: false,
        error: 'Developer configuration error. Please check your Google Cloud Console settings (SHA-1 fingerprint and package name).',
      };
    } else {
      return {
        success: false,
        error: error.message || 'Google Sign-In failed. Please try again.',
      };
    }
  }
};

export const signOutFromGoogle = async () => {
  try {
    await GoogleSignin.signOut();
    return { success: true };
  } catch (error: any) {
    console.error('Google Sign-Out Error:', error);
    return {
      success: false,
      error: error.message || 'Google Sign-Out failed',
    };
  }
};
