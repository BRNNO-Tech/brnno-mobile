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

interface PayoutItem {
  id: string;
  customer_name: string;
  service_name: string;
  service_price: number;
  earnings: number;
  completed_date: string;
  payout_date: string | null;
  payout_status: 'pending' | 'paid';
  source: 'marketplace' | 'saas';
  scheduled_date: string;
}

const PayoutHistoryScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid'>('all');
  const [loading, setLoading] = useState(true);
  const [payouts, setPayouts] = useState<PayoutItem[]>([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [paidTotal, setPaidTotal] = useState(0);

  useEffect(() => {
    // Wait a bit for user to be fully loaded
    if (user) {
      // Small delay to ensure user is ready
      const timer = setTimeout(() => {
        loadPayoutHistory();
      }, 100);
      return () => clearTimeout(timer);
    } else {
      // If no user, show empty state immediately
      setLoading(false);
    }
  }, [user]);

  const loadPayoutHistory = async () => {
    if (!user || !supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    
    try {
      // Query all completed bookings for this detailer
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('*')
        .or(`detailer_id.eq.${user.id},assigned_detailer_id.eq.${user.id}`)
        .eq('status', 'completed')
        .order('updated_at', { ascending: false });
      
      if (error) throw error;

      const DETAILER_SHARE = 0.8; // 80% to detailer
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      sevenDaysAgo.setHours(0, 0, 0, 0);

      const payoutItems: PayoutItem[] = (bookings || []).map((booking) => {
        const servicePrice = parseFloat(booking.service_price) || 0;
        const earnings = servicePrice * DETAILER_SHARE;
        const completedDate = new Date(booking.updated_at);
        completedDate.setHours(0, 0, 0, 0);
        const isPending = completedDate >= sevenDaysAgo;
        
        // Calculate payout date (7 days after completion)
        const payoutDate = new Date(completedDate);
        payoutDate.setDate(payoutDate.getDate() + 7);

        return {
          id: booking.id,
          customer_name: booking.customer_name,
          service_name: booking.service,
          service_price: servicePrice,
          earnings,
          completed_date: booking.updated_at,
          payout_date: isPending ? null : payoutDate.toISOString(),
          payout_status: isPending ? 'pending' : 'paid',
          source: !booking.customer_id ? 'marketplace' : 'saas',
          scheduled_date: booking.scheduled_date,
        };
      });

      // Calculate totals
      const pending = payoutItems.filter(p => p.payout_status === 'pending');
      const paid = payoutItems.filter(p => p.payout_status === 'paid');
      
      setPendingTotal(pending.reduce((sum, p) => sum + p.earnings, 0));
      setPaidTotal(paid.reduce((sum, p) => sum + p.earnings, 0));
      setPayouts(payoutItems);
    } catch (error: any) {
      console.error('Error loading payout history:', error);
      // Fallback to empty on error
      setPayouts([]);
      setPendingTotal(0);
      setPaidTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        console.warn('Invalid date string:', dateString);
        return 'Invalid Date';
      }
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch (error) {
      console.error('Error formatting date:', error, dateString);
      return 'Invalid Date';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit' 
    });
  };

  const getFilteredPayouts = () => {
    if (filter === 'all') return payouts;
    return payouts.filter(p => p.payout_status === filter);
  };

  const filteredPayouts = getFilteredPayouts();

  // Group payouts by date
  const groupedPayouts = filteredPayouts.reduce((groups, payout) => {
    try {
      const date = formatDate(payout.completed_date);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(payout);
    } catch (error) {
      console.error('Error grouping payout:', error, payout);
    }
    return groups;
  }, {} as Record<string, PayoutItem[]>);

  const groupedEntries = Object.entries(groupedPayouts).sort((a, b) => {
    try {
      // Parse dates more reliably
      const dateA = new Date(a[0]);
      const dateB = new Date(b[0]);
      return dateB.getTime() - dateA.getTime();
    } catch (error) {
      return 0;
    }
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payout History</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Pending</Text>
          <Text style={styles.summaryAmount}>${pendingTotal.toFixed(2)}</Text>
          <Text style={styles.summaryCount}>
            {payouts.filter(p => p.payout_status === 'pending').length} jobs
          </Text>
        </View>
        <View style={[styles.summaryCard, styles.summaryCardPaid]}>
          <Text style={styles.summaryLabel}>Paid</Text>
          <Text style={styles.summaryAmount}>${paidTotal.toFixed(2)}</Text>
          <Text style={styles.summaryCount}>
            {payouts.filter(p => p.payout_status === 'paid').length} jobs
          </Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'pending' && styles.filterTabActive]}
          onPress={() => setFilter('pending')}
        >
          <Text style={[styles.filterText, filter === 'pending' && styles.filterTextActive]}>
            Pending
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'paid' && styles.filterTabActive]}
          onPress={() => setFilter('paid')}
        >
          <Text style={[styles.filterText, filter === 'paid' && styles.filterTextActive]}>
            Paid
          </Text>
        </TouchableOpacity>
      </View>

      {/* Payouts List */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#000" />
          </View>
        ) : filteredPayouts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No payouts found</Text>
            <Text style={styles.emptySubtext}>
              {filter === 'all' 
                ? "You haven't completed any jobs yet"
                : `No ${filter} payouts`}
            </Text>
          </View>
        ) : groupedEntries.length > 0 ? (
          groupedEntries.map(([date, datePayouts]) => (
            <View key={date} style={styles.dateGroup}>
              <Text style={styles.dateHeader}>{date}</Text>
              {datePayouts.map((payout) => (
                <PayoutItemCard
                  key={payout.id}
                  payout={payout}
                  onPress={() => router.push({
                    pathname: '/job-details',
                    params: { jobId: payout.id }
                  })}
                />
              ))}
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No payouts found</Text>
            <Text style={styles.emptySubtext}>
              {filter === 'all' 
                ? "You haven't completed any jobs yet"
                : `No ${filter} payouts`}
            </Text>
          </View>
        )}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

// Payout Item Card Component
const PayoutItemCard = ({ 
  payout, 
  onPress 
}: { 
  payout: PayoutItem; 
  onPress: () => void;
}) => {
  const isMarketplace = payout.source === 'marketplace';
  const isPending = payout.payout_status === 'pending';

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <TouchableOpacity style={styles.payoutCard} onPress={onPress}>
      <View style={styles.payoutCardHeader}>
        <View style={styles.payoutCardLeft}>
          <View style={[
            styles.payoutStatusDot,
            isPending ? styles.payoutStatusDotPending : styles.payoutStatusDotPaid
          ]} />
          <View>
            <Text style={styles.payoutCustomer}>{payout.customer_name}</Text>
            <Text style={styles.payoutService}>{payout.service_name}</Text>
          </View>
        </View>
        <View style={styles.payoutCardRight}>
          <Text style={styles.payoutAmount}>${payout.earnings.toFixed(2)}</Text>
          <View style={[
            styles.payoutStatusBadge,
            isPending ? styles.payoutStatusBadgePending : styles.payoutStatusBadgePaid
          ]}>
            <Text style={[
              styles.payoutStatusText,
              isPending ? styles.payoutStatusTextPending : styles.payoutStatusTextPaid
            ]}>
              {isPending ? 'Pending' : 'Paid'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.payoutCardDetails}>
        <View style={styles.payoutDetailRow}>
          <Ionicons name="calendar-outline" size={14} color="#999" />
          <Text style={styles.payoutDetailText}>
            Completed: {formatDate(payout.completed_date)}
          </Text>
        </View>
        {payout.payout_date && (
          <View style={styles.payoutDetailRow}>
            <Ionicons name="checkmark-circle-outline" size={14} color="#999" />
            <Text style={styles.payoutDetailText}>
              Paid: {formatDate(payout.payout_date)}
            </Text>
          </View>
        )}
        {!payout.payout_date && (
          <View style={styles.payoutDetailRow}>
            <Ionicons name="time-outline" size={14} color="#999" />
            <Text style={styles.payoutDetailText}>
              Expected: {formatDate(new Date(new Date(payout.completed_date).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString())}
            </Text>
          </View>
        )}
        <View style={styles.payoutDetailRow}>
          <View style={[
            styles.payoutSourceBadge,
            isMarketplace ? styles.payoutSourceMarketplace : styles.payoutSourceSaas
          ]}>
            <Text style={styles.payoutSourceText}>
              {isMarketplace ? 'Marketplace' : 'My Customer'}
            </Text>
          </View>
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
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  backButton: {
    padding: 4,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    flex: 1,
  },
  headerSpacer: {
    width: 32,
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#fff3cd',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ffc107',
  },
  summaryCardPaid: {
    backgroundColor: '#d1ecf1',
    borderColor: '#0dcaf0',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
    fontWeight: '500',
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  summaryCount: {
    fontSize: 11,
    color: '#999',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 10,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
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
  list: {
    flex: 1,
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
  dateGroup: {
    marginBottom: 24,
  },
  dateHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    paddingHorizontal: 20,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  payoutCard: {
    backgroundColor: '#f8f9fa',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
  },
  payoutCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  payoutCardLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  payoutStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
    marginTop: 6,
  },
  payoutStatusDotPending: {
    backgroundColor: '#ff9800',
  },
  payoutStatusDotPaid: {
    backgroundColor: '#4caf50',
  },
  payoutCustomer: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  payoutService: {
    fontSize: 13,
    color: '#666',
  },
  payoutCardRight: {
    alignItems: 'flex-end',
  },
  payoutAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 6,
  },
  payoutStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  payoutStatusBadgePending: {
    backgroundColor: '#fff3cd',
  },
  payoutStatusBadgePaid: {
    backgroundColor: '#d1ecf1',
  },
  payoutStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  payoutStatusTextPending: {
    color: '#856404',
  },
  payoutStatusTextPaid: {
    color: '#0c5460',
  },
  payoutCardDetails: {
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 12,
    gap: 8,
  },
  payoutDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  payoutDetailText: {
    fontSize: 12,
    color: '#999',
  },
  payoutSourceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  payoutSourceMarketplace: {
    backgroundColor: '#e3f2fd',
  },
  payoutSourceSaas: {
    backgroundColor: '#f3e5f5',
  },
  payoutSourceText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#000',
  },
  bottomSpacing: {
    height: 40,
  },
});

export default PayoutHistoryScreen;
