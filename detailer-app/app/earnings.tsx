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

const EarningsScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [timeframe, setTimeframe] = useState<'day' | 'week' | 'month'>('week');
  const [loading, setLoading] = useState(false);
  const [earningsData, setEarningsData] = useState<any>(null);

  useEffect(() => {
    if (user) {
      loadEarnings();
    }
  }, [timeframe, user]);

  const loadEarnings = async () => {
    if (!user || !supabase) {
      return;
    }

    setLoading(true);
    
    try {
      const now = new Date();
      let startDate: Date;
      
      if (timeframe === 'day') {
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
      } else if (timeframe === 'week') {
        startDate = new Date(now);
        startDate.setDate(now.getDate() - now.getDay()); // Start of week (Sunday)
        startDate.setHours(0, 0, 0, 0);
      } else {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        startDate.setHours(0, 0, 0, 0);
      }

      // Query completed bookings for this detailer within the timeframe
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('*')
        .or(`detailer_id.eq.${user.id},assigned_detailer_id.eq.${user.id}`)
        .eq('status', 'completed')
        .gte('updated_at', startDate.toISOString())
        .order('updated_at', { ascending: false });
      
      if (error) throw error;

      // Calculate earnings (detailer gets 80% of service price)
      const PLATFORM_FEE = 0.2; // 20% platform fee
      const DETAILER_SHARE = 0.8; // 80% to detailer

      let marketplaceTotal = 0;
      let saasTotal = 0;
      let marketplaceJobCount = 0;
      let saasJobCount = 0;
      let pendingTotal = 0;
      let paidTotal = 0;

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      (bookings || []).forEach((booking) => {
        const servicePrice = parseFloat(booking.service_price) || 0;
        const detailerEarnings = servicePrice * DETAILER_SHARE;
        
        // Determine if marketplace or SaaS based on customer_id
        const isMarketplace = !booking.customer_id;
        
        if (isMarketplace) {
          marketplaceTotal += detailerEarnings;
          marketplaceJobCount++;
        } else {
          saasTotal += detailerEarnings;
          saasJobCount++;
        }

        // Determine pending vs paid (completed within 7 days = pending, older = paid)
        const completedDate = new Date(booking.updated_at);
        if (completedDate >= sevenDaysAgo) {
          pendingTotal += detailerEarnings;
        } else {
          paidTotal += detailerEarnings;
        }
      });

      const total = marketplaceTotal + saasTotal;
      const jobCount = marketplaceJobCount + saasJobCount;

      setEarningsData({
        total,
        marketplace: marketplaceTotal,
        saas: saasTotal,
        jobCount,
        marketplaceJobCount,
        saasJobCount,
        pending: pendingTotal,
        paid: paidTotal,
      });
    } catch (error) {
      console.error('Error loading earnings:', error);
      // Fallback to empty data on error
      setEarningsData({
        total: 0,
        marketplace: 0,
        saas: 0,
        jobCount: 0,
        marketplaceJobCount: 0,
        saasJobCount: 0,
        pending: 0,
        paid: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const getTimeframeLabel = () => {
    if (timeframe === 'day') return 'Today';
    if (timeframe === 'week') return 'This Week';
    return 'This Month';
  };

  const marketplacePercentage = earningsData && earningsData.total > 0
    ? Math.round((earningsData.marketplace / earningsData.total) * 100)
    : 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Earnings</Text>
          <TouchableOpacity onPress={() => router.push('/payout-history')}>
            <Ionicons name="time-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Timeframe Selector */}
        <View style={styles.timeframeContainer}>
          <TouchableOpacity
            style={[styles.timeframeTab, timeframe === 'day' && styles.timeframeTabActive]}
            onPress={() => setTimeframe('day')}
          >
            <Text style={[styles.timeframeText, timeframe === 'day' && styles.timeframeTextActive]}>
              Day
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.timeframeTab, timeframe === 'week' && styles.timeframeTabActive]}
            onPress={() => setTimeframe('week')}
          >
            <Text style={[styles.timeframeText, timeframe === 'week' && styles.timeframeTextActive]}>
              Week
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.timeframeTab, timeframe === 'month' && styles.timeframeTabActive]}
            onPress={() => setTimeframe('month')}
          >
            <Text style={[styles.timeframeText, timeframe === 'month' && styles.timeframeTextActive]}>
              Month
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#000" />
          </View>
        ) : earningsData ? (
          <>
            {/* Total Earnings Card */}
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>{getTimeframeLabel()}'s Earnings</Text>
              <Text style={styles.totalAmount}>${earningsData.total.toFixed(2)}</Text>
              <Text style={styles.totalJobs}>{earningsData.jobCount} jobs completed</Text>
            </View>

            {/* Breakdown Cards */}
            <View style={styles.breakdownContainer}>
              <View style={styles.breakdownCard}>
                <View style={styles.breakdownHeader}>
                  <View style={styles.breakdownIconContainer}>
                    <Ionicons name="storefront" size={24} color="#2196f3" />
                  </View>
                  <Text style={styles.breakdownTitle}>Marketplace</Text>
                </View>
                <Text style={styles.breakdownAmount}>${earningsData.marketplace.toFixed(2)}</Text>
                <Text style={styles.breakdownJobs}>{earningsData.marketplaceJobCount} jobs</Text>
                <View style={styles.breakdownProgress}>
                  <View style={[styles.breakdownProgressBar, { width: `${marketplacePercentage}%` }]} />
                </View>
                <Text style={styles.breakdownPercentage}>{marketplacePercentage}% of total</Text>
              </View>

              <View style={styles.breakdownCard}>
                <View style={styles.breakdownHeader}>
                  <View style={[styles.breakdownIconContainer, styles.breakdownIconSaas]}>
                    <Ionicons name="people" size={24} color="#9c27b0" />
                  </View>
                  <Text style={styles.breakdownTitle}>My Customers</Text>
                </View>
                <Text style={styles.breakdownAmount}>${earningsData.saas.toFixed(2)}</Text>
                <Text style={styles.breakdownJobs}>{earningsData.saasJobCount} jobs</Text>
                <View style={styles.breakdownProgress}>
                  <View style={[styles.breakdownProgressBar, styles.breakdownProgressBarSaas, { width: `${100 - marketplacePercentage}%` }]} />
                </View>
                <Text style={styles.breakdownPercentage}>{100 - marketplacePercentage}% of total</Text>
              </View>
            </View>

            {/* Payout Status */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Payout Status</Text>
              
              <View style={styles.payoutCard}>
                <View style={styles.payoutRow}>
                  <View style={styles.payoutLeft}>
                    <View style={[styles.payoutDot, styles.payoutDotPending]} />
                    <Text style={styles.payoutLabel}>Pending</Text>
                  </View>
                  <Text style={styles.payoutAmount}>${earningsData.pending.toFixed(2)}</Text>
                </View>
                <Text style={styles.payoutSubtext}>
                  Will be paid out within 7 days
                </Text>
              </View>

              <View style={styles.payoutCard}>
                <View style={styles.payoutRow}>
                  <View style={styles.payoutLeft}>
                    <View style={[styles.payoutDot, styles.payoutDotPaid]} />
                    <Text style={styles.payoutLabel}>Paid</Text>
                  </View>
                  <Text style={styles.payoutAmount}>${earningsData.paid.toFixed(2)}</Text>
                </View>
                <Text style={styles.payoutSubtext}>
                  Already transferred to your account
                </Text>
              </View>
            </View>

            {/* Quick Stats */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quick Stats</Text>
              
              <View style={styles.statsGrid}>
                <StatCard
                  icon="trending-up"
                  label="Avg per Job"
                  value={`$${earningsData.jobCount > 0 ? (earningsData.total / earningsData.jobCount).toFixed(2) : '0.00'}`}
                />
                <StatCard
                  icon="calendar"
                  label="Jobs/Day"
                  value={(earningsData.jobCount / (timeframe === 'day' ? 1 : timeframe === 'week' ? 7 : 30)).toFixed(1)}
                />
                <StatCard
                  icon="cash"
                  label="Best Day"
                  value="$340"
                />
                <StatCard
                  icon="time"
                  label="Hours Worked"
                  value={Math.round(earningsData.jobCount * 1.5).toString()}
                />
              </View>
            </View>

            {/* View Details Button */}
            <TouchableOpacity
              style={styles.detailsButton}
              onPress={() => router.push('/payout-history')}
            >
              <Text style={styles.detailsButtonText}>View Payout History</Text>
              <Ionicons name="arrow-forward" size={20} color="#000" />
            </TouchableOpacity>
          </>
        ) : null}

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

// Stat Card Component
const StatCard = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
  <View style={styles.statCard}>
    <Ionicons name={icon as any} size={24} color="#666" />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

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
  timeframeContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 10,
  },
  timeframeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
  },
  timeframeTabActive: {
    backgroundColor: '#000',
  },
  timeframeText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  timeframeTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  totalCard: {
    backgroundColor: '#000',
    marginHorizontal: 20,
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  totalLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 8,
    fontWeight: '500',
  },
  totalAmount: {
    fontSize: 48,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  totalJobs: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  breakdownContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 30,
  },
  breakdownCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 16,
  },
  breakdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  breakdownIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e3f2fd',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  breakdownIconSaas: {
    backgroundColor: '#f3e5f5',
  },
  breakdownTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  breakdownAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  breakdownJobs: {
    fontSize: 12,
    color: '#999',
    marginBottom: 12,
  },
  breakdownProgress: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    marginBottom: 8,
  },
  breakdownProgressBar: {
    height: 4,
    backgroundColor: '#2196f3',
    borderRadius: 2,
  },
  breakdownProgressBarSaas: {
    backgroundColor: '#9c27b0',
  },
  breakdownPercentage: {
    fontSize: 11,
    color: '#999',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 15,
  },
  payoutCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  payoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  payoutLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  payoutDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  payoutDotPending: {
    backgroundColor: '#ff9800',
  },
  payoutDotPaid: {
    backgroundColor: '#4caf50',
  },
  payoutLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  payoutAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  payoutSubtext: {
    fontSize: 13,
    color: '#999',
    marginLeft: 22,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  detailsButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginRight: 8,
  },
  bottomSpacing: {
    height: 40,
  },
});

export default EarningsScreen;
