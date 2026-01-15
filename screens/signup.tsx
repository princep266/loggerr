import { StatusBar, StyleSheet, Text, View, TextInput, TouchableOpacity, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { API_ENDPOINTS } from '../config/api';
import { storage } from '../utils/storage';
import { apiRequest } from '../utils/api';
import { signInWithGoogle } from '../utils/googleSignIn';

type SignUpScreenProps = {
    onNavigateBack?: () => void;
    onNavigateToLogin?: () => void;
    onAuthComplete?: (source?: 'login' | 'signup') => void;
};

export default function SignUpScreen({ onNavigateBack, onNavigateToLogin, onAuthComplete }: SignUpScreenProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [otpInput, setOtpInput] = useState('');
    const [otpStateId, setOtpStateId] = useState('');
    const [statusText, setStatusText] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const EMAIL_OTP_API_KEY = '96f4330c-17da-48c5-a5e6-ef46cee5dd99';
    const EMAIL_OTP_API_SECRET = 'd4tso5lvrvjs73kpte40.abqXmkL6gtctjt9XNdQzRi';
    const MOJOAUTH_SEND_OTP_URL = 'https://api.mojoauth.com/users/emailotp';
    const MOJOAUTH_VERIFY_OTP_URL = 'https://api.mojoauth.com/users/emailotp/verify';

    // Email validation helper
    const isValidEmail = (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email.trim());
    };

    const sendOtp = async () => {
        // Validation
        if (!username.trim()) {
            setStatusText('Please enter a username.');
            return;
        }
        if (!email.trim()) {
            setStatusText('Enter your email to receive an OTP.');
            return;
        }
        if (!isValidEmail(email)) {
            setStatusText('Please enter a valid email address.');
            return;
        }
        if (!password || password.length < 6) {
            setStatusText('Password must be at least 6 characters.');
            return;
        }
        if (password !== confirmPassword) {
            setStatusText('Passwords do not match.');
            return;
        }
        setIsSending(true);
        setStatusText('Sending OTP...');
        try {
            const resp = await fetch(MOJOAUTH_SEND_OTP_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': EMAIL_OTP_API_KEY,
                    'X-API-Secret': EMAIL_OTP_API_SECRET,
                },
                body: JSON.stringify({ email: email.trim() }),
            });
            const data = await resp.json().catch(() => ({}));
            
            // Log the response for debugging
            console.log('OTP Send Response:', {
                status: resp.status,
                ok: resp.ok,
                data: data
            });
            
            if (!resp.ok) {
                const errorMsg = data?.message || data?.error || `Failed to send OTP (Status: ${resp.status})`;
                console.error('OTP Send Error:', errorMsg, data);
                throw new Error(errorMsg);
            }
            // MojoAuth returns state_id for verification
            if (data?.state_id) {
                setOtpStateId(data.state_id);
                console.log('OTP State ID saved:', data.state_id);
            } else {
                console.warn('No state_id in response:', data);
                throw new Error('Failed to get OTP verification ID. Please try again.');
            }
            setOtpSent(true);
            setStatusText('OTP sent to your email. Enter it below.');
        } catch (err: any) {
            console.error('Send OTP Error:', err);
            setStatusText(err?.message || 'Unable to send OTP right now.');
        } finally {
            setIsSending(false);
        }
    };

    const verifyOtpAndRegister = async () => {
        if (!otpStateId) {
            setStatusText('Send OTP first.');
            return;
        }
        if (!otpInput.trim()) {
            setStatusText('Enter the OTP sent to your email.');
            return;
        }
        if (!email.trim()) {
            setStatusText('Email is required.');
            return;
        }
        setIsVerifying(true);
        setStatusText('Verifying OTP...');
        try {
            // Step 1: Verify OTP with MojoAuth
            const otpVerifyBody: any = { 
                state_id: otpStateId, 
                otp: otpInput.trim() 
            };
            
            // Some OTP services require email in verification, let's include it
            const otpResp = await fetch(MOJOAUTH_VERIFY_OTP_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': EMAIL_OTP_API_KEY,
                    'X-API-Secret': EMAIL_OTP_API_SECRET,
                },
                body: JSON.stringify(otpVerifyBody),
            });
            
            const otpData = await otpResp.json().catch(() => ({}));
            
            // Log the response for debugging
            console.log('OTP Verification Response:', {
                status: otpResp.status,
                ok: otpResp.ok,
                data: otpData,
                state_id: otpStateId,
                otp_length: otpInput.trim().length
            });
            
            if (!otpResp.ok) {
                // More specific error messages
                let errorMsg = 'Invalid OTP. Please try again.';
                if (otpData?.message) {
                    errorMsg = otpData.message;
                } else if (otpData?.error) {
                    errorMsg = otpData.error;
                } else if (otpResp.status === 400) {
                    errorMsg = 'Invalid OTP format. Please check and try again.';
                } else if (otpResp.status === 401) {
                    errorMsg = 'Invalid or expired OTP. Please request a new one.';
                } else if (otpResp.status === 404) {
                    errorMsg = 'OTP session not found. Please request a new OTP.';
                }
                console.error('OTP Verification Error:', {
                    status: otpResp.status,
                    message: errorMsg,
                    response: otpData
                });
                throw new Error(errorMsg);
            }

            // Step 2: OTP verified, now register user with backend
            setStatusText('OTP verified! Creating your account...');
            const registerResp = await apiRequest(API_ENDPOINTS.REGISTER, {
                method: 'POST',
                body: JSON.stringify({
                    username: username.trim(),
                    email: email.trim(),
                    password: password,
                }),
            });

            const registerData = await registerResp.json().catch(() => ({}));
            
            // Log registration response for debugging
            console.log('Registration Response:', {
                status: registerResp.status,
                ok: registerResp.ok,
                data: registerData
            });
            
            if (!registerResp.ok) {
                const errorMsg = registerData?.message || registerData?.error || `Registration failed (Status: ${registerResp.status})`;
                console.error('Registration Error:', errorMsg, registerData);
                throw new Error(errorMsg);
            }

            // Step 3: Store tokens and user data so onboarding can save profile fields
            if (registerData?.data?.accessToken) {
                await storage.setAccessToken(registerData.data.accessToken);
                console.log('Access token stored after signup');
            }
            if (registerData?.data?.refreshToken) {
                await storage.setRefreshToken(registerData.data.refreshToken);
                console.log('Refresh token stored after signup');
            }
            if (registerData?.data?.user) {
                await storage.setUserData(registerData.data.user);
                console.log('User data stored after signup');
            }

            setStatusText('Account created successfully!');
            // Call onAuthComplete after a short delay to show success message
            setTimeout(() => {
                onAuthComplete && onAuthComplete('signup');
            }, 500);
        } catch (err: any) {
            console.error('Signup Error:', err);
            const errorMessage = err?.message || 'Registration failed. Please try again.';
            setStatusText(errorMessage);
        } finally {
            setIsVerifying(false);
        }
    };

    const handleGoogleSignUp = async () => {
        setIsGoogleLoading(true);
        setStatusText('Signing up with Google...');

        try {
            // Sign in with Google
            const googleResult = await signInWithGoogle();

            if (!googleResult.success) {
                setStatusText(googleResult.error || 'Google Sign-Up failed. Please try again.');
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
                let errorMsg = 'Google Sign-Up failed. Please try again.';
                
                if (data?.message) {
                    errorMsg = data.message;
                } else if (data?.error) {
                    errorMsg = data.error;
                } else if (response.status === 400) {
                    errorMsg = 'Invalid request. Please try again.';
                } else if (response.status === 0 || !response.status) {
                    errorMsg = 'Network error. Please check your connection and try again.';
                } else {
                    errorMsg = `Google Sign-Up failed (Status: ${response.status}). Please try again.`;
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

            setStatusText('Account created successfully!');
            // Call onAuthComplete after a short delay to show success message
            setTimeout(() => {
                onAuthComplete && onAuthComplete('signup');
            }, 500);
        } catch (err: any) {
            console.error('Google Sign-Up Exception:', err);
            const errorMessage = err?.message || 'Google Sign-Up failed. Please try again.';
            setStatusText(errorMessage);
        } finally {
            setIsGoogleLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />

            <View style={styles.content}>
                {/* Back Button */}
                <Pressable style={styles.backButton} onPress={() => onNavigateBack && onNavigateBack()}>
                    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                        <Path d="M19 12H5M12 19l-7-7 7-7" stroke="#0F172A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                </Pressable>

                {/* Header */}
                <Text style={styles.title}>Create an account</Text>

                {/* Username Input */}
                <TextInput
                    style={styles.input}
                    placeholder="Username"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="none"
                    value={username}
                    onChangeText={setUsername}
                    editable={!otpSent}
                />

                {/* Email Input */}
                <TextInput
                    style={styles.input}
                    placeholder="Email"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={email}
                    onChangeText={setEmail}
                    editable={!otpSent}
                />

                {/* Password Input */}
                <View style={styles.passwordContainer}>
                    <TextInput
                        style={styles.passwordInput}
                        placeholder="Password"
                        placeholderTextColor="#9CA3AF"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        value={password}
                        onChangeText={setPassword}
                        editable={!otpSent}
                    />
                    <Pressable
                        style={styles.eyeIcon}
                        onPress={() => setShowPassword(!showPassword)}
                    >
                        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                            {showPassword ? (
                                <>
                                    <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                    <Circle cx="12" cy="12" r="3" stroke="#9CA3AF" strokeWidth={2} />
                                </>
                            ) : (
                                <>
                                    <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                    <Line x1="1" y1="1" x2="23" y2="23" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                </>
                            )}
                        </Svg>
                    </Pressable>
                </View>

                {/* Confirm Password Input */}
                <View style={styles.passwordContainer}>
                    <TextInput
                        style={styles.passwordInput}
                        placeholder="Confirm Password"
                        placeholderTextColor="#9CA3AF"
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        editable={!otpSent}
                    />
                    <Pressable
                        style={styles.eyeIcon}
                        onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                            {showConfirmPassword ? (
                                <>
                                    <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                    <Circle cx="12" cy="12" r="3" stroke="#9CA3AF" strokeWidth={2} />
                                </>
                            ) : (
                                <>
                                    <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                    <Line x1="1" y1="1" x2="23" y2="23" stroke="#9CA3AF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                </>
                            )}
                        </Svg>
                    </Pressable>
                </View>

                {/* Sign Up Button */}
                {!otpSent ? (
                    <TouchableOpacity
                        style={[styles.signUpButton, isSending && { opacity: 0.6 }]}
                        onPress={sendOtp}
                        disabled={isSending}
                    >
                        <Text style={styles.signUpButtonText}>{isSending ? 'Sending...' : 'Send OTP & Sign Up'}</Text>
                    </TouchableOpacity>
                ) : (
                    <>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter OTP"
                            placeholderTextColor="#9CA3AF"
                            keyboardType="number-pad"
                            value={otpInput}
                            onChangeText={setOtpInput}
                        />
                        <TouchableOpacity
                            style={[styles.signUpButton, isVerifying && { opacity: 0.6 }]}
                            onPress={verifyOtpAndRegister}
                            disabled={isVerifying}
                        >
                            <Text style={styles.signUpButtonText}>{isVerifying ? 'Creating account...' : 'Verify OTP & Sign Up'}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            onPress={() => {
                                setOtpInput(''); // Clear OTP input when resending
                                sendOtp();
                            }} 
                            style={{ alignSelf: 'center', marginBottom: 12 }}
                            disabled={isSending}
                        >
                            <Text style={{ color: '#000', fontWeight: '600', opacity: isSending ? 0.5 : 1 }}>
                                {isSending ? 'Resending...' : 'Resend OTP'}
                            </Text>
                        </TouchableOpacity>
                    </>
                )}

                {statusText ? (
                    <Text
                        style={[
                            styles.statusText,
                            (statusText.toLowerCase().includes('invalid') || statusText.toLowerCase().includes('failed') || statusText.toLowerCase().includes('error') || statusText.toLowerCase().includes('already exists')) 
                                ? { color: '#B00020', fontSize: 14, fontWeight: '600' }
                                : statusText.toLowerCase().includes('successfully')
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
                    <Text style={styles.dividerText}>OR</Text>
                    <View style={styles.dividerLine} />
                </View>

                {/* Google Sign Up Button (icon removed to avoid extra dependency) */}
                <TouchableOpacity 
                    style={[styles.googleButton, (isGoogleLoading || isSending || isVerifying) && { opacity: 0.6 }]}
                    onPress={handleGoogleSignUp}
                    disabled={isGoogleLoading || isSending || isVerifying}
                >
                    <Text style={styles.googleButtonText}>
                        {isGoogleLoading ? 'Signing up...' : 'Continue with Google'}
                    </Text>
                </TouchableOpacity>

                {/* Login Link */}
                <View style={styles.loginContainer}>
                    <Text style={styles.loginText}>Already have an account? </Text>
                    <TouchableOpacity onPress={() => onNavigateToLogin && onNavigateToLogin()}>
                        <Text style={styles.loginLink}>Log In</Text>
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
        paddingTop: 20,
    },
    backButton: {
        alignSelf: 'flex-start',
        padding: 8,
        marginBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#000',
        textAlign: 'center',
        marginBottom: 40,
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
        marginBottom: 16,
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        marginBottom: 16,
        backgroundColor: '#fff',
    },
    passwordInput: {
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 16,
        fontSize: 16,
        color: '#000',
    },
    eyeIcon: {
        padding: 8,
    },
    signUpButton: {
        backgroundColor: '#000',
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 100,
        marginBottom: 30,
    },
    signUpButtonText: {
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
    loginContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loginText: {
        fontSize: 14,
        color: '#9CA3AF',
    },
    loginLink: {
        fontSize: 14,
        color: '#000',
        fontWeight: 'bold',
    },
    statusText: {
        textAlign: 'center',
        color: '#6B7280',
        marginTop: 8,
    },
});