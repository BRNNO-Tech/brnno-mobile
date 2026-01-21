import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../configs/supabase';
import JobRequestNotification from './components/JobRequestNotification';

const DetailerDashboardScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [isOnline, setIsOnline] = useState(false);
  const [showJobNotification, setShowJobNotification] = useState(false);
  const [incomingJob, setIncomingJob] = useState<any>(null);
  const [upcomingJobs, setUpcomingJobs] = useState<any[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);

  // Mock data - in production this would come from your backend/Firebase/Supabase
  const detailerStats = {
    todayEarnings: 240,
    weeklyEarnings: 1120,
    completedToday: 3,
    acceptanceRate: 94,
    rating: 4.8,
    totalReviews: 127,
  };

  useEffect(() => {
    if (user) {
      loadUpcomingJobs();
    }
  }, [user]);

  const loadUpcomingJobs = async () => {
    if (!user || !supabase) {
      return;
    }

    setLoadingJobs(true);
    
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 7); // Next 7 days

      // Query upcoming bookings assigned to this detailer
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .or(`detailer_id.eq.${user.id},assigned_detailer_id.eq.${user.id}`)
        .gte('scheduled_date', today.toISOString().split('T')[0])
        .lte('scheduled_date', tomorrow.toISOString().split('T')[0])
        .in('status', ['assigned', 'accepted', 'in_progress'])
        .order('scheduled_date', { ascending: true })
        .order('scheduled_time', { ascending: true })
        .limit(5); // Show up to 5 upcoming jobs
      
      if (error) {
        console.error('Error loading upcoming jobs:', error);
        // Fallback to empty array on error
        setUpcomingJobs([]);
        return;
      }
      
      // Transform bookings to dashboard job format
      const transformedJobs = (data || []).map((booking) => ({
        id: booking.id,
        customerName: booking.customer_name || 'Customer',
        time: booking.scheduled_time || 'TBD',
        service: booking.service || booking.service_name || 'Service',
        vehicle: `${booking.vehicle_year || ''} ${booking.vehicle_make || ''} ${booking.vehicle_model || ''}`.trim() || 'Vehicle',
        address: booking.address || 'Address TBD',
        earnings: parseFloat(booking.service_price) || 0,
      }));
      
      setUpcomingJobs(transformedJobs);
    } catch (error) {
      console.error('Error loading upcoming jobs:', error);
      setUpcomingJobs([]);
    } finally {
      setLoadingJobs(false);
    }
  };

  // Simulate receiving a job request (in production, this would be a push notification)
  useEffect(() => {
    if (isOnline) {
      // Simulate receiving a job after 3 seconds of being online
      const timeout = setTimeout(() => {
        simulateIncomingJob();
      }, 3000);

      return () => clearTimeout(timeout);
    } else {
      // Reset notification when going offline
      setShowJobNotification(false);
      setIncomingJob(null);
    }
  }, [isOnline]);

  const simulateIncomingJob = () => {
    const mockJob = {
      id: 'JOB_' + Date.now(),
      customerName: 'John Test',
      customerPhoto: 'https://via.placeholder.com/60',
      customerRating: '4.9',
      vehicleYear: '2023',
      vehicleMake: 'Tesla',
      vehicleModel: 'Model 3',
      vehicleColor: 'White',
      serviceName: 'Signature Detail',
      serviceDuration: '1.5 hrs',
      date: 'Today',
      time: '10:00 AM',
      address: '4718 East Lake Corner Drive, Eagle Mountain, Utah 84005',
      distance: '2.3',
      earnings: '96', // $120 - 20% platform fee
    };

    setIncomingJob(mockJob);
    setShowJobNotification(true);
  };

  const handleAcceptJob = () => {
    console.log('Job accepted:', incomingJob?.id);
    setShowJobNotification(false);
    
    // TODO: Send acceptance to backend
    // - Update job status to "accepted"
    // - Notify customer
    // - Add to upcoming jobs list
    // - Start navigation to customer location
    
    // Show success message
    Alert.alert('Job Accepted', 'Customer has been notified.');
  };

  const handleDeclineJob = () => {
    console.log('Job declined:', incomingJob?.id);
    setShowJobNotification(false);
    
    // TODO: Send decline to backend
    // - Pass job to next detailer in queue
    // - Track decline rate
  };

  const toggleOnlineStatus = () => {
    setIsOnline(!isOnline);
    if (!isOnline) {
      // Going online
      console.log('Detailer is now accepting jobs');
    } else {
      // Going offline
      console.log('Detailer stopped accepting jobs');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <TouchableOpacity onPress={() => router.push('/settings')}>
            <Text style={styles.iconText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Online/Offline Toggle */}
        <View style={styles.statusCard}>
          <View style={styles.statusLeft}>
            <View style={[styles.statusDot, isOnline && styles.statusDotOnline]} />
            <View>
              <Text style={styles.statusTitle}>
                {isOnline ? 'Accepting Jobs' : 'Offline'}
              </Text>
              <Text style={styles.statusSubtitle}>
                {isOnline ? 'You can receive job requests' : 'Turn on to receive jobs'}
              </Text>
            </View>
          </View>
          <Switch
            value={isOnline}
            onValueChange={toggleOnlineStatus}
            trackColor={{ false: '#e0e0e0', true: '#000' }}
            thumbColor="#fff"
          />
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>${detailerStats.todayEarnings}</Text>
            <Text style={styles.statLabel}>Today's Earnings</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{detailerStats.completedToday}</Text>
            <Text style={styles.statLabel}>Jobs Completed</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.ratingRow}>
              <Text style={styles.starIcon}>⭐</Text>
              <Text style={styles.statValue}>{detailerStats.rating}</Text>
            </View>
            <Text style={styles.statLabel}>{detailerStats.totalReviews} reviews</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{detailerStats.acceptanceRate}%</Text>
            <Text style={styles.statLabel}>Accept Rate</Text>
          </View>
        </View>

        {/* Weekly Earnings */}
        <View style={styles.earningsCard}>
          <View style={styles.earningsHeader}>
            <Text style={styles.earningsTitle}>This Week</Text>
            <TouchableOpacity onPress={() => router.push('/earnings')}>
              <Text style={styles.viewDetailsLink}>View Details →</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.earningsAmount}>${detailerStats.weeklyEarnings}</Text>
          <View style={styles.earningsBar}>
            <View style={[styles.earningsProgress, { width: '65%' }]} />
          </View>
          <Text style={styles.earningsGoal}>65% of weekly goal ($1,720)</Text>
        </View>

        {/* Upcoming Jobs */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Jobs</Text>
            <Text style={styles.sectionCount}>{upcomingJobs.length}</Text>
          </View>

          {upcomingJobs.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📅</Text>
              <Text style={styles.emptyText}>No upcoming jobs</Text>
              <Text style={styles.emptySubtext}>
                {isOnline ? 'Waiting for requests...' : 'Go online to receive jobs'}
              </Text>
            </View>
          ) : (
            upcomingJobs.map((job) => (
              <TouchableOpacity
                key={job.id}
                style={styles.jobCard}
                onPress={() => router.push(`/job-map?jobId=${job.id}`)}
              >
                <View style={styles.jobHeader}>
                  <Text style={styles.jobTime}>{job.time}</Text>
                  <View style={styles.jobEarnings}>
                    <Text style={styles.jobEarningsAmount}>${job.earnings}</Text>
                  </View>
                </View>
                <Text style={styles.jobCustomer}>{job.customerName}</Text>
                <Text style={styles.jobService}>{job.service} • {job.vehicle}</Text>
                <View style={styles.jobLocation}>
                  <Text style={styles.locationIcon}>📍</Text>
                  <Text style={styles.jobAddress}>{job.address}</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => router.push('/schedule')}
            >
              <Text style={styles.actionIcon}>📅</Text>
              <Text style={styles.actionText}>My Schedule</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => router.push('/earnings')}
            >
              <Text style={styles.actionIcon}>💰</Text>
              <Text style={styles.actionText}>Earnings</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => router.push('/reviews')}
            >
              <Text style={styles.actionIcon}>⭐</Text>
              <Text style={styles.actionText}>Reviews</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => router.push('/support')}
            >
              <Text style={styles.actionIcon}>❓</Text>
              <Text style={styles.actionText}>Support</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Job Request Notification Modal */}
      <JobRequestNotification
        visible={showJobNotification}
        onAccept={handleAcceptJob}
        onDecline={handleDeclineJob}
        jobData={incomingJob}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
  },
  iconText: {
    fontSize: 24,
  },
  statusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ccc',
    marginRight: 12,
  },
  statusDotOnline: {
    backgroundColor: '#4caf50',
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  statusSubtitle: {
    fontSize: 13,
    color: '#666',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    margin: '1%',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 13,
    color: '#666',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  starIcon: {
    fontSize: 20,
    marginRight: 4,
  },
  earningsCard: {
    backgroundColor: '#000',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    marginBottom: 25,
  },
  earningsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  earningsTitle: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  viewDetailsLink: {
    fontSize: 13,
    color: '#fff',
  },
  earningsAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 15,
  },
  earningsBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    marginBottom: 8,
  },
  earningsProgress: {
    height: 6,
    backgroundColor: '#4caf50',
    borderRadius: 3,
  },
  earningsGoal: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  sectionCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999',
    marginTop: 15,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 5,
  },
  jobCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  jobTime: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  jobEarnings: {
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  jobEarningsAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2e7d32',
  },
  jobCustomer: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  jobService: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  jobLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  jobAddress: {
    fontSize: 12,
    color: '#999',
    flex: 1,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  actionButton: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    margin: '1%',
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },
  bottomSpacing: {
    height: 40,
  },
});

export default DetailerDashboardScreen;
