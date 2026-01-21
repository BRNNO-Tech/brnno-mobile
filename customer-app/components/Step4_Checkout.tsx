import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CardField, useStripe } from '@stripe/stripe-react-native';
import { api } from '../services/api';
import { useBookingStore } from '../store/bookingStore';

interface Props {
    onBack: () => void;
}

export default function Step4_Checkout({ onBack }: Props) {
    const router = useRouter();
    const bookingData = useBookingStore();
    const { confirmPayment: stripeConfirmPayment } = useStripe();

    // Check if Stripe publishable key is set
    const stripeKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (__DEV__) {
        console.log('Stripe Publishable Key:', stripeKey ? `${stripeKey.substring(0, 10)}...` : 'MISSING');
    }

    // AUTO-FILL FOR TESTING
    const [name, setName] = useState(__DEV__ ? 'John Test' : bookingData.customerName);
    const [email, setEmail] = useState(__DEV__ ? 'test@brnno.com' : bookingData.customerEmail);
    const [phone, setPhone] = useState(__DEV__ ? '3854500241' : bookingData.customerPhone);
    const [isProcessing, setIsProcessing] = useState(false);

    const handlePayment = async () => {
        if (!name.trim() || !email.trim() || !phone.trim()) {
            Alert.alert('Missing Info', 'Please fill in all fields');
            return;
        }

        // Check Stripe key
        if (!stripeKey) {
            Alert.alert('Stripe Error', 'Stripe publishable key is missing. Please add EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY to your .env file and restart the app.');
            return;
        }

        setIsProcessing(true);

        try {
            bookingData.setCustomerInfo(name, email, phone);

            const result = await api.createPaymentIntent({
                amount: bookingData.servicePrice,
                customerEmail: email,
                service: bookingData.selectedService,
                date: bookingData.selectedDate,
                address: bookingData.address
            });

            const { clientSecret, paymentIntentId } = result;

            // Check if we got the clientSecret
            if (!clientSecret) {
                Alert.alert('Error', 'Failed to create payment intent. Please try again.');
                setIsProcessing(false);
                return;
            }

            console.log('About to confirm payment with Stripe...');
            const { paymentIntent, error } = await stripeConfirmPayment(clientSecret, {
                paymentMethodType: 'Card',
            });

            console.log('Payment confirmation result:', { 
                paymentIntent: paymentIntent ? { status: paymentIntent.status, id: paymentIntent.id } : null,
                error: error ? { message: error.message, code: error.code } : null
            });

            if (error) {
                console.log('Payment error occurred:', error);
                Alert.alert('Payment Failed', error.message);
                setIsProcessing(false);
                return;
            }

            console.log('Payment intent status:', paymentIntent?.status);
            if (paymentIntent?.status === 'Succeeded') {
                console.log('Payment succeeded! Proceeding to create booking...');
                // Check for null/undefined values
                const missingFields = [];
                if (!paymentIntentId) missingFields.push('paymentIntentId');
                if (!bookingData.selectedService) missingFields.push('selectedService');
                if (!bookingData.servicePrice) missingFields.push('servicePrice');
                if (!bookingData.selectedDate) missingFields.push('selectedDate');
                if (!bookingData.selectedTime) missingFields.push('selectedTime');
                if (!bookingData.address) missingFields.push('address');

                if (missingFields.length > 0) {
                    Alert.alert('Missing Data', `Missing fields: ${missingFields.join(', ')}`);
                    setIsProcessing(false);
                    return;
                }

                console.log('Creating booking with data:', {
                    paymentIntentId,
                    customerName: name,
                    customerEmail: email,
                    vehicle: bookingData.vehicle,
                    service: bookingData.selectedService,
                });

                const result = await api.createBooking({
                    paymentIntentId,
                    customerName: name,
                    customerEmail: email,
                    customerPhone: phone,
                    vehicle: bookingData.vehicle,
                    service: bookingData.selectedService,
                    servicePrice: bookingData.servicePrice,
                    date: bookingData.selectedDate,
                    time: bookingData.selectedTime,
                    address: bookingData.address,
                    location: bookingData.location,
                });

                console.log('Booking creation result:', result);
                const { bookingId } = result;
                console.log('Extracted bookingId:', bookingId);

                // Store booking details before resetting store
                const bookingDetails = {
                    bookingId: bookingId || '',
                    service: bookingData.selectedService || '',
                    date: bookingData.selectedDate || '',
                    time: bookingData.selectedTime || '',
                    address: bookingData.address || '',
                    vehicleYear: bookingData.vehicle?.year || '',
                    vehicleMake: bookingData.vehicle?.make || '',
                    vehicleModel: bookingData.vehicle?.model || '',
                    customerName: name, // NEW
                    customerEmail: email, // NEW
                };

                // Reset booking store
                bookingData.resetBooking();

                // Stop processing state before navigation
                setIsProcessing(false);

                // Navigate to matching detailer screen with booking details
                console.log('=== NAVIGATION START ===');
                console.log('Navigating to matching-detailer with:', bookingDetails);
                console.log('Router available:', !!router);
                console.log('Router type:', typeof router);
                
                // Navigate immediately - use replace to prevent going back to checkout
                try {
                    console.log('Calling router.push with pathname: /matching-detailer');
                    router.push({
                        pathname: '/matching-detailer',
                        params: {
                            bookingId: bookingDetails.bookingId,
                            bookingDetails: JSON.stringify({
                                date: bookingDetails.date,
                                time: bookingDetails.time,
                                serviceName: bookingDetails.service,
                                address: bookingDetails.address,
                            }),
                            // Also pass individual params for backward compatibility
                            ...bookingDetails,
                        }
                    });
                    console.log('Router.push called successfully');
                } catch (navErr: any) {
                    console.error('Navigation error caught:', navErr);
                    throw navErr; // Re-throw to be caught by outer catch
                }
                
                console.log('=== NAVIGATION END ===');
                return; // Exit early to prevent finally block from running
            } else {
                console.log('Payment did not succeed. Status:', paymentIntent?.status);
                Alert.alert('Payment Not Completed', `Payment status: ${paymentIntent?.status || 'Unknown'}`);
                setIsProcessing(false);
            }
        } catch (error: any) {
            console.error('Payment/Booking error:', error);
            console.error('Error code:', error.code);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
            Alert.alert('ERROR', `Code: ${error.code}\n\nMessage: ${error.message}`);
            setIsProcessing(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>Complete Booking</Text>
                    <Text style={styles.subtitle}>Review your details and payment</Text>
                </View>

                {/* Booking Summary */}
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryTitle}>Booking Summary</Text>
                    
                    {bookingData.vehicle && (
                        <>
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>Vehicle:</Text>
                                <Text style={styles.summaryValue}>
                                    {bookingData.vehicle.year} {bookingData.vehicle.make} {bookingData.vehicle.model}
                                </Text>
                            </View>
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>Color:</Text>
                                <Text style={styles.summaryValue}>{bookingData.vehicle.color}</Text>
                            </View>
                            {bookingData.vehicle.licensePlate && (
                                <View style={styles.summaryRow}>
                                    <Text style={styles.summaryLabel}>Plate:</Text>
                                    <Text style={styles.summaryValue}>{bookingData.vehicle.licensePlate}</Text>
                                </View>
                            )}
                        </>
                    )}
                    
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Service:</Text>
                        <Text style={styles.summaryValue}>{bookingData.selectedService}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Date:</Text>
                        <Text style={styles.summaryValue}>{bookingData.selectedDate}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Time:</Text>
                        <Text style={styles.summaryValue}>{bookingData.selectedTime}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Address:</Text>
                        <Text style={styles.summaryValue}>{bookingData.address}</Text>
                    </View>
                    <View style={[styles.summaryRow, styles.totalRow]}>
                        <Text style={styles.totalLabel}>Total:</Text>
                        <Text style={styles.totalValue}>${bookingData.servicePrice}</Text>
                    </View>
                </View>

                {/* Customer Info Form */}
                <View style={styles.formSection}>
                    <Text style={styles.sectionTitle}>Your Information</Text>

                    <TextInput
                        style={styles.input}
                        placeholder="Full Name"
                        value={name}
                        onChangeText={setName}
                        autoCapitalize="words"
                    />

                    <TextInput
                        style={styles.input}
                        placeholder="Email"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />

                    <TextInput
                        style={styles.input}
                        placeholder="Phone Number"
                        value={phone}
                        onChangeText={setPhone}
                        keyboardType="phone-pad"
                    />
                </View>

                {/* Payment Section */}
                <View style={styles.formSection}>
                    <Text style={styles.sectionTitle}>Payment</Text>
                    <View style={styles.cardFieldContainer}>
                        <CardField
                                postalCodeEnabled={true}
                                placeholders={{
                                    number: '4242 4242 4242 4242',
                                    expiration: 'MM/YY',
                                    cvc: 'CVC',
                                    postalCode: 'ZIP Code',
                                }}
                                cardStyle={{
                                    backgroundColor: '#FFFFFF',
                                    textColor: '#000000',
                                    borderColor: '#E5E7EB',
                                    borderWidth: 1,
                                    borderRadius: 12,
                                }}
                                style={styles.cardField}
                            />
                    </View>
                </View>
            </ScrollView>

            {/* Footer Buttons */}
            <View style={styles.footer}>
                <TouchableOpacity onPress={onBack} style={styles.backButton}>
                    <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={handlePayment}
                    disabled={isProcessing || !name.trim() || !email.trim() || !phone.trim()}
                    style={[styles.payButton, (isProcessing || !name.trim() || !email.trim() || !phone.trim()) && styles.payButtonDisabled]}
                >
                    {isProcessing ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.payButtonText}>Pay ${bookingData.servicePrice}</Text>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f9fafb',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
    },
    header: {
        marginBottom: 24,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: '#111',
        marginBottom: 5,
    },
    subtitle: {
        fontSize: 16,
        color: '#6b7280',
    },
    summaryCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#e5e7eb',
    },
    summaryTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111',
        marginBottom: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#6b7280',
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111',
        flex: 1,
        textAlign: 'right',
    },
    totalRow: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
    },
    totalLabel: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111',
    },
    formSection: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111',
        marginBottom: 16,
    },
    input: {
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#e5e7eb',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        marginBottom: 12,
        color: '#111',
    },
    cardFieldContainer: {
        backgroundColor: '#fff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        padding: 12,
        marginBottom: 12,
    },
    cardField: {
        width: '100%',
        height: 200, // Increased height to show all fields including postal code
        marginVertical: 0,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#f3f4f6',
        flexDirection: 'row',
        gap: 15,
    },
    backButton: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#f3f4f6',
        alignItems: 'center',
    },
    backButtonText: {
        fontWeight: '600',
        color: '#374151',
        fontSize: 16,
    },
    payButton: {
        flex: 2,
        padding: 16,
        borderRadius: 12,
        backgroundColor: '#000',
        alignItems: 'center',
    },
    payButtonDisabled: {
        backgroundColor: '#9ca3af',
    },
    payButtonText: {
        fontWeight: 'bold',
        color: '#fff',
        fontSize: 16,
    },
});
