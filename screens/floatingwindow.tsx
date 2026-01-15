import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Modal, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

type FloatingWindowProps = {
    activeIndex: number;
    totalSlides: number;
    onSignUp: () => void;
    onLogin: () => void;
};

const FloatingWindow: React.FC<FloatingWindowProps> = ({ activeIndex, totalSlides, onSignUp, onLogin }) => {
    const insets = useSafeAreaInsets();
    const [showTerms, setShowTerms] = useState(false);
    const [showPrivacy, setShowPrivacy] = useState(false);

    const renderSection = (number: number, title: string, content: string[]) => (
        <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#000', marginBottom: 12 }}>
                {number}. {title}
            </Text>
            {content.map((paragraph, index) => (
                <Text key={index} style={{ fontSize: 14, color: '#4B5563', lineHeight: 22, marginBottom: 12 }}>
                    {paragraph}
                </Text>
            ))}
        </View>
    );

    return (
        <>
            <View style={[styles.container, { bottom: Math.max(insets.bottom, 16) + 16 }]}>
                <View style={styles.dotsContainer}>
                    {Array.from({ length: totalSlides }).map((_, idx) => (
                        <View
                            key={`dot-${idx}`}
                            style={[styles.dot, idx === activeIndex ? styles.dotActive : styles.dotInactive]}
                        />
                    ))}
                </View>

                <TouchableOpacity style={styles.primaryButton} activeOpacity={0.85} onPress={onSignUp}>
                    <Text style={styles.primaryButtonText}>Sign Up</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.secondaryButton} activeOpacity={0.85} onPress={onLogin}>
                    <Text style={styles.secondaryButtonText}>Login</Text>
                </TouchableOpacity>

                <Text style={styles.termsText}>
                    By continuing you agree to our{' '}
                    <Text style={styles.linkText} onPress={() => setShowTerms(true)}>Terms of Service</Text>
                    {'\n'}
                    and <Text style={styles.linkText} onPress={() => setShowPrivacy(true)}>Privacy Policy</Text>.
                </Text>
            </View>

            {/* Terms of Service Modal */}
            <Modal visible={showTerms} onRequestClose={() => setShowTerms(false)} animationType="slide">
                <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
                    <View style={{ padding: 20 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                            <Pressable onPress={() => setShowTerms(false)} style={{ padding: 8, marginRight: 8, marginLeft: -8 }}>
                                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                                    <Path d="M15 18l-6-6 6-6" />
                                </Svg>
                            </Pressable>
                            <Text style={{ fontSize: 16, color: '#000', fontWeight: '500' }}>Back</Text>
                        </View>
                        <Text style={{ fontSize: 28, fontWeight: '700', color: '#000', marginBottom: 8 }}>Terms of Service</Text>
                        <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 24 }}>Last Updated: January 10, 2026</Text>

                        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
                            <Text style={{ fontSize: 14, color: '#4B5563', lineHeight: 22, marginBottom: 24 }}>
                                Welcome to our fitness application. By downloading, accessing, or using our mobile application, you agree to be bound by these Terms of Service. If you disagree with any part of the terms, you may not access the service.
                            </Text>

                            {renderSection(1, 'Use of Our Service', [
                                'Our app provides a platform for logging and tracking your workouts. You are responsible for maintaining the confidentiality of the content you provide, including compliance with applicable laws, rules, and regulations. You should consult with your healthcare professional before starting any new fitness program.',
                            ])}

                            {renderSection(2, 'User Accounts', [
                                'To use certain features of our app, you may be required to create an account. You must provide accurate information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms, which may result in immediate termination of your account on our service.',
                            ])}

                            {renderSection(3, 'Intellectual Property', [
                                'The service and its original content, features, and functionality are and will remain the exclusive property of our Company and its licensors. Our trademarks and trade dress may not be used in connection with any product or service without the prior written consent of our company.',
                            ])}

                            {renderSection(4, 'Prohibited Uses', [
                                'You agree not to use the service for any unlawful purposes or any purpose prohibited under this clause. You agree not to use the service in any way that could damage the app, services, or general business of our company.',
                            ])}

                            {renderSection(5, 'Termination', [
                                'We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms. Upon termination, your right to use the service will immediately cease.',
                            ])}

                            {renderSection(6, 'Limitations of Liability', [
                                'In no event shall our company, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses.',
                            ])}

                            {renderSection(7, 'Changes to Terms', [
                                'We reserve the right, at our sole discretion, to modify or replace these Terms at any time. We will try to provide at least 30 days notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion. By continuing to access or use our service after those revisions become effective, you agree to be bound by the revised terms.',
                            ])}
                        </ScrollView>
                    </View>
                </SafeAreaView>
            </Modal>

            {/* Privacy Policy Modal */}
            <Modal visible={showPrivacy} onRequestClose={() => setShowPrivacy(false)} animationType="slide">
                <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
                    <View style={{ padding: 20 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                            <Pressable onPress={() => setShowPrivacy(false)} style={{ padding: 8, marginRight: 8, marginLeft: -8 }}>
                                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                                    <Path d="M15 18l-6-6 6-6" />
                                </Svg>
                            </Pressable>
                            <Text style={{ fontSize: 16, color: '#000', fontWeight: '500' }}>Back</Text>
                        </View>
                        <Text style={{ fontSize: 28, fontWeight: '700', color: '#000', marginBottom: 8 }}>Privacy Policy</Text>
                        <Text style={{ fontSize: 12, color: '#6B7280', marginBottom: 24 }}>Last updated: January 14, 2026</Text>

                        <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
                            {renderSection(1, 'Introduction', [
                                'Welcome to Flex Log! We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our mobile application ("Application"). Because we respect your privacy, we do not agree with the terms of this privacy policy, please do not access the Application.',
                            ])}

                            {renderSection(2, 'Information We Collect', [
                                'We collect only what is necessary to provide the app’s core features.',
                                '• Account Data: Information such as your name, email address, and password.',
                                '• Profile information: height, weight, age, activity level',
                                '• Workout data: exercises, sets, reps, logged dates, progress, streaks',
                                '•App usage data: basic app interactions to improve performance and reliability',
                            ])}

                            {renderSection(3, 'How We Use Your Information', [
                                'We use your data to:',
                                '• Create and manage your account.',
                                '• Track your workout progress and provide you with statistics.',
                                '• Personalize your app experience.',
                                '• Communicate important updates related to your account',
                                'We do not sell your personal data.',
                            ])}

                            {renderSection(4, 'Data Storage & Security', [
                                '• Your data is securely stored on our servers',
                                '• We follow standard security practices to protect your information',
                                '• Access to data is limited to authorized systems only',
                            ])}

                            {renderSection(5, 'Data Sharing', [
                                'We do not share your personal data with third parties, except:',
                                '• When required by law',
                                '• To protect the safety, rights, or integrity of Logger and its users',
                            ])}

                            {renderSection(6, 'Data Retention', [
                                'Your data is stored as long as your account remains active.',
                                ' If you request account deletion, your data will be permanently removed from our systems.',
                            ])}
                            {renderSection(7, 'Your Rights', [
                                'You have the right to:',
                                '• Access your personal data',
                                '• Update or correct your information',
                                '• Request deletion of your account and associated data',
                            ])}

                            {renderSection(8, 'Children’s Privacy', [
                                'Logger is not intended for users under the age of 13.',
                                ' We do not knowingly collect data from children.',
                            ])}

                            {renderSection(9, 'Changes to This Policy', [
                                'We may update this Privacy Policy from time to time.',
                                'Any changes will be reflected within the app.',
                            ])}
                            {renderSection(10, 'Contact Us', [
                                'If you have any questions or concerns about this Privacy Policy, you can contact us at:',
                                'Email: support@arthlete.fit',
                                'Phone No: 7208315878',
                            ])}
                        </ScrollView>
                    </View>
                </SafeAreaView>
            </Modal>
        </>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 20,
        right: 20,
        alignItems: 'center',
    },
    dotsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 30,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginHorizontal: 5,
    },
    dotInactive: {
        backgroundColor: '#E2E8F0',
    },
    dotActive: {
        backgroundColor: '#111111',
    },
    primaryButton: {
        width: '100%',
        paddingVertical: 14,
        borderRadius: 18,
        backgroundColor: '#111111',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
    secondaryButton: {
        width: '100%',
        paddingVertical: 14,
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryButtonText: {
        color: '#111111',
        fontSize: 16,
        fontWeight: '600',
    },
    termsText: {
        marginTop: 20,
        textAlign: 'center',
        fontSize: 12,
        color: '#4B5563',
    },
    linkText: {
        textDecorationLine: 'underline',
        color: '#1F2937',
    },
});

export default FloatingWindow;

