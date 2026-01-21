import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import SafeIcon from '../components/SafeIcon';

export default function DetailerConfirmedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Parse params
  const bookingId = params.bookingId as string;
  const detailerData = params.detailerData 
    ? JSON.parse(params.detailerData as string)
    : {
        id: '',
        name: 'Detailer',
        photo: '',
        rating: 0,
        reviewCount: 0,
        phone: '',
      };
  const bookingDetails = params.bookingDetails
    ? JSON.parse(params.bookingDetails as string)
    : {
        date: params.date || '',
        time: params.time || '',
        serviceName: params.service || params.serviceName || '',
        address: params.address || '',
      };

  const handleCallDetailer = () => {
    if (detailerData.phone) {
      // TODO: Implement phone call functionality
      console.log('Call detailer:', detailerData.phone);
    }
  };

  const handleMessageDetailer = () => {
    // TODO: Implement messaging functionality
    console.log('Message detailer:', detailerData.id);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Success Header */}
        <View style={styles.header}>
          <View style={styles.successIcon}>
            <SafeIcon name="checkmark-circle" size={64} color="#4caf50" />
          </View>
          <Text style={styles.title}>Detailer Confirmed!</Text>
          <Text style={styles.subtitle}>
            Your detailer is on the way
          </Text>
        </View>

        {/* Detailer Card */}
        <View style={styles.detailerCard}>
          {detailerData.photo ? (
            <Image
              source={{ uri: detailerData.photo }}
              style={styles.detailerPhoto}
            />
          ) : (
            <View style={styles.detailerPhotoPlaceholder}>
              <SafeIcon name="person" size={40} color="#666" />
            </View>
          )}
          
          <Text style={styles.detailerName}>{detailerData.name}</Text>
          
          {detailerData.rating > 0 && (
            <View style={styles.ratingContainer}>
              <SafeIcon name="star" size={16} color="#FFB800" />
              <Text style={styles.ratingText}>
                {detailerData.rating.toFixed(1)}
              </Text>
              {detailerData.reviewCount > 0 && (
                <Text style={styles.reviewCount}>
                  ({detailerData.reviewCount} reviews)
                </Text>
              )}
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            {detailerData.phone && (
              <TouchableOpacity
                style={[styles.actionButton, styles.callButton]}
                onPress={handleCallDetailer}
              >
                <SafeIcon name="call" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Call</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              style={[styles.actionButton, styles.messageButton]}
              onPress={handleMessageDetailer}
            >
              <SafeIcon name="chatbubble" size={20} color="#000" />
              <Text style={[styles.actionButtonText, styles.messageButtonText]}>
                Message
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Booking Details Card */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>Booking Details</Text>
          
          {bookingId && (
            <>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Booking ID:</Text>
                <Text style={styles.detailValue}>
                  #{bookingId.toString().slice(-8).toUpperCase()}
                </Text>
              </View>
              <View style={styles.divider} />
            </>
          )}

          <View style={styles.detailRow}>
            <SafeIcon name="calendar-outline" size={20} color="#666" />
            <Text style={styles.detailText}>
              {bookingDetails.date} at {bookingDetails.time}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <SafeIcon name="sparkles-outline" size={20} color="#666" />
            <Text style={styles.detailText}>{bookingDetails.serviceName}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <SafeIcon name="location-outline" size={20} color="#666" />
            <Text style={styles.detailText} numberOfLines={2}>
              {bookingDetails.address}
            </Text>
          </View>
        </View>

        {/* What's Next */}
        <View style={styles.nextStepsCard}>
          <Text style={styles.cardTitle}>What happens next?</Text>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Detailer is on the way</Text>
              <Text style={styles.stepDescription}>
                Your detailer will arrive at the scheduled time and location.
              </Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Service in progress</Text>
              <Text style={styles.stepDescription}>
                You'll receive updates as the service progresses.
              </Text>
            </View>
          </View>

          <View style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Service complete</Text>
              <Text style={styles.stepDescription}>
                Review and rate your experience once the service is complete.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Footer Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.homeButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.homeButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  successIcon: {
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  detailerCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  detailerPhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
  },
  detailerPhotoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  detailerName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginLeft: 4,
  },
  reviewCount: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  callButton: {
    backgroundColor: '#000',
  },
  messageButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  messageButtonText: {
    color: '#000',
  },
  detailsCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    textAlign: 'right',
  },
  detailText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 12,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 12,
  },
  nextStepsCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  step: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  stepNumberText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  homeButton: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  homeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
});
