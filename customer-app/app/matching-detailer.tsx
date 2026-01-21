import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import supabase from '../configs/supabase';
import SafeIcon from '../components/SafeIcon';

export default function MatchingDetailerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [searchingText, setSearchingText] = useState('Searching for detailers');
  const [dots, setDots] = useState('');
  const pulseAnim = useState(new Animated.Value(1))[0];
  
  // Extract params - support both bookingId and bookingDetails
  const bookingId = params.bookingId as string;
  const bookingDetails = params.bookingDetails 
    ? JSON.parse(params.bookingDetails as string)
    : {
        date: params.date || '',
        time: params.time || '',
        serviceName: params.service || params.serviceName || '',
        address: params.address || '',
      };

  useEffect(() => {
    if (!bookingId) {
      console.error('No bookingId provided');
      return;
    }

    // Animate the searching icon
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();

    // Animate the dots
    const dotsInterval = setInterval(() => {
      setDots(prev => (prev.length >= 3 ? '' : prev + '.'));
    }, 500);

    // Update text messages
    const textInterval = setInterval(() => {
      setSearchingText(prev => {
        if (prev === 'Searching for detailers') return 'Finding the best match';
        if (prev === 'Finding the best match') return 'Notifying detailers nearby';
        return 'Searching for detailers';
      });
    }, 3000);

    // Listen for detailer acceptance using Supabase real-time subscription
    if (!supabase) {
      console.error('Supabase not initialized');
      return;
    }

    const channel = supabase
      .channel(`booking-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings',
          filter: `id=eq.${bookingId}`,
        },
        async (payload) => {
          const bookingData = payload.new;
          
          // Check if detailer has accepted (status changed to 'accepted' and detailer_id is set)
          if (bookingData.status === 'accepted' && bookingData.detailer_id) {
            try {
              // Fetch detailer information
              const { data: detailerData, error: detailerError } = await supabase
                .from('detailers')
                .select('*')
                .eq('id', bookingData.detailer_id)
                .single();

              let detailerInfo;
              
              if (detailerData && !detailerError) {
                detailerInfo = {
                  id: detailerData.id || bookingData.detailer_id,
                  name: detailerData.name || 'Detailer',
                  photo: detailerData.photo || '',
                  rating: detailerData.rating || 0,
                  reviewCount: detailerData.total_jobs || 0,
                  phone: detailerData.phone || '',
                };
              } else {
                // Detailer doc doesn't exist, but we have detailer_id
                detailerInfo = {
                  id: bookingData.detailer_id,
                  name: 'Detailer',
                  photo: '',
                  rating: 0,
                  reviewCount: 0,
                  phone: '',
                };
              }
              
              // Navigate to confirmation screen when detailer accepts
              router.replace({
                pathname: '/detailer-confirmed',
                params: {
                  bookingId,
                  detailerData: JSON.stringify(detailerInfo),
                  bookingDetails: JSON.stringify(bookingDetails),
                },
              });
            } catch (error) {
              console.error('Error fetching detailer data:', error);
              // Still navigate even if detailer fetch fails
              router.replace({
                pathname: '/detailer-confirmed',
                params: {
                  bookingId,
                  detailerData: JSON.stringify({
                    id: bookingData.detailer_id,
                    name: 'Detailer',
                    photo: '',
                    rating: 0,
                    reviewCount: 0,
                    phone: '',
                  }),
                  bookingDetails: JSON.stringify(bookingDetails),
                },
              });
            }
          }
        }
      )
      .subscribe();

    // Cleanup
    return () => {
      pulseAnimation.stop();
      clearInterval(dotsInterval);
      clearInterval(textInterval);
      supabase.removeChannel(channel);
    };
  }, [bookingId]);

  const handleCancel = () => {
    // TODO: Cancel the booking (call a cloud function)
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Animated Search Icon */}
        <Animated.View style={[styles.iconContainer, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.iconCircle}>
            <SafeIcon name="search" size={48} color="#000" />
          </View>
        </Animated.View>

        {/* Loading Indicator */}
        <ActivityIndicator size="large" color="#000" style={styles.loader} />

        {/* Search Text */}
        <Text style={styles.searchingText}>
          {searchingText}{dots}
        </Text>
        <Text style={styles.subText}>
          This usually takes less than a minute
        </Text>

        {/* Booking Details Card */}
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <SafeIcon name="calendar-outline" size={20} color="#666" />
            <Text style={styles.detailText}>
              {bookingDetails.date} at {bookingDetails.time}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <SafeIcon name="sparkles-outline" size={20} color="#666" />
            <Text style={styles.detailText}>{bookingDetails.serviceName}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <SafeIcon name="location-outline" size={20} color="#666" />
            <Text style={styles.detailText} numberOfLines={2}>
              {bookingDetails.address}
            </Text>
          </View>
        </View>

        {/* Status Updates */}
        <View style={styles.statusContainer}>
          <View style={styles.statusItem}>
            <View style={styles.statusCheck}>
              <SafeIcon name="checkmark" size={16} color="#4caf50" />
            </View>
            <Text style={styles.statusText}>Booking confirmed</Text>
          </View>
          
          <View style={styles.statusItem}>
            <View style={styles.statusDot}>
              <ActivityIndicator size="small" color="#000" />
            </View>
            <Text style={styles.statusText}>Finding detailer</Text>
          </View>
          
          <View style={[styles.statusItem, styles.statusItemInactive]}>
            <View style={styles.statusDotInactive} />
            <Text style={[styles.statusText, styles.statusTextInactive]}>
              Detailer on the way
            </Text>
          </View>
        </View>

        {/* Cancel Button */}
        <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
          <Text style={styles.cancelText}>Cancel Booking</Text>
        </TouchableOpacity>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  iconContainer: {
    marginBottom: 20,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loader: {
    marginVertical: 20,
  },
  searchingText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  subText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 40,
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    marginBottom: 30,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  detailText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
    flex: 1,
  },
  statusContainer: {
    width: '100%',
    marginBottom: 40,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusItemInactive: {
    opacity: 0.4,
  },
  statusCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e8f5e9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statusDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statusDotInactive: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    marginRight: 12,
  },
  statusText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
  },
  statusTextInactive: {
    color: '#999',
  },
  cancelButton: {
    position: 'absolute',
    bottom: 40,
    paddingVertical: 16,
    paddingHorizontal: 40,
  },
  cancelText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
});
