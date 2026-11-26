class NotificationService {
  static notificationLog = [];

  static async sendBookingConfirmation({ reservation, property, guest }) {
    const notification = {
      id: `notif_${Date.now()}`,
      type: 'BOOKING_CONFIRMATION',
      recipientEmail: guest.email,
      recipientName: guest.fullName,
      subject: `TripSphere Confirmation: Booking #${reservation.bookingReference} at ${property.title}`,
      body: `Hello ${guest.fullName},\n\nYour stay at ${property.title} from ${reservation.checkIn} to ${reservation.checkOut} has been confirmed.\nTotal paid: $${reservation.finalAmount} ${reservation.currency}.\nBooking Reference: ${reservation.bookingReference}`,
      status: 'DELIVERED',
      sentAt: new Date()
    };
    this.notificationLog.push(notification);
    return notification;
  }

  static async sendCancellationNotification({ reservation, refund }) {
    const notification = {
      id: `notif_${Date.now()}`,
      type: 'BOOKING_CANCELLED',
      subject: `TripSphere Cancellation: Booking #${reservation.bookingReference}`,
      details: {
        bookingReference: reservation.bookingReference,
        cancellationFee: refund.cancellationFee,
        refundAmount: refund.amount,
        policyApplied: refund.policyApplied
      },
      status: 'DELIVERED',
      sentAt: new Date()
    };
    this.notificationLog.push(notification);
    return notification;
  }

  static getRecentNotifications() {
    return this.notificationLog;
  }
}

module.exports = NotificationService;
