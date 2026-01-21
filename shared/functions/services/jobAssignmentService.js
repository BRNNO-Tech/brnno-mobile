// jobAssignmentService.js
// This handles the job assignment logic for the "Uber-style" detailer matching
// Adapted for Firebase Firestore

const admin = require('firebase-admin');
const logger = require('firebase-functions/logger');
const { sendPushNotification } = require('./notificationService');

const RESPONSE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

class JobAssignmentService {
  constructor() {
    this.assignmentTimeouts = new Map();
    this.db = admin.firestore();
  }

  /**
   * Main function to assign a job to available detailers
   * Uses a queue system - tries closest detailer first, then moves to next if declined/timeout
   */
  async assignJobToDetailer(jobId) {
    try {
      // Get job from Firestore
      const jobDoc = await this.db.collection('bookings').doc(jobId).get();
      if (!jobDoc.exists) {
        throw new Error(`Job ${jobId} not found`);
      }

      const job = { id: jobDoc.id, ...jobDoc.data() };

      // 1. Find available detailers
      const availableDetailers = await this.getAvailableDetailers(job);

      if (availableDetailers.length === 0) {
        logger.warn(`No detailers available for job ${jobId}`);
        // Update job status to indicate no detailers available
        await this.updateJobStatus(jobId, 'pending', null, {
          noDetailersAvailable: true,
          lastAttemptedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // TODO: Add to queue and notify customer of delay
        return;
      }

      // 2. Sort by priority (distance, acceptance rate, rating)
      const sortedDetailers = this.sortDetailersByPriority(availableDetailers, job);

      // 3. Send to first detailer in queue
      await this.sendJobToNextDetailer(job, sortedDetailers, 0);
    } catch (error) {
      logger.error('Error assigning job:', error);
      throw error;
    }
  }

  /**
   * Send job request to next detailer in queue
   */
  async sendJobToNextDetailer(job, detailerQueue, currentIndex) {
    if (currentIndex >= detailerQueue.length) {
      logger.warn(`All detailers declined/timed out for job ${job.id}`);
      // Update job status
      await this.updateJobStatus(job.id, 'pending', null, {
        allDetailersDeclined: true,
        lastAttemptedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      // TODO: Expand search radius or notify customer
      return;
    }

    const detailer = detailerQueue[currentIndex];

    // Record assignment attempt
    const attempt = {
      detailerId: detailer.id,
      sentAt: admin.firestore.FieldValue.serverTimestamp(),
      status: 'pending',
    };

    await this.updateJobAssignmentAttempt(job.id, attempt);

    // Update job with current detailer assignment
    await this.db.collection('bookings').doc(job.id).update({
      assignedDetailerId: detailer.id,
      assignmentAttempts: admin.firestore.FieldValue.arrayUnion(attempt),
      status: 'assigned',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    // Send push notification to detailer
    try {
      await sendPushNotification(detailer.id, {
        type: 'NEW_JOB_REQUEST',
        jobId: job.id,
        data: this.formatJobForDetailer(job),
      });
      logger.info(`Job ${job.id} sent to detailer ${detailer.id}`);
    } catch (error) {
      logger.error(`Failed to send notification to detailer ${detailer.id}:`, error);
      // Continue to next detailer if notification fails
      await this.sendJobToNextDetailer(job, detailerQueue, currentIndex + 1);
      return;
    }

    // Set timeout for auto-decline (5 minutes)
    const timeoutId = setTimeout(async () => {
      logger.info(`Detailer ${detailer.id} timed out on job ${job.id}`);

      // Mark as timeout
      await this.updateAssignmentResponse(job.id, detailer.id, 'timeout');

      // Track decline rate for prioritization
      await this.updateDetailerStats(detailer.id, 'timeout');

      // Move to next detailer
      await this.sendJobToNextDetailer(job, detailerQueue, currentIndex + 1);
    }, RESPONSE_WINDOW_MS);

    // Store timeout reference
    this.assignmentTimeouts.set(`${job.id}-${detailer.id}`, timeoutId);
  }

  /**
   * Format job data for detailer notification
   */
  formatJobForDetailer(job) {
    return {
      customerName: job.customerName || 'Customer',
      customerPhoto: job.customerPhoto || null,
      customerRating: job.customerRating || '5.0',
      vehicleYear: job.vehicle?.year || '',
      vehicleMake: job.vehicle?.make || '',
      vehicleModel: job.vehicle?.model || '',
      vehicleColor: job.vehicle?.color || '',
      serviceName: job.service || '',
      serviceDuration: this.getServiceDuration(job.service),
      date: job.scheduledDate || '',
      time: job.scheduledTime || '',
      address: job.address || '',
      location: job.location || null,
      distance: job.distance || '0',
      earnings: this.calculateDetailerEarnings(job.servicePrice || 0),
    };
  }

  /**
   * Calculate detailer earnings (80% of service price, 20% platform fee)
   */
  calculateDetailerEarnings(servicePrice) {
    return (servicePrice * 0.8).toFixed(2);
  }

  /**
   * Get service duration based on service type
   */
  getServiceDuration(serviceType) {
    const durations = {
      'Express Wash': '30 minutes',
      'Signature Detail': '1.5 hrs',
      'Full Detail': '2-3 hrs',
      'Premium Detail': '3-4 hrs',
    };
    return durations[serviceType] || '1 hr';
  }

  /**
   * Called when detailer accepts the job
   */
  async handleJobAcceptance(jobId, detailerId) {
    try {
      // Clear timeout
      const timeoutKey = `${jobId}-${detailerId}`;
      const timeoutId = this.assignmentTimeouts.get(timeoutKey);
      if (timeoutId) {
        clearTimeout(timeoutId);
        this.assignmentTimeouts.delete(timeoutKey);
      }

      // Update job status
      await this.updateJobStatus(jobId, 'accepted', detailerId);

      // Update assignment response
      await this.updateAssignmentResponse(jobId, detailerId, 'accepted');

      // Update detailer stats
      await this.updateDetailerStats(detailerId, 'accepted');

      // Notify customer
      const jobDoc = await this.db.collection('bookings').doc(jobId).get();
      const job = { id: jobDoc.id, ...jobDoc.data() };

      if (job.customerId) {
        await sendPushNotification(job.customerId, {
          type: 'DETAILER_ASSIGNED',
          jobId: jobId,
          detailerId: detailerId,
        });
      }

      logger.info(`Job ${jobId} accepted by detailer ${detailerId}`);
    } catch (error) {
      logger.error('Error handling job acceptance:', error);
      throw error;
    }
  }

  /**
   * Called when detailer declines the job
   */
  async handleJobDecline(jobId, detailerId) {
    try {
      // Clear timeout
      const timeoutKey = `${jobId}-${detailerId}`;
      const timeoutId = this.assignmentTimeouts.get(timeoutKey);
      if (timeoutId) {
        clearTimeout(timeoutId);
        this.assignmentTimeouts.delete(timeoutKey);
      }

      // Update assignment response
      await this.updateAssignmentResponse(jobId, detailerId, 'declined');

      // Update detailer stats (track decline rate)
      await this.updateDetailerStats(detailerId, 'declined');

      // Get original job and detailer queue
      const jobDoc = await this.db.collection('bookings').doc(jobId).get();
      const job = { id: jobDoc.id, ...jobDoc.data() };

      const availableDetailers = await this.getAvailableDetailers(job);
      const sortedDetailers = this.sortDetailersByPriority(availableDetailers, job);

      // Find current detailer index and move to next (exclude declined detailers)
      const declinedDetailerIds = job.assignmentAttempts
        ?.filter((a) => a.status === 'declined' || a.status === 'timeout')
        .map((a) => a.detailerId) || [];

      const availableDetailersFiltered = sortedDetailers.filter(
        (d) => !declinedDetailerIds.includes(d.id) && d.id !== detailerId
      );

      if (availableDetailersFiltered.length > 0) {
        await this.sendJobToNextDetailer(job, availableDetailersFiltered, 0);
      } else {
        // No more detailers available
        await this.updateJobStatus(jobId, 'pending', null, {
          allDetailersDeclined: true,
          lastAttemptedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }

      logger.info(`Job ${jobId} declined by detailer ${detailerId}`);
    } catch (error) {
      logger.error('Error handling job decline:', error);
      throw error;
    }
  }

  /**
   * Get available detailers based on job requirements
   */
  async getAvailableDetailers(job) {
    try {
      // Get job location (you'll need to geocode the address or store lat/lng)
      const jobLocation = job.location || await this.geocodeAddress(job.address);

      if (!jobLocation) {
        logger.warn(`Could not geocode address for job ${job.id}`);
        return [];
      }

      // Query detailers who are online
      const detailersSnapshot = await this.db
        .collection('detailers')
        .where('isOnline', '==', true)
        .get();

      const allDetailers = [];
      detailersSnapshot.forEach((doc) => {
        const detailer = { id: doc.id, ...doc.data() };
        const distance = this.calculateDistance(jobLocation, detailer.location);

        if (
          distance <= 20 && // 20 mile radius
          (detailer.currentJobCount || 0) < 3 // Max 3 concurrent jobs
        ) {
          detailer.distance = distance;
          allDetailers.push(detailer);
        }
      });

      return allDetailers;
    } catch (error) {
      logger.error('Error getting available detailers:', error);
      return [];
    }
  }

  /**
   * Geocode address to lat/lng (simplified - you should use a geocoding service)
   */
  async geocodeAddress(address) {
    // TODO: Implement geocoding using Google Maps Geocoding API or similar
    // For now, return null - you'll need to store lat/lng when creating bookings
    logger.warn('Geocoding not implemented - ensure location is stored with bookings');
    return null;
  }

  /**
   * Sort detailers by priority
   * Priority factors:
   * 1. Distance (closer is better)
   * 2. Acceptance rate (higher is better)
   * 3. Rating (higher is better)
   */
  sortDetailersByPriority(detailers, job) {
    return [...detailers].sort((a, b) => {
      // Calculate weighted score
      const distanceA = a.distance || 999;
      const distanceB = b.distance || 999;

      const scoreA =
        1 / (distanceA + 0.1) * 0.5 + // 50% weight on distance (avoid division by zero)
        (a.acceptanceRate || 0) * 0.3 + // 30% weight on acceptance rate
        ((a.rating || 0) / 5) * 0.2; // 20% weight on rating

      const scoreB =
        1 / (distanceB + 0.1) * 0.5 +
        (b.acceptanceRate || 0) * 0.3 +
        ((b.rating || 0) / 5) * 0.2;

      return scoreB - scoreA; // Highest score first
    });
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  calculateDistance(coord1, coord2) {
    if (!coord1 || !coord2 || !coord1.lat || !coord1.lng || !coord2.lat || !coord2.lng) {
      return 999; // Return large distance if coordinates are missing
    }

    const R = 3959; // Earth's radius in miles
    const dLat = this.toRad(coord2.lat - coord1.lat);
    const dLon = this.toRad(coord2.lng - coord1.lng);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(coord1.lat)) *
        Math.cos(this.toRad(coord2.lat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRad(degrees) {
    return degrees * (Math.PI / 180);
  }

  // Database update methods
  async updateJobAssignmentAttempt(jobId, attempt) {
    await this.db.collection('bookings').doc(jobId).update({
      assignmentAttempts: admin.firestore.FieldValue.arrayUnion(attempt),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  async updateAssignmentResponse(jobId, detailerId, response) {
    const jobDoc = await this.db.collection('bookings').doc(jobId).get();
    const job = jobDoc.data();

    if (job.assignmentAttempts) {
      const updatedAttempts = job.assignmentAttempts.map((attempt) => {
        if (attempt.detailerId === detailerId && attempt.status === 'pending') {
          return {
            ...attempt,
            status: response,
            respondedAt: admin.firestore.FieldValue.serverTimestamp(),
          };
        }
        return attempt;
      });

      await this.db.collection('bookings').doc(jobId).update({
        assignmentAttempts: updatedAttempts,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
  }

  async updateJobStatus(jobId, status, detailerId, additionalData = {}) {
    const updateData = {
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...additionalData,
    };

    if (detailerId) {
      updateData.detailerId = detailerId;
    }

    await this.db.collection('bookings').doc(jobId).update(updateData);
  }

  async updateDetailerStats(detailerId, action) {
    const detailerRef = this.db.collection('detailers').doc(detailerId);
    const detailerDoc = await detailerRef.get();

    if (!detailerDoc.exists) {
      logger.warn(`Detailer ${detailerId} not found`);
      return;
    }

    const detailer = detailerDoc.data();
    const stats = detailer.stats || {
      totalOffers: 0,
      totalAccepted: 0,
      totalDeclined: 0,
      totalTimeout: 0,
    };

    stats.totalOffers = (stats.totalOffers || 0) + 1;

    if (action === 'accepted') {
      stats.totalAccepted = (stats.totalAccepted || 0) + 1;
    } else if (action === 'declined') {
      stats.totalDeclined = (stats.totalDeclined || 0) + 1;
    } else if (action === 'timeout') {
      stats.totalTimeout = (stats.totalTimeout || 0) + 1;
    }

    // Calculate acceptance rate
    const acceptanceRate =
      stats.totalOffers > 0
        ? ((stats.totalAccepted / stats.totalOffers) * 100).toFixed(1)
        : 100;

    await detailerRef.update({
      stats,
      acceptanceRate: parseFloat(acceptanceRate),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
}

// Export singleton instance
module.exports = new JobAssignmentService();
