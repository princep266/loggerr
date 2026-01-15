import { StatusBar, StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { API_ENDPOINTS } from '../config/api';
import { storage } from '../utils/storage';
import { apiRequest } from '../utils/api';
import { signInWithGoogle } from '../utils/googleSignIn';

type LoginScreenProps = {
    onNavigateBack?: () => void;
    onNavigateToSignUp?: () => void;
    onNavigateToForgotPassword?: () => void;
    onAuthComplete?: (source?: 'login' | 'signup') => void;
};

export default function LoginScreen({ onNavigateBack, onNavigateToSignUp, onNavigateToForgotPassword, onAuthComplete }: LoginScreenProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [statusText, setStatusText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    // Email validation helper
    const isValidEmail = (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email.trim());
    };

    const handleLogin = async () => {
        if (!email.trim()) {
            setStatusText('Please enter your email.');
            return;
        }
        if (!isValidEmail(email)) {
            setStatusText('Please enter a valid email address.');
            return;
        }
        if (!password) {
            setStatusText('Please enter your password.');
            return;
        }

        setIsLoading(true);
        setStatusText('Logging in...');

        try {
            const loginData = {
                email: email.trim(),
                password: password,
            };

            console.log('Login attempt:', { email: loginData.email, passwordLength: password.length });
            console.log('Login URL:', API_ENDPOINTS.LOGIN);

            const response = await apiRequest(API_ENDPOINTS.LOGIN, {
                method: 'POST',
                body: JSON.stringify(loginData),
            });

            console.log('Login Response Status:', response.status, response.ok);

            // Try to parse JSON response
            let data;
            try {
                const text = await response.text();
                console.log('Login Response Text:', text);
                data = text ? JSON.parse(text) : {};
            } catch (parseError) {
                console.error('Failed to parse response:', parseError);
                data = {};
            }

            console.log('Login Response Data:', data);

            if (!response.ok) {
                // More specific error messages
                let errorMsg = 'Login failed. Please try again.';
                
                if (data?.message) {
                    errorMsg = data.message;
                } else if (data?.error) {
                    errorMsg = data.error;
                } else if (response.status === 401) {
                    errorMsg = 'Invalid email or password. Please check your credentials.';
                } else if (response.status === 404) {
                    errorMsg = 'User not found. Please check your email.';
                } else if (response.status === 400) {
                    errorMsg = 'Invalid request. Please check your input.';
                } else if (response.status === 0 || !response.status) {
                    errorMsg = 'Network error. Please check your connection and try again.';
                } else {
                    errorMsg = `Login failed (Status: ${response.status}). Please try again.`;
                }
                
                console.error('Login Error:', {
                    status: response.status,
                    message: errorMsg,
                    data: data
                });
                
                throw new Error(errorMsg);
            }

            // Store tokens and user data
            if (data?.data?.accessToken) {
                await storage.setAccessToken(data.data.accessToken);
                console.log('Access token stored');
            }
            if (data?.data?.refreshToken) {
                await storage.setRefreshToken(data.data.refreshToken);
                console.log('Refresh token stored');
            }
            if (data?.data?.user) {
                await storage.setUserData(data.data.user);
                console.log('User data stored');
            }

            setStatusText('Login successful!');
            // Call onAuthComplete after a short delay to show success message
            setTimeout(() => {
                onAuthComplete && onAuthComplete('login');
            }, 500);
        } catch (err: any) {
            console.error('Login Exception:', err);
            const errorMessage = err?.message || 'Login failed. Please check your credentials and try again.';
            setStatusText(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        setIsGoogleLoading(true);
        setStatusText('Signing in with Google...');

        try {
            // Sign in with Google
            const googleResult = await signInWithGoogle();

            if (!googleResult.success) {
                setStatusText(googleResult.error || 'Google Sign-In failed. Please try again.');
                return;
            }

            if (!googleResult.user) {
                setStatusText('Failed to get user information from Google.');
                return;
            }

            // Send Google user info to backend
            const googleSignInData = {
                googleId: googleResult.user.id,
                email: googleResult.user.email,
                name: googleResult.user.name || '',
                photo: googleResult.user.photo || '',
            };

            const response = await apiRequest(API_ENDPOINTS.GOOGLE_SIGNIN, {
                method: 'POST',
                body: JSON.stringify(googleSignInData),
            });

            // Try to parse JSON response
            let data;
            try {
                const text = await response.text();
                data = text ? JSON.parse(text) : {};
            } catch (parseError) {
                console.error('Failed to parse response:', parseError);
                data = {};
            }

            if (!response.ok) {
                let errorMsg = 'Google Sign-In failed. Please try again.';
                
                if (data?.message) {
                    errorMsg = data.message;
                } else if (data?.error) {
                    errorMsg = data.error;
                } else if (response.status === 400) {
                    errorMsg = 'Invalid request. Please try again.';
                } else if (response.status === 0 || !response.status) {
                    errorMsg = 'Network error. Please check your connection and try again.';
                } else {
                    errorMsg = `Google Sign-In failed (Status: ${response.status}). Please try again.`;
                }
                
                throw new Error(errorMsg);
            }

            // Store tokens and user data
            if (data?.data?.accessToken) {
                await storage.setAccessToken(data.data.accessToken);
                console.log('Access token stored');
            }
            if (data?.data?.refreshToken) {
                await storage.setRefreshToken(data.data.refreshToken);
                console.log('Refresh token stored');
            }
            if (data?.data?.user) {
                await storage.setUserData(data.data.user);
                console.log('User data stored');
            }

            setStatusText('Login successful!');
            // Call onAuthComplete after a short delay to show success message
            setTimeout(() => {
                onAuthComplete && onAuthComplete('login');
            }, 500);
        } catch (err: any) {
            console.error('Google Sign-In Exception:', err);
            const errorMessage = err?.message || 'Google Sign-In failed. Please try again.';
            setStatusText(errorMessage);
        } finally {
            setIsGoogleLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            <View style={styles.content}>
                {/* Header */}
                <Text style={styles.title}>Welcome Back</Text>

                {/* Email Input */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Email</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Enter your email"
                        placeholderTextColor="#9CA3AF"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setEmail}
                    />
                </View>

                {/* Password Input */}
                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Password</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Enter your password"
                        placeholderTextColor="#9CA3AF"
                        secureTextEntry
                        autoCapitalize="none"
                        value={password}
                        onChangeText={setPassword}
                    />
                </View>

                {/* Forgot Password */}
                <TouchableOpacity 
                    style={styles.forgotPasswordContainer}
                    onPress={() => onNavigateToForgotPassword && onNavigateToForgotPassword()}
                >
                    <Text style={styles.forgotPassword}>Forgot Password?</Text>
                </TouchableOpacity>

                {/* Login Button */}
                <TouchableOpacity
                    style={[styles.loginButton, isLoading && { opacity: 0.6 }]}
                    onPress={handleLogin}
                    disabled={isLoading}
                >
                    <Text style={styles.loginButtonText}>{isLoading ? 'Logging in...' : 'Log In'}</Text>
                </TouchableOpacity>

                {statusText ? (
                    <Text
                        style={[
                            styles.statusText,
                            (statusText.toLowerCase().includes('failed') || statusText.toLowerCase().includes('error') || statusText.toLowerCase().includes('incorrect')) 
                                ? { color: '#B00020', fontSize: 14, fontWeight: '600' }
                                : statusText.toLowerCase().includes('successful')
                                ? { color: '#10B981', fontSize: 14, fontWeight: '600' }
                                : { color: '#6B7280', fontSize: 14 },
                        ]}
                    >
                        {statusText}
                    </Text>
                ) : null}

                {/* Divider */}
                <View style={styles.dividerContainer}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>or</Text>
                    <View style={styles.dividerLine} />
                </View>

                {/* Google Login Button (icon removed to avoid extra dependency) */}
                <TouchableOpacity 
                    style={[styles.googleButton, isGoogleLoading && { opacity: 0.6 }]}
                    onPress={handleGoogleSignIn}
                    disabled={isGoogleLoading || isLoading}
                >
                    <Text style={styles.googleButtonText}>
                        {isGoogleLoading ? 'Signing in...' : 'Continue with Google'}
                    </Text>
                </TouchableOpacity>

                {/* Sign Up Link */}
                <View style={styles.signUpContainer}>
                    <Text style={styles.signUpText}>Don't have an account? </Text>
                    <TouchableOpacity onPress={() => onNavigateToSignUp && onNavigateToSignUp()}>
                        <Text style={styles.signUpLink}>Sign Up</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 40,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#000',
        textAlign: 'center',
        marginBottom: 40,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        paddingVertical: 16,
        paddingHorizontal: 16,
        fontSize: 16,
        color: '#000',
        backgroundColor: '#fff',
    },
    forgotPasswordContainer: {
        alignItems: 'flex-end',
        marginBottom: 30,
    },
    forgotPassword: {
        fontSize: 14,
        color: '#000',
        textDecorationLine: 'underline',
    },
    loginButton: {
        backgroundColor: '#000',
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 30,
    },
    loginButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 30,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#E5E7EB',
    },
    dividerText: {
        marginHorizontal: 16,
        fontSize: 14,
        color: '#9CA3AF',
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
        paddingVertical: 18,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        marginBottom: 30,
        gap: 10,
    },
    googleButtonText: {
        color: '#000',
        fontSize: 16,
        fontWeight: '600',
    },
    signUpContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    signUpText: {
        fontSize: 14,
        color: '#9CA3AF',
    },
    signUpLink: {
        fontSize: 14,
        color: '#000',
        fontWeight: 'bold',
        textDecorationLine: 'underline',
    },
    statusText: {
        textAlign: 'center',
        color: '#6B7280',
        marginTop: 8,
    },
});