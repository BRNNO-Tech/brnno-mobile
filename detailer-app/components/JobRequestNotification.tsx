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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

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
  const [sound, setSound] = useState<Audio.Sound | null>(null);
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
      
      // Play notification sound
      playNotificationSound();
      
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
        if (sound) {
          sound.unloadAsync();
        }
      };
    } else {
      // Reset timer when modal closes
      setTimeRemaining(300);
    }
  }, [visible]);

  const playNotificationSound = async () => {
    try {
      // Note: You'll need to add a notification sound file to your assets
      // For now, we'll skip the sound if the file doesn't exist
      // Uncomment and add your sound file path when ready:
      // const { sound } = await Audio.Sound.createAsync(
      //   require('../assets/notification.mp3')
      // );
      // setSound(sound);
      // await sound.playAsync();
    } catch (error) {
      console.log('Error playing sound:', error);
    }
  };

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
            <Ionicons name="notifications" size={32} color="#000" />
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
              <Ionicons name="star" size={14} color="#FFD700" />
              <Text style={styles.ratingText}>{jobData.customerRating || '5.0'}</Text>
            </View>
          </View>

          {/* Job Details */}
          <View style={styles.detailsContainer}>
            <DetailRow
              icon="car-sport"
              label="Vehicle"
              value={`${jobData.vehicleYear} ${jobData.vehicleMake} ${jobData.vehicleModel}`}
            />
            <DetailRow
              icon="color-palette"
              label="Color"
              value={jobData.vehicleColor}
            />
            <DetailRow
              icon="sparkles"
              label="Service"
              value={jobData.serviceName}
            />
            <DetailRow
              icon="time"
              label="Duration"
              value={jobData.serviceDuration}
            />
            <DetailRow
              icon="calendar"
              label="Date & Time"
              value={`${jobData.date} at ${jobData.time}`}
            />
            <DetailRow
              icon="location"
              label="Location"
              value={jobData.address}
              subtitle={`${jobData.distance} miles away`}
            />
            <DetailRow
              icon="cash"
              label="Earnings"
              value={`$${jobData.earnings}`}
              highlight={true}
            />
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.declineButton}
              onPress={onDecline}
            >
              <Text style={styles.declineText}>Decline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.acceptButton}
              onPress={onAccept}
            >
              <Text style={styles.acceptText}>Accept Job</Text>
            </TouchableOpacity>
          </View>

          {/* Warning Text */}
          <Text style={styles.warningText}>
            Accepting late or declining too often may affect your priority
          </Text>
        </View>
      </View>
    </Modal>
  );
};

// Detail Row Component
interface DetailRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  subtitle?: string;
  highlight?: boolean;
}

const DetailRow = ({ icon, label, value, subtitle, highlight }: DetailRowProps) => (
  <View style={styles.detailRow}>
    <View style={styles.detailLeft}>
      <Ionicons name={icon} size={20} color="#666" />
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
    padding: 25,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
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
  detailLabel: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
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
    marginBottom: 15,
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
  },
});

export default JobRequestNotification;
