import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const SupportScreen = () => {
  const router = useRouter();
  const [activeDisputes, setActiveDisputes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadActiveDisputes();
  }, []);

  const loadActiveDisputes = async () => {
    setLoading(true);
    
    try {
      // TODO: Replace with actual Supabase query
      /*
      const { data, error } = await supabase
        .from('marketplace_disputes')
        .select(`
          *,
          marketplace_bookings (
            booking_number,
            customer_name,
            service_name
          )
        `)
        .eq('reporter_type', 'business')
        .in('status', ['open', 'investigating'])
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setActiveDisputes(data);
      */

      // Mock data
      setActiveDisputes([
        {
          id: '1',
          issue_type: 'no_show',
          status: 'investigating',
          created_at: '2026-01-19T10:00:00Z',
          booking: {
            booking_number: 'BRN-2026-001234',
            customer_name: 'John Smith',
            service_name: 'Signature Detail',
          },
        },
      ]);
    } catch (error) {
      console.error('Error loading disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileDispute = () => {
    router.push('/file-dispute');
  };

  const handleContactSupport = (method) => {
    if (method === 'email') {
      Alert.alert('Email Support', 'support@brnno.com');
    } else if (method === 'phone') {
      Alert.alert('Call Support', '1-800-BRNNO-PRO');
    } else if (method === 'chat') {
      Alert.alert('Live Chat', 'Opening chat...');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Support</Text>
        </View>

        {/* Active Disputes */}
        {activeDisputes.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Disputes</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{activeDisputes.length}</Text>
              </View>
            </View>

            {activeDisputes.map((dispute) => (
              <DisputeCard
                key={dispute.id}
                dispute={dispute}
                onPress={() => router.push({
                  pathname: '/dispute-details',
                  params: { disputeId: dispute.id }
                })}
              />
            ))}
          </View>
        )}

        {/* File Dispute Button */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.primaryCard} onPress={handleFileDispute}>
            <View style={styles.primaryCardIcon}>
              <Ionicons name="alert-circle" size={32} color="#fff" />
            </View>
            <View style={styles.primaryCardContent}>
              <Text style={styles.primaryCardTitle}>File a Dispute</Text>
              <Text style={styles.primaryCardSubtitle}>
                Report an issue with a booking
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          
          <ActionCard
            icon="mail"
            iconColor="#2196f3"
            title="Email Support"
            subtitle="support@brnno.com"
            onPress={() => handleContactSupport('email')}
          />
          
          <ActionCard
            icon="call"
            iconColor="#4caf50"
            title="Call Support"
            subtitle="1-800-BRNNO-PRO"
            onPress={() => handleContactSupport('phone')}
          />
          
          <ActionCard
            icon="chatbubbles"
            iconColor="#ff9800"
            title="Live Chat"
            subtitle="Average wait: 2 min"
            onPress={() => handleContactSupport('chat')}
          />
        </View>

        {/* Help Topics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Help Topics</Text>

          <HelpTopicCard
            icon="cash-outline"
            title="Payments & Payouts"
            topics={['How do I get paid?', 'When do payouts happen?', 'Payment methods']}
            onPress={() => router.push({
              pathname: '/help-topic',
              params: { topic: 'payments' }
            })}
          />

          <HelpTopicCard
            icon="person-outline"
            title="Account & Profile"
            topics={['Update business info', 'Verify insurance', 'Tax documents']}
            onPress={() => router.push({
              pathname: '/help-topic',
              params: { topic: 'account' }
            })}
          />

          <HelpTopicCard
            icon="calendar-outline"
            title="Managing Jobs"
            topics={['Accept/decline jobs', 'Reschedule requests', 'Job completion']}
            onPress={() => router.push({
              pathname: '/help-topic',
              params: { topic: 'jobs' }
            })}
          />

          <HelpTopicCard
            icon="star-outline"
            title="Reviews & Ratings"
            topics={['How ratings work', 'Respond to reviews', 'Improve rating']}
            onPress={() => router.push({
              pathname: '/help-topic',
              params: { topic: 'reviews' }
            })}
          />

          <HelpTopicCard
            icon="shield-outline"
            title="Safety & Policies"
            topics={['Community guidelines', 'Cancellation policy', 'Insurance coverage']}
            onPress={() => router.push({
              pathname: '/help-topic',
              params: { topic: 'policies' }
            })}
          />
        </View>

        {/* FAQs */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Common Questions</Text>

          <FAQCard
            question="How do I change my availability?"
            answer="Toggle your online status in the Dashboard. You can also set your service radius in Settings."
          />

          <FAQCard
            question="What if a customer doesn't show up?"
            answer="Wait 15 minutes, then mark as no-show. You'll receive a cancellation fee and can file a dispute if needed."
          />

          <FAQCard
            question="Can I decline marketplace jobs?"
            answer="Yes, but your acceptance rate affects future job priority. Maintain 80%+ for best results."
          />

          <FAQCard
            question="How long until I get paid?"
            answer="Marketplace earnings are paid out weekly. SaaS customer payments go directly to you."
          />
        </View>

        {/* Emergency Support */}
        <View style={styles.emergencyCard}>
          <Ionicons name="warning" size={24} color="#d32f2f" />
          <View style={styles.emergencyContent}>
            <Text style={styles.emergencyTitle}>Emergency Support</Text>
            <Text style={styles.emergencyText}>
              For urgent safety issues or emergencies, call 911 first, then contact us immediately.
            </Text>
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

// Dispute Card Component
const DisputeCard = ({ dispute, onPress }) => {
  const getIssueTypeLabel = (type) => {
    const labels = {
      no_show: 'Customer No-Show',
      quality_issue: 'Quality Dispute',
      late_arrival: 'Late Arrival',
      pricing_dispute: 'Pricing Issue',
      damage_claim: 'Damage Claim',
      other: 'Other Issue',
    };
    return labels[type] || type;
  };

  const getStatusColor = (status) => {
    if (status === 'investigating') return '#ff9800';
    if (status === 'resolved') return '#4caf50';
    return '#666';
  };

  return (
    <TouchableOpacity style={styles.disputeCard} onPress={onPress}>
      <View style={styles.disputeHeader}>
        <Text style={styles.disputeType}>{getIssueTypeLabel(dispute.issue_type)}</Text>
        <View style={[styles.disputeStatus, { backgroundColor: getStatusColor(dispute.status) }]}>
          <Text style={styles.disputeStatusText}>
            {dispute.status.charAt(0).toUpperCase() + dispute.status.slice(1)}
          </Text>
        </View>
      </View>
      <Text style={styles.disputeBooking}>Booking #{dispute.booking.booking_number}</Text>
      <Text style={styles.disputeCustomer}>{dispute.booking.customer_name} • {dispute.booking.service_name}</Text>
      <View style={styles.disputeFooter}>
        <Text style={styles.disputeDate}>
          Filed {new Date(dispute.created_at).toLocaleDateString()}
        </Text>
        <Ionicons name="chevron-forward" size={20} color="#999" />
      </View>
    </TouchableOpacity>
  );
};

// Action Card Component
const ActionCard = ({ icon, iconColor, title, subtitle, onPress }) => (
  <TouchableOpacity style={styles.actionCard} onPress={onPress}>
    <View style={[styles.actionIcon, { backgroundColor: iconColor + '20' }]}>
      <Ionicons name={icon} size={24} color={iconColor} />
    </View>
    <View style={styles.actionContent}>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSubtitle}>{subtitle}</Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color="#999" />
  </TouchableOpacity>
);

// Help Topic Card Component
const HelpTopicCard = ({ icon, title, topics, onPress }) => (
  <TouchableOpacity style={styles.helpTopicCard} onPress={onPress}>
    <View style={styles.helpTopicHeader}>
      <Ionicons name={icon} size={24} color="#000" />
      <Text style={styles.helpTopicTitle}>{title}</Text>
      <Ionicons name="chevron-forward" size={20} color="#999" />
    </View>
    <View style={styles.helpTopicList}>
      {topics.map((topic, index) => (
        <Text key={index} style={styles.helpTopicItem}>• {topic}</Text>
      ))}
    </View>
  </TouchableOpacity>
);

// FAQ Card Component
const FAQCard = ({ question, answer }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <TouchableOpacity
      style={styles.faqCard}
      onPress={() => setExpanded(!expanded)}
      activeOpacity={0.7}
    >
      <View style={styles.faqHeader}>
        <Text style={styles.faqQuestion}>{question}</Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="#666"
        />
      </View>
      {expanded && <Text style={styles.faqAnswer}>{answer}</Text>}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  badge: {
    backgroundColor: '#ff5252',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  primaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    padding: 20,
    borderRadius: 16,
  },
  primaryCardIcon: {
    marginRight: 16,
  },
  primaryCardContent: {
    flex: 1,
  },
  primaryCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  primaryCardSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  disputeCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  disputeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  disputeType: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  disputeStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  disputeStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  disputeBooking: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  disputeCustomer: {
    fontSize: 13,
    color: '#999',
    marginBottom: 12,
  },
  disputeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  disputeDate: {
    fontSize: 12,
    color: '#999',
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 13,
    color: '#666',
  },
  helpTopicCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  helpTopicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  helpTopicTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    flex: 1,
    marginLeft: 12,
  },
  helpTopicList: {
    marginLeft: 36,
  },
  helpTopicItem: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
  },
  faqCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    flex: 1,
    marginRight: 12,
  },
  faqAnswer: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginTop: 12,
  },
  emergencyCard: {
    flexDirection: 'row',
    backgroundColor: '#ffebee',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 30,
  },
  emergencyContent: {
    flex: 1,
    marginLeft: 12,
  },
  emergencyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#d32f2f',
    marginBottom: 6,
  },
  emergencyText: {
    fontSize: 13,
    color: '#d32f2f',
    lineHeight: 18,
  },
  bottomSpacing: {
    height: 40,
  },
});

export default SupportScreen;
