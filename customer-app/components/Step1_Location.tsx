import { View, Text, StyleSheet, TouchableOpacity, Platform, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { useState, useRef, useEffect } from 'react';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import * as Location from 'expo-location';
import { useBookingStore } from '../store/bookingStore';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../configs/supabase';

interface Props {
    onNext: () => void;
}

export default function Step1_Location({ onNext }: Props) {
    const { address, setAddress } = useBookingStore();
    const { user } = useAuth();
    const [selectedAddress, setSelectedAddress] = useState(
        __DEV__ ? '4718 E Lk Cor Dr, Eagle Mountain, UT 84005' : address
    );
    const [isLoadingLocation, setIsLoadingLocation] = useState(false);
    const [savedAddresses, setSavedAddresses] = useState<string[]>([]);
    const [loadingAddresses, setLoadingAddresses] = useState(false);
    const [showSaved, setShowSaved] = useState(true);
    const autocompleteRef = useRef(null);

    const GOOGLE_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

    // Development: Log API key status (only in dev)
    if (__DEV__) {
        console.log('📍 Places API Key:', GOOGLE_API_KEY ? `${GOOGLE_API_KEY.substring(0, 10)}...` : 'MISSING');
    }

    useEffect(() => {
        if (user) {
            loadSavedAddresses();
        }
    }, [user]);

    const loadSavedAddresses = async () => {
        if (!user || !supabase) return;

        setLoadingAddresses(true);
        try {
            const { data: bookings, error } = await supabase
                .from('bookings')
                .select('address')
                .eq('customer_id', user.id);

            if (error) {
                console.error('Error loading addresses:', error);
                setSavedAddresses([]);
                return;
            }

            const addressSet = new Set<string>();
            (bookings || []).forEach(booking => {
                if (booking.address) {
                    addressSet.add(booking.address);
                }
            });

            setSavedAddresses(Array.from(addressSet).slice(0, 3)); // Show max 3
        } catch (error) {
            console.error('Error loading addresses:', error);
            setSavedAddresses([]);
        } finally {
            setLoadingAddresses(false);
        }
    };

    const selectSavedAddress = (addr: string) => {
        setSelectedAddress(addr);
        setShowSaved(false);
    };

    const handleUseCurrentLocation = async () => {
        setIsLoadingLocation(true);
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();

            if (status !== 'granted') {
                Alert.alert(
                    'Permission Denied',
                    'Location permission is needed to auto-fill your address. You can still type it manually.'
                );
                setIsLoadingLocation(false);
                return;
            }

            const location = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            const geocode = await Location.reverseGeocodeAsync({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
            });

            if (geocode.length > 0) {
                const addr = geocode[0];
                const fullAddress = `${addr.streetNumber || ''} ${addr.street || ''}, ${addr.city || ''}, ${addr.region || ''} ${addr.postalCode || ''}`.trim();
                setSelectedAddress(fullAddress);

                // Update the autocomplete input
                if (autocompleteRef.current) {
                    (autocompleteRef.current as any).setAddressText(fullAddress);
                }
            } else {
                Alert.alert('Error', 'Could not find address for your location. Please type it manually.');
            }
        } catch (error: any) {
            console.error('Location error:', error);
            Alert.alert(
                'Location Error',
                'Unable to get your location. Please check your signal and try again, or type your address manually.'
            );
        } finally {
            setIsLoadingLocation(false);
        }
    };

    const handleContinue = () => {
        if (selectedAddress.trim()) {
            setAddress(selectedAddress);
            onNext();
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Text style={styles.title}>Where are we washing?</Text>

                {/* Saved Addresses */}
                {user && savedAddresses.length > 0 && showSaved && (
                    <View style={styles.savedSection}>
                        <Text style={styles.savedTitle}>Recent Addresses</Text>
                        {loadingAddresses ? (
                            <ActivityIndicator size="small" color="#000" />
                        ) : (
                            savedAddresses.map((addr, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={styles.savedAddressCard}
                                    onPress={() => selectSavedAddress(addr)}
                                >
                                    <Text style={styles.savedAddressIcon}>📍</Text>
                                    <Text style={styles.savedAddressText}>{addr}</Text>
                                </TouchableOpacity>
                            ))
                        )}
                        <TouchableOpacity
                            style={styles.newAddressButton}
                            onPress={() => setShowSaved(false)}
                        >
                            <Text style={styles.newAddressText}>+ Use a different address</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Address Input (show if no saved addresses or user wants new address) */}
                {(!user || savedAddresses.length === 0 || !showSaved) && (
                    <>
                        {/* Use Current Location Button */}
                        <TouchableOpacity
                            style={styles.locationButton}
                            onPress={handleUseCurrentLocation}
                            disabled={isLoadingLocation}
                        >
                            {isLoadingLocation ? (
                                <ActivityIndicator color="#1E40AF" />
                            ) : (
                                <Text style={styles.locationButtonText}>
                                    📍 Use My Current Location
                                </Text>
                            )}
                        </TouchableOpacity>

                        {GOOGLE_API_KEY ? (
                            <View style={styles.autocompleteWrapper}>
                                <GooglePlacesAutocomplete
                                    ref={autocompleteRef}
                                    placeholder="Enter your home or work address"
                                    minLength={2}
                                    fetchDetails={true}
                                    onPress={(data, details = null) => {
                                        console.log('Selected from autocomplete:', data.description);
                                        setSelectedAddress(data.description);
                                    }}
                                    query={{
                                        key: GOOGLE_API_KEY,
                                        language: 'en',
                                        types: 'address',
                                        components: 'country:us',
                                    }}
                                    onFail={(error) => {
                                        // Log error for debugging (only in dev)
                                        if (__DEV__) {
                                            console.error('Places API Error:', error);
                                        }

                                        // Extract error message
                                        let errorMessage = 'Unable to load address suggestions';
                                        if (typeof error === 'string') {
                                            errorMessage = error;
                                        } else if (error?.message) {
                                            errorMessage = error.message;
                                        } else if (error?.status) {
                                            errorMessage = `API Error: ${error.status}`;
                                        } else if (error?.error_message) {
                                            errorMessage = error.error_message;
                                        }

                                        Alert.alert(
                                            'Address Search Error',
                                            `${errorMessage}\n\nPlease try typing your address manually or use the location button.`
                                        );
                                    }}
                                    suppressDefaultStyles={false}
                                    keepResultsAfterBlur={true}
                                    styles={{
                                        container: {
                                            flex: 0,
                                            position: 'relative',
                                            zIndex: 1,
                                        },
                                        textInputContainer: {
                                            backgroundColor: 'transparent',
                                            borderTopWidth: 0,
                                            borderBottomWidth: 0,
                                        },
                                        textInput: {
                                            backgroundColor: '#F9FAFB',
                                            borderWidth: 1,
                                            borderColor: '#E5E7EB',
                                            borderRadius: 12,
                                            paddingHorizontal: 16,
                                            paddingVertical: 16,
                                            fontSize: 16,
                                            color: '#000',
                                            height: 56,
                                        },
                                        listView: {
                                            position: 'absolute',
                                            top: 60,
                                            left: 0,
                                            right: 0,
                                            backgroundColor: '#fff',
                                            borderRadius: 12,
                                            borderWidth: 1,
                                            borderColor: '#E5E7EB',
                                            maxHeight: 200,
                                            ...Platform.select({
                                                ios: {
                                                    shadowColor: '#000',
                                                    shadowOffset: { width: 0, height: 2 },
                                                    shadowOpacity: 0.1,
                                                    shadowRadius: 8,
                                                },
                                                android: {
                                                    elevation: 3,
                                                },
                                            }),
                                        },
                                        row: {
                                            backgroundColor: '#fff',
                                            padding: 16,
                                            minHeight: 58,
                                            borderBottomWidth: 1,
                                            borderBottomColor: '#F3F4F6',
                                        },
                                        description: {
                                            fontSize: 14,
                                            color: '#374151',
                                        },
                                        separator: {
                                            height: 0,
                                        },
                                    }}
                                    textInputProps={{
                                        returnKeyType: 'search',
                                        placeholderTextColor: '#9CA3AF',
                                        onChangeText: (text) => {
                                            setSelectedAddress(text);
                                        },
                                    }}
                                    enablePoweredByContainer={false}
                                    debounce={300}
                                />
                            </View>
                        ) : (
                            <View style={styles.apiWarningContainer}>
                                <Text style={styles.apiWarningTitle}>⚠️ Google Places API Key Missing</Text>
                                <Text style={styles.apiWarningText}>
                                    To use address autocomplete, create a `.env` file in the project root with:
                                </Text>
                                <Text style={styles.apiWarningCode}>
                                    EXPO_PUBLIC_GOOGLE_PLACES_API_KEY=your_api_key_here
                                </Text>
                                <Text style={styles.apiWarningText}>
                                    Then restart Metro bundler with: npx expo start --clear
                                </Text>
                            </View>
                        )}

                        <Text style={styles.subtitle}>
                            We'll come to you. Mobile detailing at your location.
                        </Text>
                    </>
                )}
            </ScrollView>

            <TouchableOpacity
                style={[
                    styles.button,
                    !selectedAddress.trim() && styles.buttonDisabled
                ]}
                onPress={handleContinue}
                disabled={!selectedAddress.trim()}
            >
                <Text style={styles.buttonText}>Continue</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 24,
        color: '#000',
    },
    savedSection: {
        marginBottom: 24,
    },
    savedTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 12,
    },
    savedAddressCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        padding: 16,
        borderRadius: 12,
        marginBottom: 8,
    },
    savedAddressIcon: {
        fontSize: 20,
        marginRight: 12,
    },
    savedAddressText: {
        flex: 1,
        fontSize: 16,
        color: '#374151',
    },
    newAddressButton: {
        paddingVertical: 12,
        alignItems: 'center',
    },
    newAddressText: {
        fontSize: 14,
        color: '#3B82F6',
        fontWeight: '600',
    },
    locationButton: {
        backgroundColor: '#EFF6FF',
        borderWidth: 1,
        borderColor: '#BFDBFE',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 16,
        minHeight: 48,
        justifyContent: 'center',
    },
    autocompleteWrapper: {
        zIndex: 1,
        minHeight: 300,
        marginBottom: 8,
    },
    locationButtonText: {
        color: '#1E40AF',
        fontSize: 15,
        fontWeight: '600',
    },
    subtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 32,
    },
    button: {
        backgroundColor: '#000',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        margin: 20,
    },
    buttonDisabled: {
        backgroundColor: '#9CA3AF',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    apiWarningContainer: {
        backgroundColor: '#FEF3C7',
        borderWidth: 1,
        borderColor: '#FCD34D',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    apiWarningTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#92400E',
        marginBottom: 8,
    },
    apiWarningText: {
        fontSize: 14,
        color: '#78350F',
        marginBottom: 8,
        lineHeight: 20,
    },
    apiWarningCode: {
        fontSize: 12,
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
        backgroundColor: '#FDE68A',
        padding: 8,
        borderRadius: 6,
        color: '#78350F',
        marginBottom: 8,
    },
});