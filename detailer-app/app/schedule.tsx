import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../configs/supabase';

const ScheduleScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [filter, setFilter] = useState('all'); // 'all', 'saas', 'marketplace'
  const [loading, setLoading] = useState(false);
  const [jobs, setJobs] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      loadJobs();
    }
  }, [selectedDate, filter, user]);

  const loadJobs = async () => {
    if (!user || !supabase) {
      return;
    }

    setLoading(true);
    
    try {
      const startOfWeek = getStartOfWeek(selectedDate);
      const endOfWeek = getEndOfWeek(selectedDate);

      // Query bookings where the detailer is assigned
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .or(`detailer_id.eq.${user.id},assigned_detailer_id.eq.${user.id}`)
        .gte('scheduled_date', formatDate(startOfWeek))
        .lte('scheduled_date', formatDate(endOfWeek))
        .in('status', ['assigned', 'accepted', 'in_progress'])
        .order('scheduled_date', { ascending: true })
        .order('scheduled_time', { ascending: true });
      
      if (error) throw error;
      
      // Transform bookings to job format
      const transformedJobs = (data || []).map((booking) => ({
        id: booking.id,
        // Determine source: if customer_id exists, it's a direct customer (saas), otherwise marketplace
        source: booking.customer_id ? 'saas' : 'marketplace',
        customer_name: booking.customer_name,
        service_name: booking.service,
        scheduled_date: booking.scheduled_date,
        scheduled_time: booking.scheduled_time,
        address: booking.address,
        revenue: parseFloat(booking.service_price) || 0,
        status: booking.status,
        booking: booking, // Keep full booking data for details
      }));
      
      // Filter by source if needed
      const filtered = filter === 'all' 
        ? transformedJobs 
        : transformedJobs.filter(job => job.source === filter);
      
      setJobs(filtered);
    } catch (error) {
      console.error('Error loading jobs:', error);
      // Fallback to empty array on error
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const getStartOfWeek = (date: Date) => {
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay()); // Start on Sunday
    start.setHours(0, 0, 0, 0);
    return start;
  };

  const getEndOfWeek = (date: Date) => {
    const end = new Date(date);
    end.setDate(end.getDate() + (6 - end.getDay())); // End on Saturday
    end.setHours(23, 59, 59, 999);
    return end;
  };

  const getWeekDays = () => {
    const start = getStartOfWeek(selectedDate);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSameDate = (date1: Date, date2: Date) => {
    return date1.toDateString() === date2.toDateString();
  };

  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const getJobsForDate = (date: Date) => {
    return jobs.filter(job => job.scheduled_date === formatDate(date));
  };

  const goToPreviousWeek = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 7);
    setSelectedDate(newDate);
  };

  const goToNextWeek = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 7);
    setSelectedDate(newDate);
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Schedule</Text>
        <TouchableOpacity onPress={goToToday}>
          <Text style={styles.todayButton}>Today</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            All Jobs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'marketplace' && styles.filterTabActive]}
          onPress={() => setFilter('marketplace')}
        >
          <Text style={[styles.filterText, filter === 'marketplace' && styles.filterTextActive]}>
            Marketplace
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'saas' && styles.filterTabActive]}
          onPress={() => setFilter('saas')}
        >
          <Text style={[styles.filterText, filter === 'saas' && styles.filterTextActive]}>
            My Customers
          </Text>
        </TouchableOpacity>
      </View>

      {/* Week Navigation */}
      <View style={styles.weekNav}>
        <TouchableOpacity onPress={goToPreviousWeek} style={styles.weekNavButton}>
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.weekTitle}>
          {selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={goToNextWeek} style={styles.weekNavButton}>
          <Ionicons name="chevron-forward" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Week Calendar */}
      <View style={styles.calendarContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.weekDays}>
            {getWeekDays().map((date, index) => {
              const dayJobs = getJobsForDate(date);
              const isSelected = isSameDate(date, selectedDate);
              const today = isToday(date);
              
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayCard,
                    isSelected && styles.dayCardSelected,
                    today && !isSelected && styles.dayCardToday,
                  ]}
                  onPress={() => setSelectedDate(date)}
                >
                  <Text style={[
                    styles.dayName,
                    isSelected && styles.dayTextSelected,
                  ]}>
                    {date.toLocaleString('default', { weekday: 'short' })}
                  </Text>
                  <Text style={[
                    styles.dayNumber,
                    isSelected && styles.dayTextSelected,
                  ]}>
                    {date.getDate()}
                  </Text>
                  {dayJobs.length > 0 && (
                    <View style={styles.dayJobCount}>
                      <Text style={styles.dayJobCountText}>{dayJobs.length}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Jobs List */}
      <ScrollView style={styles.jobsList} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#000" />
          </View>
        ) : getJobsForDate(selectedDate).length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No jobs scheduled</Text>
            <Text style={styles.emptySubtext}>
              {isToday(selectedDate) 
                ? "You're free today!" 
                : "No jobs on this day"}
            </Text>
          </View>
        ) : (
          getJobsForDate(selectedDate).map((job) => (
            <JobCard 
              key={job.id} 
              job={job} 
              onPress={() => router.push(`/job-map?jobId=${job.id}`)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// Job Card Component
const JobCard = ({ job, onPress }: { job: any; onPress: () => void }) => {
  const isMarketplace = job.source === 'marketplace';
  
  return (
    <TouchableOpacity style={styles.jobCard} onPress={onPress}>
      <View style={styles.jobHeader}>
        <View style={styles.jobTimeContainer}>
          <Ionicons name="time-outline" size={20} color="#666" />
          <Text style={styles.jobTime}>{job.scheduled_time || 'All Day'}</Text>
        </View>
        <View style={[
          styles.jobSourceBadge,
          isMarketplace ? styles.jobSourceMarketplace : styles.jobSourceSaas
        ]}>
          <Text style={styles.jobSourceText}>
            {isMarketplace ? 'Marketplace' : 'My Customer'}
          </Text>
        </View>
      </View>

      <Text style={styles.jobCustomer}>{job.customer_name}</Text>
      <Text style={styles.jobService}>{job.service_name}</Text>

      <View style={styles.jobLocation}>
        <Ionicons name="location-outline" size={16} color="#999" />
        <Text style={styles.jobAddress}>{job.address}</Text>
      </View>

      <View style={styles.jobFooter}>
        <View style={styles.jobEarnings}>
          <Text style={styles.jobEarningsAmount}>${job.revenue.toFixed(2)}</Text>
        </View>
        <View style={[styles.jobStatus, styles[`jobStatus${job.status}` as keyof typeof styles] || styles.jobStatusassigned]}>
          <Text style={styles.jobStatusText}>
            {job.status.charAt(0).toUpperCase() + job.status.slice(1).replace('_', ' ')}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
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
    paddingTop: 20,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
  },
  todayButton: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 10,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
  },
  filterTabActive: {
    backgroundColor: '#000',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
  },
  weekNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  weekNavButton: {
    padding: 8,
  },
  weekTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  calendarContainer: {
    marginBottom: 20,
  },
  weekDays: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  dayCard: {
    width: 70,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    position: 'relative',
  },
  dayCardSelected: {
    backgroundColor: '#000',
  },
  dayCardToday: {
    borderWidth: 2,
    borderColor: '#000',
  },
  dayName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    marginBottom: 4,
  },
  dayNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  dayTextSelected: {
    color: '#fff',
  },
  dayJobCount: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#4caf50',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayJobCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  jobsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 8,
  },
  jobCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  jobTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  jobTime: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginLeft: 6,
  },
  jobSourceBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  jobSourceMarketplace: {
    backgroundColor: '#e3f2fd',
  },
  jobSourceSaas: {
    backgroundColor: '#f3e5f5',
  },
  jobSourceText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#000',
  },
  jobCustomer: {
    fontSize: 17,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  jobService: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  jobLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  jobAddress: {
    fontSize: 13,
    color: '#999',
    marginLeft: 4,
    flex: 1,
  },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jobEarnings: {
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  jobEarningsAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2e7d32',
  },
  jobStatus: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  jobStatusassigned: {
    backgroundColor: '#fff3cd',
  },
  jobStatusaccepted: {
    backgroundColor: '#d1ecf1',
  },
  jobStatusin_progress: {
    backgroundColor: '#cfe2ff',
  },
  jobStatuscompleted: {
    backgroundColor: '#d1ecf1',
  },
  jobStatuscancelled: {
    backgroundColor: '#f8d7da',
  },
  jobStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000',
  },
});

export default ScheduleScreen;
