import React, { useState } from 'react';
import { StatusBar, StyleSheet, Text, View, TextInput, TouchableOpacity, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { API_ENDPOINTS } from '../config/api';
import { apiRequest } from '../utils/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ForgotPasswordScreenProps = {
    onNavigateBack?: () => void;
    onNavigateToOtp?: () => void;
};

const RESET_EMAIL_KEY = '@reset_password_email';

export default function ForgotPasswordScreen({ onNavigateBack, onNavigateToOtp }: ForgotPasswordScreenProps) {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const validateEmail = (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const handleSendOTP = async () => {
        setError('');

        if (!email.trim()) {
            setError('Please enter your email address');
            return;
        }

        if (!validateEmail(email.trim())) {
            setError('Please enter a valid email address');
            return;
        }

        setLoading(true);

        try {
            // Store email for password reset
            await AsyncStorage.setItem(RESET_EMAIL_KEY, email.trim());

            // Call forgot password endpoint to send OTP
            try {
                const response = await apiRequest(API_ENDPOINTS.FORGOT_PASSWORD, {
                    method: 'POST',
                    body: JSON.stringify({
                        email: email.trim(),
                    }),
                });

                const result = await response.json().catch(() => ({}));

                if (!response.ok) {
                    // If endpoint doesn't exist, generate a mock OTP for development
                    // In production, this should always call the backend
                    console.log('Forgot password endpoint not available, using mock OTP for development');
                    // Generate a 4-digit OTP and store it for verification
                    const mockOTP = Math.floor(1000 + Math.random() * 9000).toString();
                    await AsyncStorage.setItem('@reset_password_otp', mockOTP);
                    console.log('Mock OTP generated:', mockOTP); // Remove in production
                } else {
                    // Store OTP from response if provided
                    if (result?.data?.otp) {
                        await AsyncStorage.setItem('@reset_password_otp', result.data.otp);
                    }
                }
            } catch (apiError: any) {
                // If endpoint doesn't exist, generate a mock OTP for development
                console.log('Forgot password endpoint error, using mock OTP for development:', apiError.message);
                const mockOTP = Math.floor(1000 + Math.random() * 9000).toString();
                await AsyncStorage.setItem('@reset_password_otp', mockOTP);
                console.log('Mock OTP generated:', mockOTP); // Remove in production
            }

            // Navigate to OTP verification screen
            if (onNavigateToOtp) {
                onNavigateToOtp();
            }
        } catch (error: any) {
            console.error('Error in forgot password:', error);
            setError(error?.message || 'An error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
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

                {/* Header */}
                <Text style={styles.title}>Forgot Password</Text>
                <Text style={styles.subtitle}>Enter your email address and we'll send you a link to reset your password.</Text>

                {/* Error Message */}
                {error ? (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                ) : null}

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
                        onChangeText={(text) => {
                            setEmail(text);
                            setError('');
                        }}
                        editable={!loading}
                    />
                </View>
            </View>
        </SafeAreaView>
        {/* Send OTP Button - Fixed at bottom */}
        <SafeAreaView edges={['bottom']} style={styles.buttonContainer}>
            <TouchableOpacity 
                style={[styles.sendButton, loading && styles.sendButtonDisabled]}
                onPress={handleSendOTP}
                disabled={loading}
            >
                <Text style={styles.sendButtonText}>
                    {loading ? 'Sending...' : 'Send OTP'}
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
        marginBottom: 20,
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
        lineHeight: 20,
    },
    inputGroup: {
        marginBottom: 30,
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
    sendButton: {
        backgroundColor: '#000',
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
    },
    sendButtonDisabled: {
        opacity: 0.6,
    },
    sendButtonText: {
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
    },
});

