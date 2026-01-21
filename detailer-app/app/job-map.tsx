import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import supabase from '../configs/supabase';

export default function JobMapScreen() {
  const params = useLocalSearchParams<{ jobId: string }>();
  const jobId = Array.isArray(params.jobId) ? params.jobId[0] : params.jobId;
  const router = useRouter();
  const mapRef = useRef<MapView>(null);

  const [job, setJob] = useState<any>(null);
  const [detailerLocation, setDetailerLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [eta, setEta] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (jobId && typeof jobId === 'string') {
      loadJob();
      getCurrentLocation();
    } else {
      console.warn('JobMapScreen: No jobId provided');
      setLoading(false);
    }
  }, [jobId]);

  const loadJob = async () => {
    try {
      if (!jobId) {
        throw new Error('jobId missing');
      }

      // Check if jobId is a valid UUID format
      // UUIDs are 36 characters: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const isUUID = uuidRegex.test(jobId);

      // If not a UUID, it's likely mock data - use mock data directly
      if (!isUUID) {
        console.log('JobId is not a UUID, using mock data:', jobId);
        setJob({
          id: jobId,
          customer_name: 'John Smith',
          customer_phone: '555-123-4567',
          customer_address: '123 Main St, Eagle Mountain, UT 84005',
          customer_location: {
            lat: 40.3144,
            lng: -111.9944,
          },
          service_name: 'Signature Detail',
          scheduled_time: '10:00 AM',
          vehicle_make: 'Tesla',
          vehicle_model: 'Model 3',
          vehicle_color: 'White',
          customer_notes: 'Park in the driveway',
        });
        setLoading(false);
        return;
      }

      // If it's a UUID, query Supabase
      if (!supabase) {
        throw new Error('Supabase not initialized');
      }

      // Query booking from bookings table
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', jobId)
        .single();
      
      if (error) {
        // If booking not found, use mock data as fallback
        if (error.code === 'PGRST116') {
          console.warn('Booking not found, using mock data');
          setJob({
            id: jobId,
            customer_name: 'John Smith',
            customer_phone: '555-123-4567',
            customer_address: '123 Main St, Eagle Mountain, UT 84005',
            customer_location: {
              lat: 40.3144,
              lng: -111.9944,
            },
            service_name: 'Signature Detail',
            scheduled_time: '10:00 AM',
            vehicle_make: 'Tesla',
            vehicle_model: 'Model 3',
            vehicle_color: 'White',
            customer_notes: 'Park in the driveway',
          });
          setLoading(false);
          return;
        }
        throw error;
      }

      // Transform booking data to job format
      // Assuming booking has address and we need to parse location
      // You may need to adjust based on your actual schema
      const jobData = {
        id: data.id,
        customer_name: data.customer_name || 'Customer',
        customer_phone: data.customer_phone || data.phone || '',
        customer_address: data.address || '',
        customer_location: data.location || {
          lat: data.latitude || 40.3144,
          lng: data.longitude || -111.9944,
        },
        service_name: data.service || data.service_name || 'Service',
        scheduled_time: data.scheduled_time || '10:00 AM',
        vehicle_make: data.vehicle_make || '',
        vehicle_model: data.vehicle_model || '',
        vehicle_color: data.vehicle_color || '',
        customer_notes: data.notes || data.customer_notes || '',
      };

      setJob(jobData);
      setLoading(false);
    } catch (error) {
      console.error('Error loading job:', error);
      Alert.alert('Error', 'Failed to load job details');
      setLoading(false);
    }
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to navigate');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const detailerCoords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setDetailerLocation(detailerCoords);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 3959; // Earth's radius in miles
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) *
        Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance;
  };

  const deg2rad = (deg: number) => {
    return deg * (Math.PI / 180);
  };

  const fitMapToMarkers = () => {
    if (detailerLocation && job && mapRef.current && typeof mapRef.current.fitToCoordinates === 'function') {
      try {
        mapRef.current.fitToCoordinates(
          [
            detailerLocation,
            {
              latitude: job.customer_location.lat,
              longitude: job.customer_location.lng,
            },
          ],
          {
            edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
            animated: true,
          }
        );
      } catch (error) {
        console.warn('Error fitting map to markers:', error);
      }
    }
  };

  useEffect(() => {
    if (detailerLocation && job) {
      // Calculate distance and ETA
      const dist = calculateDistance(
        detailerLocation.latitude,
        detailerLocation.longitude,
        job.customer_location.lat,
        job.customer_location.lng
      );
      setDistance(dist);
      setEta(Math.round(dist * 2)); // Rough estimate: 2 min per mile
      
      // Fit map to show both markers
      fitMapToMarkers();
    }
  }, [detailerLocation, job]);

  const handleStartNavigation = () => {
    if (!job) return;

    const { lat, lng } = job.customer_location;
    const scheme = Platform.select({
      ios: 'maps:0,0?q=',
      android: 'geo:0,0?q=',
    });
    const latLng = `${lat},${lng}`;
    const label = job.customer_address;
    const url = Platform.select({
      ios: `${scheme}${label}@${latLng}`,
      android: `${scheme}${latLng}(${label})`,
    });

    if (url) {
      Linking.openURL(url);
    }
  };

  const handleCallCustomer = () => {
    if (!job) return;
    Linking.openURL(`tel:${job.customer_phone}`);
  };

  const handleMessageCustomer = () => {
    if (!job) return;
    // TODO: Navigate to chat
    Alert.alert('Message', 'Chat feature coming soon!');
  };

  const handleArrivedAtLocation = async () => {
    Alert.alert(
      'Arrived at Location',
      'Have you arrived at the customer location?',
      [
        { text: 'Not Yet', style: 'cancel' },
        {
          text: 'Yes, I\'ve Arrived',
          onPress: async () => {
            // Update job status
            if (supabase && jobId) {
              try {
                const { error } = await supabase
                  .from('bookings')
                  .update({ 
                    status: 'in_progress', 
                    started_at: new Date().toISOString() 
                  })
                  .eq('id', jobId);
                
                if (error) {
                  console.error('Error updating job status:', error);
                  Alert.alert('Error', 'Failed to update job status');
                } else {
                  router.back();
                }
              } catch (error) {
                console.error('Error updating job status:', error);
                Alert.alert('Error', 'Failed to update job status');
              }
            } else {
              router.back();
            }
          },
        },
      ]
    );
  };

  if (!jobId) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={{ marginBottom: 10 }}>No job ID provided</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={{ color: '#000', textDecorationLine: 'underline' }}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (loading || !job) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text>Loading map...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: job.customer_location.lat,
          longitude: job.customer_location.lng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {/* Customer Location Marker */}
        <Marker
          coordinate={{
            latitude: job.customer_location.lat,
            longitude: job.customer_location.lng,
          }}
          title={job.customer_name}
          description={job.customer_address}
        >
          <View style={styles.customerMarker}>
            <Ionicons name="location" size={32} color="#ff5252" />
          </View>
        </Marker>

        {/* Detailer Location Marker */}
        {detailerLocation && (
          <Marker
            coordinate={detailerLocation}
            title="You"
            description="Your current location"
          >
            <View style={styles.detailerMarker}>
              <Ionicons name="car" size={24} color="#fff" />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Header */}
      <SafeAreaView style={styles.headerContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
      </SafeAreaView>

      {/* Distance & ETA Card */}
      {distance && eta && (
        <View style={styles.distanceCard}>
          <View style={styles.distanceItem}>
            <Text style={styles.distanceValue}>{distance.toFixed(1)} mi</Text>
            <Text style={styles.distanceLabel}>Distance</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.distanceItem}>
            <Text style={styles.distanceValue}>{eta} min</Text>
            <Text style={styles.distanceLabel}>ETA</Text>
          </View>
        </View>
      )}

      {/* Bottom Card */}
      <View style={styles.bottomCard}>
        {/* Job Info */}
        <View style={styles.jobInfo}>
          <View style={styles.jobHeader}>
            <Text style={styles.customerName}>{job.customer_name}</Text>
            <Text style={styles.scheduledTime}>{job.scheduled_time}</Text>
          </View>

          <Text style={styles.serviceName}>{job.service_name}</Text>

          <View style={styles.vehicleInfo}>
            <Ionicons name="car-sport" size={16} color="#666" />
            <Text style={styles.vehicleText}>
              {job.vehicle_color} {job.vehicle_make} {job.vehicle_model}
            </Text>
          </View>

          <View style={styles.addressContainer}>
            <Ionicons name="location-outline" size={16} color="#666" />
            <Text style={styles.addressText}>{job.customer_address}</Text>
          </View>

          {job.customer_notes && (
            <View style={styles.notesContainer}>
              <Ionicons name="information-circle-outline" size={16} color="#666" />
              <Text style={styles.notesText}>{job.customer_notes}</Text>
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleCallCustomer}
          >
            <Ionicons name="call" size={20} color="#000" />
            <Text style={styles.secondaryButtonText}>Call</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleMessageCustomer}
          >
            <Ionicons name="chatbubble" size={20} color="#000" />
            <Text style={styles.secondaryButtonText}>Message</Text>
          </TouchableOpacity>
        </View>

        {/* Navigation Buttons */}
        <TouchableOpacity
          style={styles.navigationButton}
          onPress={handleStartNavigation}
        >
          <Ionicons name="navigate" size={24} color="#fff" />
          <Text style={styles.navigationButtonText}>Start Navigation</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.arrivedButton}
          onPress={handleArrivedAtLocation}
        >
          <Text style={styles.arrivedButtonText}>I've Arrived</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  map: {
    flex: 1,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  customerMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailerMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  distanceCard: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  distanceItem: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  distanceValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 2,
  },
  distanceLabel: {
    fontSize: 12,
    color: '#666',
  },
  divider: {
    width: 1,
    backgroundColor: '#e0e0e0',
  },
  bottomCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  jobInfo: {
    marginBottom: 20,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
  },
  scheduledTime: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  serviceName: {
    fontSize: 16,
    color: '#666',
    marginBottom: 12,
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  vehicleText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  addressText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  notesContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  notesText: {
    fontSize: 13,
    color: '#856404',
    marginLeft: 8,
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
  },
  navigationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    paddingVertical: 16,
    borderRadius: 30,
    marginBottom: 12,
    gap: 8,
  },
  navigationButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
  },
  arrivedButton: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  arrivedButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
});
