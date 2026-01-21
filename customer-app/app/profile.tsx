import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useState, useEffect } from 'react';
import supabase from '../configs/supabase';

interface Booking {
  id: string;
  service: string;
  scheduledDate: string;
  scheduledTime: string;
  address: string;
  status: string;
  vehicle?: {
    year?: string;
    make?: string;
    model?: string;
    color?: string;
  };
  servicePrice: number;
  createdAt: any;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut, userProfile } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBookings();
  }, [user]);

  const loadBookings = async () => {
    if (!user || !supabase) return;

    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading bookings:', error);
        setBookings([]);
      } else {
        const bookingsData = (data || []).map(booking => ({
          id: booking.id,
          service: booking.service,
          scheduledDate: booking.scheduled_date,
          scheduledTime: booking.scheduled_time,
          address: booking.address,
          status: booking.status,
          vehicle: booking.vehicle,
          servicePrice: booking.service_price,
          createdAt: booking.created_at,
        })) as Booking[];
        setBookings(bookingsData);
      }
    } catch (error) {
      console.error('Error loading bookings:', error);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/');
          }
        }
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return '#F59E0B';
      case 'confirmed': return '#3B82F6';
      case 'in_progress': return '#8B5CF6';
      case 'completed': return '#10B981';
      default: return '#6B7280';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Info */}
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {userProfile?.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.name}>{userProfile?.name || user.email?.split('@')[0] || 'User'}</Text>
          <Text style={styles.email}>{user.email}</Text>
          {userProfile?.phone && (
            <Text style={styles.phone}>{userProfile.phone}</Text>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/book')}
          >
            <Text style={styles.actionButtonIcon}>🚗</Text>
            <Text style={styles.actionButtonText}>Book a Wash</Text>
          </TouchableOpacity>
        </View>

        {/* Bookings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Bookings</Text>
          
          {loading ? (
            <Text style={styles.loadingText}>Loading bookings...</Text>
          ) : bookings.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📋</Text>
              <Text style={styles.emptyStateTitle}>No bookings yet</Text>
              <Text style={styles.emptyStateText}>
                Book your first car wash to see it here
              </Text>
            </View>
          ) : (
            bookings.map((booking) => (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingHeader}>
                  <View>
                    <Text style={styles.bookingService}>{booking.service}</Text>
                    {booking.vehicle && booking.vehicle.year && booking.vehicle.make && booking.vehicle.model ? (
                      <Text style={styles.bookingVehicle}>
                        {booking.vehicle.year} {booking.vehicle.make} {booking.vehicle.model}
                      </Text>
                    ) : booking.vehicle ? (
                      <Text style={styles.bookingVehicle}>
                        {booking.vehicle.make || ''} {booking.vehicle.model || ''}
                      </Text>
                    ) : null}
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.status || 'pending') + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(booking.status || 'pending') }]}>
                      {getStatusLabel(booking.status || 'pending')}
                    </Text>
                  </View>
                </View>

                <View style={styles.bookingDetails}>
                  {booking.scheduledDate && (
                    <Text style={styles.bookingDetailText}>
                      📅 {new Date(booking.scheduledDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}{booking.scheduledTime ? ` at ${booking.scheduledTime}` : ''}
                    </Text>
                  )}
                  {booking.address && (
                    <Text style={styles.bookingDetailText}>
                      📍 {booking.address}
                    </Text>
                  )}
                  {booking.servicePrice && (
                    <Text style={styles.bookingDetailText}>
                      💵 ${booking.servicePrice}
                    </Text>
                  )}
                </View>

                <TouchableOpacity 
                  style={styles.viewDetailsButton}
                  onPress={() => {
                    // TODO: Navigate to booking details
                    Alert.alert('Booking Details', `Booking ID: ${booking.id}`);
                  }}
                >
                  <Text style={styles.viewDetailsText}>View Details →</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Account Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => router.push('/edit-profile')}
          >
            <Text style={styles.settingText}>Edit Profile</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => router.push('/saved-vehicles')}
          >
            <Text style={styles.settingText}>Saved Vehicles</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => {
              Alert.alert(
                'Payment Methods',
                'Payment details are securely entered at checkout for each booking.',
                [{ text: 'OK' }]
              );
            }}
          >
            <Text style={styles.settingText}>Payment Methods</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => router.push('/saved-addresses')}
          >
            <Text style={styles.settingText}>Saved Addresses</Text>
            <Text style={styles.settingChevron}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.settingItem, styles.signOutButton]}
            onPress={handleSignOut}
          >
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 20,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  phone: {
    fontSize: 14,
    color: '#6B7280',
  },
  section: {
    padding: 20,
  },
  actionButton: {
    backgroundColor: '#000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  actionButtonIcon: {
    fontSize: 24,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#000',
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 32,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  bookingCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bookingService: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  bookingVehicle: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bookingDetails: {
    gap: 8,
    marginBottom: 12,
  },
  bookingDetailText: {
    fontSize: 14,
    color: '#374151',
  },
  viewDetailsButton: {
    paddingVertical: 8,
  },
  viewDetailsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingText: {
    fontSize: 16,
    color: '#374151',
  },
  settingChevron: {
    fontSize: 24,
    color: '#9CA3AF',
  },
  signOutButton: {
    borderBottomWidth: 0,
    marginTop: 8,
  },
  signOutText: {
    fontSize: 16,
    color: '#DC2626',
    fontWeight: '600',
  },
});

