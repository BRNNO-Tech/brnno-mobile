import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';

const DetailerAvailableScreen = () => {
  const router = useRouter();
  const [showMoreTimes, setShowMoreTimes] = useState(false);
  
  // This would come from your API/backend
  const detailer = {
    name: "Marcus's Detailing",
    rating: 4.8,
    reviewCount: 127,
    photo: 'https://via.placeholder.com/100', // Replace with actual photo
    availableToday: true,
    todayTime: '3:00 PM',
    estimatedArrival: '25 minutes',
    distance: '2.3 miles away'
  };

  // Mock data - would come from API based on detailer availability
  const availableTimes = [
    { day: 'Mon', date: '19', times: ['9:00 AM', '11:00 AM', '2:00 PM', '4:00 PM'] },
    { day: 'Tue', date: '20', times: ['8:00 AM', '10:00 AM', '1:00 PM', '3:00 PM'] },
    { day: 'Wed', date: '21', times: ['9:00 AM', '12:00 PM', '2:00 PM', '5:00 PM'] },
    { day: 'Thu', date: '22', times: ['10:00 AM', '1:00 PM', '3:00 PM', '6:00 PM'] },
    { day: 'Fri', date: '23', times: ['8:00 AM', '11:00 AM', '2:00 PM', '4:00 PM'] },
  ];

  const handleBookNow = () => {
    // Navigate to booking summary with selected time
    router.push({
      pathname: '/complete-booking',
      params: {
        detailer: JSON.stringify(detailer),
        selectedTime: detailer.todayTime,
        selectedDate: 'Today'
      }
    });
  };

  const handleSelectTime = (day: string, date: string, time: string) => {
    router.push({
      pathname: '/complete-booking',
      params: {
        detailer: JSON.stringify(detailer),
        selectedTime: time,
        selectedDate: `${day} ${date}`
      }
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <View style={styles.backButton}>
              <Text style={styles.backIcon}>←</Text>
              <Text style={styles.backText}>Back</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Detailer Card */}
        <View style={styles.detailerCard}>
          <Image
            source={{ uri: detailer.photo }}
            style={styles.detailerPhoto}
          />
          
          <Text style={styles.detailerName}>{detailer.name}</Text>
          
          <View style={styles.ratingContainer}>
            <Text style={styles.starIcon}>⭐</Text>
            <Text style={styles.ratingText}>
              {detailer.rating} ({detailer.reviewCount} reviews)
            </Text>
          </View>

          <Text style={styles.distanceText}>{detailer.distance}</Text>

          {/* Availability Section */}
          <View style={styles.availabilitySection}>
            <View style={styles.availabilityBadge}>
              <View style={styles.greenDot} />
              <Text style={styles.availableText}>Available today</Text>
            </View>
            
            <Text style={styles.timeText}>at {detailer.todayTime}</Text>
            <Text style={styles.arrivalText}>
              Arrives in ~{detailer.estimatedArrival}
            </Text>
          </View>

          {/* Book Now Button */}
          <TouchableOpacity
            style={styles.bookNowButton}
            onPress={handleBookNow}
          >
            <Text style={styles.bookNowText}>Book Now</Text>
          </TouchableOpacity>
        </View>

        {/* Divider */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* See Other Times Button */}
        <TouchableOpacity
          style={styles.seeTimesButton}
          onPress={() => setShowMoreTimes(!showMoreTimes)}
        >
          <Text style={styles.seeTimesText}>
            {showMoreTimes ? 'Hide' : 'See'} other available times this week
          </Text>
          <Text style={styles.chevronIcon}>
            {showMoreTimes ? '▲' : '▼'}
          </Text>
        </TouchableOpacity>

        {/* Available Times This Week */}
        {showMoreTimes && (
          <View style={styles.weekTimesContainer}>
            <Text style={styles.weekTimesTitle}>Available This Week</Text>
            
            {availableTimes.map((dayData, index) => (
              <View key={index} style={styles.daySection}>
                <Text style={styles.dayLabel}>
                  {dayData.day} {dayData.date}
                </Text>
                
                <View style={styles.timeSlots}>
                  {dayData.times.map((time, timeIndex) => (
                    <TouchableOpacity
                      key={timeIndex}
                      style={styles.timeSlot}
                      onPress={() => handleSelectTime(dayData.day, dayData.date, time)}
                    >
                      <Text style={styles.timeSlotText}>{time}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Bottom Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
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
    paddingBottom: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 24,
    color: '#000',
  },
  backText: {
    fontSize: 18,
    marginLeft: 5,
    color: '#000',
    fontWeight: '400',
  },
  detailerCard: {
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingTop: 20,
  },
  detailerPhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    marginBottom: 15,
  },
  detailerName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  starIcon: {
    fontSize: 20,
    marginRight: 5,
  },
  ratingText: {
    fontSize: 16,
    color: '#666',
  },
  distanceText: {
    fontSize: 14,
    color: '#999',
    marginBottom: 25,
  },
  availabilitySection: {
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    marginBottom: 20,
  },
  availabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4caf50',
    marginRight: 6,
  },
  availableText: {
    fontSize: 14,
    color: '#2e7d32',
    fontWeight: '500',
  },
  timeText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    marginBottom: 5,
  },
  arrivalText: {
    fontSize: 14,
    color: '#666',
  },
  bookNowButton: {
    backgroundColor: '#000',
    paddingVertical: 18,
    paddingHorizontal: 50,
    borderRadius: 30,
    width: '100%',
    alignItems: 'center',
  },
  bookNowText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 30,
    marginVertical: 30,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 14,
    color: '#999',
  },
  seeTimesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    marginHorizontal: 30,
  },
  seeTimesText: {
    fontSize: 16,
    color: '#666',
    marginRight: 5,
  },
  chevronIcon: {
    fontSize: 16,
    color: '#666',
  },
  weekTimesContainer: {
    paddingHorizontal: 30,
    paddingTop: 20,
  },
  weekTimesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 20,
  },
  daySection: {
    marginBottom: 25,
  },
  dayLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  timeSlots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  timeSlot: {
    backgroundColor: '#f8f9fa',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginRight: 10,
    marginBottom: 10,
  },
  timeSlotText: {
    fontSize: 14,
    color: '#000',
    fontWeight: '500',
  },
  bottomSpacing: {
    height: 40,
  },
});

export default DetailerAvailableScreen;
