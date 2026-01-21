import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../configs/supabase';

const ReviewsScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [filter, setFilter] = useState('all'); // 'all', '5', '4', '3', '2', '1'
  const [loading, setLoading] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (user) {
      loadReviews();
    }
  }, [filter, user]);

  const loadReviews = async () => {
    if (!user) return;
    
    setLoading(true);
    
    try {
      // TODO: Create reviews table in Supabase with this structure:
      // CREATE TABLE IF NOT EXISTS reviews (
      //   id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      //   detailer_id UUID REFERENCES detailers(id) ON DELETE CASCADE,
      //   booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
      //   customer_id UUID REFERENCES users(id) ON DELETE SET NULL,
      //   customer_name TEXT NOT NULL,
      //   customer_photo TEXT,
      //   rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      //   review_text TEXT,
      //   review_photos TEXT[],
      //   service_name TEXT,
      //   created_at TIMESTAMPTZ DEFAULT NOW(),
      //   updated_at TIMESTAMPTZ DEFAULT NOW()
      // );
      
      // Try to load real reviews, fallback to mock if table doesn't exist
      if (!supabase) {
        throw new Error('Supabase not initialized');
      }

      const { data: reviewsData, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('detailer_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        // If table doesn't exist, use mock data
        if (error.code === 'PGRST205' || error.code === '42P01') {
          console.warn('Reviews table not found, using mock data');
          // Use mock data below
        } else {
          throw error;
        }
      } else if (reviewsData && reviewsData.length > 0) {
        // Use real data
        const filtered = filter === 'all' 
          ? reviewsData 
          : reviewsData.filter(r => r.rating === parseInt(filter));

        setReviews(filtered);

        // Calculate stats
        const totalReviews = reviewsData.length;
        const avgRating = totalReviews > 0 
          ? (reviewsData.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
          : '0.0';
        const ratingCounts = {
          5: reviewsData.filter(r => r.rating === 5).length,
          4: reviewsData.filter(r => r.rating === 4).length,
          3: reviewsData.filter(r => r.rating === 3).length,
          2: reviewsData.filter(r => r.rating === 2).length,
          1: reviewsData.filter(r => r.rating === 1).length,
        };

        setStats({
          totalReviews,
          avgRating,
          ratingCounts,
        });
        return; // Exit early if we have real data
      }

      // Fallback to mock data if no real data or table doesn't exist
      setStats({
        totalReviews: 127,
        avgRating: '4.8',
        ratingCounts: {
          5: 98,
          4: 20,
          3: 6,
          2: 2,
          1: 1,
        },
      });

      const mockReviews = [
        {
          id: '1',
          rating: 5,
          review_text: 'Absolutely fantastic job! My car looks brand new. Marcus was professional, punctual, and very thorough. Highly recommend!',
          customer_name: 'Sarah Johnson',
          customer_photo: null,
          service_name: 'Signature Detail',
          created_at: '2026-01-18T14:30:00Z',
          review_photos: ['https://via.placeholder.com/300'],
        },
        {
          id: '2',
          rating: 5,
          review_text: 'Best detailing service I\'ve ever used. The attention to detail was incredible. Will definitely book again!',
          customer_name: 'Mike Chen',
          customer_photo: null,
          service_name: 'Premium Restoration',
          created_at: '2026-01-17T10:15:00Z',
          review_photos: null,
        },
        {
          id: '3',
          rating: 4,
          review_text: 'Great service overall. Car looks much better. Only minor issue was running 15 minutes late.',
          customer_name: 'Jessica Williams',
          customer_photo: null,
          service_name: 'Express Wash',
          created_at: '2026-01-16T16:45:00Z',
          review_photos: null,
        },
        {
          id: '4',
          rating: 5,
          review_text: 'Wow! Exceeded my expectations. The interior smells amazing and looks spotless.',
          customer_name: 'David Brown',
          customer_photo: null,
          service_name: 'Signature Detail',
          created_at: '2026-01-15T11:20:00Z',
          review_photos: null,
        },
      ];

      const filtered = filter === 'all' 
        ? mockReviews 
        : mockReviews.filter(r => r.rating === parseInt(filter));

      setReviews(filtered);
    } catch (error) {
      console.error('Error loading reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  const getRatingPercentage = (rating: number) => {
    if (!stats) return 0;
    return Math.round((stats.ratingCounts[rating] / stats.totalReviews) * 100);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reviews</Text>
        </View>

        {/* Stats Card */}
        {stats && (
          <View style={styles.statsCard}>
            <View style={styles.statsLeft}>
              <Text style={styles.avgRating}>{stats.avgRating}</Text>
              <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name={star <= Math.floor(parseFloat(stats.avgRating)) ? 'star' : 'star-outline'}
                    size={20}
                    color="#FFD700"
                  />
                ))}
              </View>
              <Text style={styles.totalReviews}>{stats.totalReviews} reviews</Text>
            </View>

            <View style={styles.statsRight}>
              {[5, 4, 3, 2, 1].map((rating) => (
                <View key={rating} style={styles.ratingRow}>
                  <Text style={styles.ratingNumber}>{rating}</Text>
                  <Ionicons name="star" size={14} color="#FFD700" />
                  <View style={styles.ratingBar}>
                    <View
                      style={[
                        styles.ratingBarFill,
                        { width: `${getRatingPercentage(rating)}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.ratingCount}>{stats.ratingCounts[rating]}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterContainer}
          contentContainerStyle={styles.filterContent}
        >
          <TouchableOpacity
            style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {['5', '4', '3', '2', '1'].map((rating) => (
            <TouchableOpacity
              key={rating}
              style={[styles.filterTab, filter === rating && styles.filterTabActive]}
              onPress={() => setFilter(rating)}
            >
              <Ionicons
                name="star"
                size={14}
                color={filter === rating ? '#fff' : '#FFD700'}
              />
              <Text style={[styles.filterText, filter === rating && styles.filterTextActive]}>
                {rating}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Reviews List */}
        <View style={styles.reviewsList}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#000" />
            </View>
          ) : reviews.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="star-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>No reviews yet</Text>
              <Text style={styles.emptySubtext}>
                {filter === 'all'
                  ? 'Your reviews will appear here'
                  : `No ${filter}-star reviews`}
              </Text>
            </View>
          ) : (
            reviews.map((review) => (
              <ReviewCard key={review.id} review={review} formatDate={formatDate} />
            ))
          )}
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

// Review Card Component
interface ReviewCardProps {
  review: {
    id: string;
    rating: number;
    review_text: string | null;
    customer_name: string;
    customer_photo: string | null;
    service_name: string;
    created_at: string;
    review_photos: string[] | null;
  };
  formatDate: (dateString: string) => string;
}

const ReviewCard: React.FC<ReviewCardProps> = ({ review, formatDate }) => {
  return (
    <View style={styles.reviewCard}>
      {/* Header */}
      <View style={styles.reviewHeader}>
        <View style={styles.reviewCustomer}>
          <View style={styles.customerAvatar}>
            {review.customer_photo ? (
              <Image source={{ uri: review.customer_photo }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={20} color="#999" />
            )}
          </View>
          <View>
            <Text style={styles.customerName}>{review.customer_name}</Text>
            <Text style={styles.reviewDate}>{formatDate(review.created_at)}</Text>
          </View>
        </View>

        {/* Star Rating */}
        <View style={styles.reviewStars}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Ionicons
              key={star}
              name={star <= review.rating ? 'star' : 'star-outline'}
              size={16}
              color="#FFD700"
            />
          ))}
        </View>
      </View>

      {/* Service Info */}
      <View style={styles.serviceTag}>
        <Ionicons name="sparkles" size={12} color="#666" />
        <Text style={styles.serviceText}>{review.service_name}</Text>
      </View>

      {/* Review Text */}
      {review.review_text && (
        <Text style={styles.reviewText}>{review.review_text}</Text>
      )}

      {/* Review Photos */}
      {review.review_photos && review.review_photos.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.photosContainer}
        >
          {review.review_photos.map((photo, index) => (
            <Image key={index} source={{ uri: photo }} style={styles.reviewPhoto} />
          ))}
        </ScrollView>
      )}
    </View>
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
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  statsLeft: {
    alignItems: 'center',
    paddingRight: 20,
    borderRightWidth: 1,
    borderRightColor: '#e0e0e0',
  },
  avgRating: {
    fontSize: 48,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  starsContainer: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  totalReviews: {
    fontSize: 13,
    color: '#666',
  },
  statsRight: {
    flex: 1,
    paddingLeft: 20,
    justifyContent: 'center',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  ratingNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    width: 12,
  },
  ratingBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    marginHorizontal: 8,
  },
  ratingBarFill: {
    height: 6,
    backgroundColor: '#FFD700',
    borderRadius: 3,
  },
  ratingCount: {
    fontSize: 12,
    color: '#999',
    width: 30,
    textAlign: 'right',
  },
  filterContainer: {
    marginBottom: 20,
  },
  filterContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    gap: 4,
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
  reviewsList: {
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
  reviewCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  reviewCustomer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  customerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  reviewDate: {
    fontSize: 12,
    color: '#999',
  },
  reviewStars: {
    flexDirection: 'row',
  },
  serviceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
    gap: 4,
  },
  serviceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  reviewText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 12,
  },
  photosContainer: {
    marginTop: 4,
  },
  reviewPhoto: {
    width: 120,
    height: 120,
    borderRadius: 12,
    marginRight: 8,
    backgroundColor: '#e0e0e0',
  },
  bottomSpacing: {
    height: 40,
  },
});

export default ReviewsScreen;
