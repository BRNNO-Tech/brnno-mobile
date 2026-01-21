import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import SafeIcon from '../components/SafeIcon';

const PendingApprovalScreen = () => {
  const router = useRouter();
  const { signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/');
    } catch (error: any) {
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    }
  };

  const handleContactSupport = () => {
    // TODO: Implement contact support (email, phone, or support screen)
    Alert.alert('Contact Support', 'Support feature coming soon');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.content}>
        {/* Icon */}
        <View style={styles.iconContainer}>
          <View style={styles.iconCircle}>
            <SafeIcon name="time" size={60} color="#f59e0b" />
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>Application Under Review</Text>
        <Text style={styles.subtitle}>
          Thanks for applying to join BRNNO! We're reviewing your application and will get back to you within 24-48 hours.
        </Text>

        {/* Timeline */}
        <View style={styles.timelineContainer}>
          <TimelineItem
            icon="checkmark-circle"
            iconColor="#4caf50"
            title="Application Submitted"
            subtitle="We received your application"
            completed={true}
          />
          <TimelineItem
            icon="document-text"
            iconColor="#f59e0b"
            title="Under Review"
            subtitle="We're verifying your information"
            completed={false}
            active={true}
          />
          <TimelineItem
            icon="mail"
            iconColor="#e0e0e0"
            title="Decision Email"
            subtitle="You'll receive approval notification"
            completed={false}
          />
        </View>

        {/* What's Next */}
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>What we're reviewing:</Text>
          <InfoItem text="Business license verification" />
          <InfoItem text="Insurance coverage confirmation" />
          <InfoItem text="Background check processing" />
          <InfoItem text="Service area validation" />
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleContactSupport}
          >
            <Text style={styles.secondaryButtonText}>Contact Support</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleSignOut}
          >
            <Text style={styles.primaryButtonText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

// Timeline Item Component
const TimelineItem = ({ 
  icon, 
  iconColor, 
  title, 
  subtitle, 
  completed, 
  active 
}: { 
  icon: string; 
  iconColor: string; 
  title: string; 
  subtitle: string; 
  completed: boolean; 
  active: boolean;
}) => (
  <View style={styles.timelineItem}>
    <View style={styles.timelineIconContainer}>
      <View style={[
        styles.timelineIconCircle, 
        { backgroundColor: completed ? '#e8f5e9' : active ? '#fff3cd' : '#f5f5f5' }
      ]}>
        <SafeIcon name={icon} size={28} color={iconColor} />
      </View>
      {!completed && !active && <View style={styles.timelineLine} />}
    </View>
    <View style={styles.timelineContent}>
      <Text style={[styles.timelineTitle, completed && styles.timelineTitleCompleted]}>
        {title}
      </Text>
      <Text style={styles.timelineSubtitle}>{subtitle}</Text>
    </View>
  </View>
);

// Info Item Component
const InfoItem = ({ text }: { text: string }) => (
  <View style={styles.infoItem}>
    <SafeIcon name="checkmark" size={18} color="#4caf50" />
    <Text style={styles.infoItemText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 10,
    paddingBottom: 40,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#fff3cd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  timelineContainer: {
    marginBottom: 30,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  timelineIconContainer: {
    alignItems: 'center',
    marginRight: 16,
  },
  timelineIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#e0e0e0',
    marginTop: 8,
  },
  timelineContent: {
    flex: 1,
    paddingTop: 8,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  timelineTitleCompleted: {
    color: '#4caf50',
  },
  timelineSubtitle: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  infoBox: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    marginBottom: 30,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoItemText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
    flex: 1,
  },
  buttonContainer: {
    marginTop: 'auto',
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#000',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryButton: {
    backgroundColor: '#f8f9fa',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
});

export default PendingApprovalScreen;
