// jobAssignmentService.ts
// This handles the job assignment logic for the "Uber-style" detailer matching

import { sendPushNotification } from './notificationService';

interface Detailer {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  isOnline: boolean;
  acceptanceRate: number;
  rating: number;
  currentJobCount: number;
}

interface Job {
  id: string;
  customerId: string;
  serviceType: string;
  location: { lat: number; lng: number };
  scheduledTime: Date;
  earnings: number;
  status: 'pending' | 'assigned' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  assignedDetailerId?: string;
  assignmentAttempts: {
    detailerId: string;
    sentAt: Date;
    response?: 'accepted' | 'declined' | 'timeout';
    respondedAt?: Date;
  }[];
}

class JobAssignmentService {
  private assignmentTimeouts: Map<string, NodeJS.Timeout> = new Map();
  private readonly RESPONSE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

  /**
   * Main function to assign a job to available detailers
   * Uses a queue system - tries closest detailer first, then moves to next if declined/timeout
   */
  async assignJobToDetailer(job: Job): Promise<void> {
    try {
      // 1. Find available detailers
      const availableDetailers = await this.getAvailableDetailers(job);

      if (availableDetailers.length === 0) {
        console.log(`No detailers available for job ${job.id}`);
        // TODO: Add to queue and notify customer of delay
        return;
      }

      // 2. Sort by priority (distance, acceptance rate, rating)
      const sortedDetailers = this.sortDetailersByPriority(availableDetailers, job);

      // 3. Send to first detailer in queue
      await this.sendJobToNextDetailer(job, sortedDetailers, 0);

    } catch (error) {
      console.error('Error assigning job:', error);
      throw error;
    }
  }

  /**
   * Send job request to next detailer in queue
   */
  private async sendJobToNextDetailer(
    job: Job,
    detailerQueue: Detailer[],
    currentIndex: number
  ): Promise<void> {
    if (currentIndex >= detailerQueue.length) {
      console.log(`All detailers declined/timed out for job ${job.id}`);
      // TODO: Expand search radius or notify customer
      return;
    }

    const detailer = detailerQueue[currentIndex];

    // Record assignment attempt
    const attempt = {
      detailerId: detailer.id,
      sentAt: new Date(),
    };
    
    await this.updateJobAssignmentAttempt(job.id, attempt);

    // Send push notification to detailer
    await sendPushNotification(detailer.id, {
      type: 'NEW_JOB_REQUEST',
      jobId: job.id,
      data: job,
    });

    // Set timeout for auto-decline (5 minutes)
    const timeoutId = setTimeout(async () => {
      console.log(`Detailer ${detailer.id} timed out on job ${job.id}`);
      
      // Mark as timeout
      await this.updateAssignmentResponse(job.id, detailer.id, 'timeout');
      
      // Track decline rate for prioritization
      await this.updateDetailerStats(detailer.id, 'timeout');
      
      // Move to next detailer
      await this.sendJobToNextDetailer(job, detailerQueue, currentIndex + 1);
    }, this.RESPONSE_WINDOW_MS);

    // Store timeout reference
    this.assignmentTimeouts.set(`${job.id}-${detailer.id}`, timeoutId);
  }

  /**
   * Called when detailer accepts the job
   */
  async handleJobAcceptance(jobId: string, detailerId: string): Promise<void> {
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
      const job = await this.getJob(jobId);
      await sendPushNotification(job.customerId, {
        type: 'DETAILER_ASSIGNED',
        jobId: jobId,
        detailerId: detailerId,
      });

      console.log(`Job ${jobId} accepted by detailer ${detailerId}`);
    } catch (error) {
      console.error('Error handling job acceptance:', error);
      throw error;
    }
  }

  /**
   * Called when detailer declines the job
   */
  async handleJobDecline(jobId: string, detailerId: string): Promise<void> {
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
      const job = await this.getJob(jobId);
      const availableDetailers = await this.getAvailableDetailers(job);
      const sortedDetailers = this.sortDetailersByPriority(availableDetailers, job);

      // Find current detailer index and move to next
      const currentIndex = sortedDetailers.findIndex(d => d.id === detailerId);
      await this.sendJobToNextDetailer(job, sortedDetailers, currentIndex + 1);

      console.log(`Job ${jobId} declined by detailer ${detailerId}`);
    } catch (error) {
      console.error('Error handling job decline:', error);
      throw error;
    }
  }

  /**
   * Get available detailers based on job requirements
   */
  private async getAvailableDetailers(job: Job): Promise<Detailer[]> {
    // TODO: Replace with actual database query
    // This would query your Supabase/MongoDB for detailers who:
    // - Are online (isOnline = true)
    // - Are within service radius (e.g., 20 miles)
    // - Don't have too many active jobs
    // - Have the required service capabilities

    const allDetailers: Detailer[] = []; // Fetch from DB
    
    return allDetailers.filter(detailer => {
      const distance = this.calculateDistance(job.location, detailer.location);
      return (
        detailer.isOnline &&
        distance <= 20 && // 20 mile radius
        detailer.currentJobCount < 3 // Max 3 concurrent jobs
      );
    });
  }

  /**
   * Sort detailers by priority
   * Priority factors:
   * 1. Distance (closer is better)
   * 2. Acceptance rate (higher is better)
   * 3. Rating (higher is better)
   */
  private sortDetailersByPriority(detailers: Detailer[], job: Job): Detailer[] {
    return [...detailers].sort((a, b) => {
      // Calculate weighted score
      const distanceA = this.calculateDistance(job.location, a.location);
      const distanceB = this.calculateDistance(job.location, b.location);
      
      const scoreA = (
        (1 / distanceA) * 0.5 +           // 50% weight on distance
        a.acceptanceRate * 0.3 +           // 30% weight on acceptance rate
        (a.rating / 5) * 0.2               // 20% weight on rating
      );
      
      const scoreB = (
        (1 / distanceB) * 0.5 +
        b.acceptanceRate * 0.3 +
        (b.rating / 5) * 0.2
      );
      
      return scoreB - scoreA; // Highest score first
    });
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(
    coord1: { lat: number; lng: number },
    coord2: { lat: number; lng: number }
  ): number {
    const R = 3959; // Earth's radius in miles
    const dLat = this.toRad(coord2.lat - coord1.lat);
    const dLon = this.toRad(coord2.lng - coord1.lng);
    
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(coord1.lat)) *
      Math.cos(this.toRad(coord2.lat)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Database update methods (implement with your actual DB)
  private async updateJobAssignmentAttempt(jobId: string, attempt: any): Promise<void> {
    // TODO: Update job document in database
    console.log('Updating job assignment attempt:', jobId, attempt);
  }

  private async updateAssignmentResponse(
    jobId: string,
    detailerId: string,
    response: 'accepted' | 'declined' | 'timeout'
  ): Promise<void> {
    // TODO: Update specific assignment attempt with response
    console.log('Updating assignment response:', jobId, detailerId, response);
  }

  private async updateJobStatus(
    jobId: string,
    status: string,
    detailerId?: string
  ): Promise<void> {
    // TODO: Update job status in database
    console.log('Updating job status:', jobId, status, detailerId);
  }

  private async updateDetailerStats(
    detailerId: string,
    action: 'accepted' | 'declined' | 'timeout'
  ): Promise<void> {
    // TODO: Update detailer stats (acceptance rate, etc.)
    console.log('Updating detailer stats:', detailerId, action);
  }

  private async getJob(jobId: string): Promise<Job> {
    // TODO: Fetch job from database
    return {} as Job;
  }
}

// Export singleton instance
export const jobAssignmentService = new JobAssignmentService();

// Example usage:
/*
// When customer books a job:
const newJob = {
  id: 'JOB_123',
  customerId: 'USER_456',
  serviceType: 'signature_detail',
  location: { lat: 40.3456, lng: -111.9876 },
  scheduledTime: new Date('2026-01-18T10:00:00'),
  earnings: 96,
  status: 'pending',
  assignmentAttempts: [],
};

await jobAssignmentService.assignJobToDetailer(newJob);

// When detailer accepts:
await jobAssignmentService.handleJobAcceptance('JOB_123', 'DETAILER_789');

// When detailer declines:
await jobAssignmentService.handleJobDecline('JOB_123', 'DETAILER_789');
*/
