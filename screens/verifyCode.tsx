import React, { useState, useRef, useEffect } from 'react';
import { StatusBar, StyleSheet, Text, View, TextInput, TouchableOpacity, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_ENDPOINTS } from '../config/api';
import { apiRequest } from '../utils/api';

type VerifyCodeScreenProps = {
    onNavigateBack?: () => void;
    onNavigateToNewPassword?: () => void;
};

const RESET_EMAIL_KEY = '@reset_password_email';
const OTP_KEY = '@reset_password_otp';
const OTP_VERIFIED_KEY = '@reset_password_verified';

export default function VerifyCodeScreen({ onNavigateBack, onNavigateToNewPassword }: VerifyCodeScreenProps) {
    const [code, setCode] = useState(['', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const inputRefs = useRef<(TextInput | null)[]>([]);

    useEffect(() => {
        // Focus first input on mount
        inputRefs.current[0]?.focus();
    }, []);

    const handleCodeChange = (text: string, index: number) => {
        // Only allow numbers
        const numericText = text.replace(/[^0-9]/g, '');
        
        if (numericText.length > 1) {
            // Handle paste
            const pastedCode = numericText.slice(0, 4).split('');
            const newCode = [...code];
            pastedCode.forEach((digit, i) => {
                if (index + i < 4) {
                    newCode[index + i] = digit;
                }
            });
            setCode(newCode);
            
            // Focus the last filled input or the next empty one
            const nextEmptyIndex = newCode.findIndex((c, i) => i >= index && !c);
            if (nextEmptyIndex !== -1 && nextEmptyIndex < 4) {
                inputRefs.current[nextEmptyIndex]?.focus();
            } else {
                inputRefs.current[3]?.focus();
            }
        } else {
            // Single digit input
            const newCode = [...code];
            newCode[index] = numericText;
            setCode(newCode);
            
            // Auto-focus next input
            if (numericText && index < 3) {
                inputRefs.current[index + 1]?.focus();
            }
        }
        
        setError('');
    };

    const handleKeyPress = (e: any, index: number) => {
        if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handleVerify = async () => {
        setError('');

        const enteredCode = code.join('');
        
        if (enteredCode.length !== 4) {
            setError('Please enter the complete 4-digit code');
            return;
        }

        setLoading(true);

        try {
            // Get stored OTP
            const storedOTP = await AsyncStorage.getItem(OTP_KEY);
            const email = await AsyncStorage.getItem(RESET_EMAIL_KEY);

            if (!email) {
                setError('Email not found. Please start the password reset process again.');
                setLoading(false);
                return;
            }

            // Try to verify OTP with backend
            try {
                const response = await apiRequest(API_ENDPOINTS.RESET_PASSWORD, {
                    method: 'POST',
                    body: JSON.stringify({
                        email: email,
                        otp: enteredCode,
                    }),
                });

                const result = await response.json().catch(() => ({}));

                if (response.ok) {
                    // OTP verified by backend
                    await AsyncStorage.setItem(OTP_VERIFIED_KEY, 'true');
                    if (onNavigateToNewPassword) {
                        onNavigateToNewPassword();
                    }
                    return;
                } else {
                    // Backend verification failed
                    if (result?.message) {
                        setError(result.message);
                    } else {
                        // Fallback to local verification for development
                        if (storedOTP && storedOTP === enteredCode) {
                            await AsyncStorage.setItem(OTP_VERIFIED_KEY, 'true');
                            if (onNavigateToNewPassword) {
                                onNavigateToNewPassword();
                            }
                            return;
                        } else {
                            setError('Invalid code. Please try again.');
                        }
                    }
                }
            } catch (apiError: any) {
                // Backend not available, use local verification for development
                if (storedOTP && storedOTP === enteredCode) {
                    await AsyncStorage.setItem(OTP_VERIFIED_KEY, 'true');
                    if (onNavigateToNewPassword) {
                        onNavigateToNewPassword();
                    }
                } else {
                    setError('Invalid code. Please try again.');
                }
            }
        } catch (error: any) {
            console.error('Error verifying code:', error);
            setError('An error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendCode = async () => {
        setError('');
        setCode(['', '', '', '']);
        
        // Get email and resend OTP
        const email = await AsyncStorage.getItem(RESET_EMAIL_KEY);
        if (email) {
            try {
                const response = await apiRequest(API_ENDPOINTS.FORGOT_PASSWORD, {
                    method: 'POST',
                    body: JSON.stringify({
                        email: email,
                    }),
                });

                const result = await response.json().catch(() => ({}));

                if (response.ok && result?.data?.otp) {
                    await AsyncStorage.setItem(OTP_KEY, result.data.otp);
                } else {
                    // Generate new mock OTP for development
                    const mockOTP = Math.floor(1000 + Math.random() * 9000).toString();
                    await AsyncStorage.setItem(OTP_KEY, mockOTP);
                    console.log('New mock OTP generated:', mockOTP); // Remove in production
                }
            } catch (error) {
                // Generate new mock OTP for development
                const mockOTP = Math.floor(1000 + Math.random() * 9000).toString();
                await AsyncStorage.setItem(OTP_KEY, mockOTP);
                console.log('New mock OTP generated:', mockOTP); // Remove in production
            }
        }
        
        // Focus first input
        inputRefs.current[0]?.focus();
    };

    return (
        <>
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="dark-content" />

                <View style={styles.content}>
                    {/* Back Button */}
                    <Pressable style={styles.backButton} onPress={() => onNavigateBack && onNavigateBack()}>
                        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                            <Path d="M15 18L9 12L15 6" stroke="#0F172A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                        </Svg>
                    </Pressable>

                    {/* Title */}
                    <Text style={styles.title}>Verify Code</Text>

                    {/* Subtitle */}
                    <Text style={styles.subtitle}>Enter the 4-digit code we emailed you</Text>

                    {/* Error Message */}
                    {error ? (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    ) : null}

                    {/* Code Input Fields */}
                    <View style={styles.codeContainer}>
                        {code.map((digit, index) => (
                            <TextInput
                                key={index}
                                ref={(ref) => (inputRefs.current[index] = ref)}
                                style={[styles.codeInput, error && styles.codeInputError]}
                                value={digit}
                                onChangeText={(text) => handleCodeChange(text, index)}
                                onKeyPress={(e) => handleKeyPress(e, index)}
                                maxLength={1}
                                keyboardType="number-pad"
                                textAlign="center"
                                editable={!loading}
                            />
                        ))}
                    </View>

                    {/* Resend Code */}
                    <View style={styles.resendContainer}>
                        <Text style={styles.resendText}>Didn't receive it? </Text>
                        <TouchableOpacity onPress={handleResendCode} disabled={loading}>
                            <Text style={[styles.resendLink, loading && styles.resendLinkDisabled]}>Resend Code</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
            {/* Verify Button - Fixed at bottom */}
            <SafeAreaView edges={['bottom']} style={styles.buttonContainer}>
                <TouchableOpacity 
                    style={[styles.verifyButton, loading && styles.verifyButtonDisabled]}
                    onPress={handleVerify}
                    disabled={loading}
                >
                    <Text style={styles.verifyButtonText}>
                        {loading ? 'Verifying...' : 'Verify'}
                    </Text>
                </TouchableOpacity>
            </SafeAreaView>
        </>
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
    buttonContainer: {
        paddingHorizontal: 20,
        paddingTop: 20,
        backgroundColor: '#fff',
    },
    backButton: {
        alignSelf: 'flex-start',
        padding: 8,
        marginBottom: 40,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#000',
        textAlign: 'center',
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: 40,
        paddingHorizontal: 20,
    },
    codeContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        marginBottom: 24,
    },
    codeInput: {
        width: 60,
        height: 60,
        borderWidth: 1,
        borderColor: '#000',
        borderRadius: 8,
        fontSize: 24,
        fontWeight: 'bold',
        color: '#000',
        backgroundColor: '#fff',
    },
    resendContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    resendText: {
        fontSize: 14,
        color: '#6B7280',
    },
    resendLink: {
        fontSize: 14,
        color: '#000',
        textDecorationLine: 'underline',
    },
    verifyButton: {
        backgroundColor: '#000',
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        width: '100%',
    },
    verifyButtonDisabled: {
        opacity: 0.6,
    },
    verifyButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    errorContainer: {
        backgroundColor: '#fee2e2',
        borderRadius: 12,
        padding: 12,
        marginBottom: 20,
    },
    errorText: {
        color: '#dc2626',
        fontSize: 14,
        textAlign: 'center',
    },
    codeInputError: {
        borderColor: '#dc2626',
    },
    resendLinkDisabled: {
        opacity: 0.5,
    },
});

