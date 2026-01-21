import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  Animated,
  Vibration,
  ScrollView,
} from 'react-native';

interface JobData {
  customerName: string;
  customerPhoto?: string;
  customerRating?: string;
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleColor: string;
  serviceName: string;
  serviceDuration: string;
  date: string;
  time: string;
  address: string;
  distance: string;
  earnings: string;
}

interface JobRequestNotificationProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
  jobData: JobData | null;
}

const JobRequestNotification = ({ visible, onAccept, onDecline, jobData }: JobRequestNotificationProps) => {
  const [timeRemaining, setTimeRemaining] = useState(300); // 5 minutes in seconds
  const pulseAnim = useState(new Animated.Value(1))[0];

  // Format time as MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (visible) {
      // Reset timer when notification appears
      setTimeRemaining(300);
      
      // Vibrate
      Vibration.vibrate([0, 500, 200, 500]);
      
      // Start countdown
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            onDecline(); // Auto-decline when time runs out
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();

      return () => {
        clearInterval(timer);
      };
    } else {
      // Reset timer when modal closes
      setTimeRemaining(300);
    }
  }, [visible]);

  if (!jobData) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onDecline}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
            nestedScrollEnabled={true}
          >
            {/* Timer Circle */}
            <View style={styles.timerContainer}>
              <Animated.View
                style={[
                  styles.timerCircle,
                  { transform: [{ scale: pulseAnim }] },
                ]}
              >
                <Text style={styles.timerText}>{formatTime(timeRemaining)}</Text>
                <Text style={styles.timerLabel}>to respond</Text>
              </Animated.View>
            </View>

            {/* New Job Header */}
            <View style={styles.headerSection}>
              <Text style={styles.headerIcon}>🔔</Text>
              <Text style={styles.headerText}>New Job Request</Text>
            </View>

            {/* Customer Info */}
            <View style={styles.customerSection}>
              <Image
                source={{ uri: jobData.customerPhoto || 'https://via.placeholder.com/60' }}
                style={styles.customerPhoto}
              />
              <Text style={styles.customerName}>{jobData.customerName}</Text>
              <View style={styles.ratingBadge}>
                <Text style={styles.starIcon}>⭐</Text>
                <Text style={styles.ratingText}>{jobData.customerRating || '5.0'}</Text>
              </View>
            </View>

            {/* Job Details */}
            <View style={styles.detailsContainer}>
              <DetailRow
                icon="🚗"
                label="Vehicle"
                value={`${jobData.vehicleYear} ${jobData.vehicleMake} ${jobData.vehicleModel}`}
              />
              <DetailRow
                icon="🎨"
                label="Color"
                value={jobData.vehicleColor}
              />
              <DetailRow
                icon="✨"
                label="Service"
                value={jobData.serviceName}
              />
              <DetailRow
                icon="⏱️"
                label="Duration"
                value={jobData.serviceDuration}
              />
              <DetailRow
                icon="📅"
                label="Date & Time"
                value={`${jobData.date} at ${jobData.time}`}
              />
              <DetailRow
                icon="📍"
                label="Location"
                value={jobData.address}
                subtitle={`${jobData.distance} miles away`}
              />
              <DetailRow
                icon="💰"
                label="Earnings"
                value={`$${jobData.earnings}`}
                highlight={true}
              />
            </View>

            {/* Warning Text */}
            <Text style={styles.warningText}>
              Accepting late or declining too often may affect your priority
            </Text>
          </ScrollView>

          {/* Action Buttons - Fixed at bottom */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.declineButton}
              onPress={onDecline}
              activeOpacity={0.7}
            >
              <Text style={styles.declineText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.acceptButton}
              onPress={onAccept}
              activeOpacity={0.7}
            >
              <Text style={styles.acceptText}>Accept Job</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Detail Row Component
interface DetailRowProps {
  icon: string;
  label: string;
  value: string;
  subtitle?: string;
  highlight?: boolean;
}

const DetailRow = ({ icon, label, value, subtitle, highlight }: DetailRowProps) => (
  <View style={styles.detailRow}>
    <View style={styles.detailLeft}>
      <Text style={styles.detailIcon}>{icon}</Text>
      <Text style={styles.detailLabel}>{label}</Text>
    </View>
    <View style={styles.detailRight}>
      <Text style={[
        styles.detailValue,
        highlight && styles.detailValueHighlight
      ]}>
        {value}
      </Text>
      {subtitle && <Text style={styles.detailSubtitle}>{subtitle}</Text>}
    </View>
  </View>
);

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    overflow: 'hidden',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  scrollView: {
    flexGrow: 1,
    flexShrink: 1,
  },
  scrollContent: {
    padding: 25,
    paddingBottom: 10,
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  timerCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff3cd',
    borderWidth: 4,
    borderColor: '#ffc107',
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
  },
  timerLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  headerIcon: {
    fontSize: 32,
  },
  headerText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000',
    marginTop: 10,
  },
  customerSection: {
    alignItems: 'center',
    marginBottom: 25,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  customerPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f0f0f0',
    marginBottom: 10,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 5,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  starIcon: {
    fontSize: 14,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginLeft: 4,
  },
  detailsContainer: {
    marginBottom: 25,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailRight: {
    alignItems: 'flex-end',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    textAlign: 'right',
  },
  detailValueHighlight: {
    fontSize: 18,
    color: '#4caf50',
  },
  detailSubtitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 25,
    paddingTop: 15,
    paddingBottom: 25,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: '#fff',
    flexShrink: 0,
  },
  declineButton: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginRight: 6,
  },
  declineText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  acceptButton: {
    flex: 1,
    backgroundColor: '#000',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginLeft: 6,
  },
  acceptText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  warningText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 10,
  },
});

export default JobRequestNotification;
