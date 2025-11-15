const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  // For development, use console logging (Ethereal Email for testing)
  // For production, replace with your actual email service (Gmail, SendGrid, etc.)

  if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    // Production configuration
    return nodemailer.createTransporter({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  } else {
    // Development: Log emails to console
    console.log('⚠️ Email service running in development mode - emails will be logged to console');
    return {
      sendMail: async (mailOptions) => {
        console.log('\n📧 EMAIL SENT (Development Mode)');
        console.log('═══════════════════════════════════════');
        console.log('From:', mailOptions.from);
        console.log('To:', mailOptions.to);
        console.log('Subject:', mailOptions.subject);
        console.log('───────────────────────────────────────');
        console.log(mailOptions.text);
        console.log('═══════════════════════════════════════\n');
        return { messageId: 'dev-' + Date.now() };
      }
    };
  }
};

const transporter = createTransporter();

// Email templates
const emailTemplates = {
  // New booking notification to HOST
  newBookingHost: (booking, vehicle) => ({
    subject: `🎉 New Booking Request for ${vehicle.title}`,
    text: `
Hello ${booking.hostId.name},

You have received a new booking request for your ${vehicle.title}!

📅 BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Duration: ${booking.numberOfDays} ${booking.numberOfDays === 1 ? 'day' : 'days'}
• Total: $${booking.finalTotal.toFixed(2)}

👤 GUEST INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Name: ${booking.guestDetails.name}
• Email: ${booking.guestDetails.email}
• Phone: ${booking.guestDetails.phone || 'Not provided'}
• Number of Guests: ${booking.guestDetails.numberOfGuests}

${booking.specialRequests ? `📝 SPECIAL REQUESTS:\n${booking.specialRequests}\n` : ''}

⚡ ACTION REQUIRED:
Please review and approve/decline this booking request in your dashboard.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Best regards,
The DROOBEE Team
    `,
  }),

  // New booking confirmation to RENTER
  newBookingRenter: (booking, vehicle) => ({
    subject: `✅ Booking Request Sent for ${vehicle.title}`,
    text: `
Hello ${booking.guestDetails.name},

Your booking request has been successfully submitted!

📅 BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Vehicle: ${vehicle.title}
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Duration: ${booking.numberOfDays} ${booking.numberOfDays === 1 ? 'day' : 'days'}

💰 PRICING BREAKDOWN:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Rental ($${booking.pricePerDay}/day × ${booking.numberOfDays}): $${booking.totalPrice.toFixed(2)}
• Service Fee: $${booking.serviceFee.toFixed(2)}
• Total: $${booking.finalTotal.toFixed(2)}

⏳ NEXT STEPS:
The host will review your request and respond shortly. You'll receive an email once they approve or decline your booking.

📧 CONTACT:
Host: ${booking.hostId.name}
Email: ${booking.hostId.email}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Happy adventures!
The DROOBEE Team
    `,
  }),

  // Booking approved notification to RENTER
  bookingApproved: (booking, vehicle) => ({
    subject: `🎊 Your Booking is Approved! - ${vehicle.title}`,
    text: `
Hello ${booking.guestDetails.name},

Great news! Your booking has been APPROVED by the host!

🎉 YOUR TRIP IS CONFIRMED:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Vehicle: ${vehicle.title}
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Duration: ${booking.numberOfDays} ${booking.numberOfDays === 1 ? 'day' : 'days'}
• Total: $${booking.finalTotal.toFixed(2)}

📞 HOST CONTACT INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Name: ${booking.hostId.name}
• Email: ${booking.hostId.email}
• Phone: ${booking.hostId.phone || 'Available in dashboard'}

📍 NEXT STEPS:
1. Complete payment for your booking
2. Contact the host to arrange pick-up details
3. Review the vehicle details and requirements
4. Pack your bags and get ready for adventure!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Have an amazing trip!
The DROOBEE Team
    `,
  }),

  // Booking declined notification to RENTER
  bookingDeclined: (booking, vehicle) => ({
    subject: `📋 Booking Update - ${vehicle.title}`,
    text: `
Hello ${booking.guestDetails.name},

We're sorry, but your booking request has been declined by the host.

📅 BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Vehicle: ${vehicle.title}
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}

🔍 WHAT'S NEXT?
Don't worry! There are many other amazing RVs and campers available on DROOBEE:
• Browse similar vehicles in your area
• Try different dates for this vehicle
• Contact the host directly for alternative options

We're here to help you find the perfect adventure vehicle!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Keep exploring,
The DROOBEE Team
    `,
  }),

  // Booking approved notification to HOST
  bookingApprovedHost: (booking, vehicle) => ({
    subject: `✅ Booking Approved for ${vehicle.title}`,
    text: `
Hello ${booking.hostId.name},

A booking for your vehicle has been approved!

🎉 BOOKING CONFIRMED:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Vehicle: ${vehicle.title}
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Duration: ${booking.numberOfDays} ${booking.numberOfDays === 1 ? 'day' : 'days'}
• Payout: $${(booking.finalTotal - booking.serviceFee).toFixed(2)}

👤 GUEST INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Name: ${booking.guestDetails.name}
• Email: ${booking.guestDetails.email}
• Phone: ${booking.guestDetails.phone || 'Available in dashboard'}

📍 NEXT STEPS:
1. Contact the guest to arrange pick-up details
2. Prepare your vehicle for the trip
3. Review your upcoming bookings in the dashboard

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Happy hosting!
The DROOBEE Team
    `,
  }),
};

// Send email functions
const sendEmail = async (to, subject, text) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'DROOBEE <noreply@droobee.com>',
      to,
      subject,
      text,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email error:', error);
    return { success: false, error: error.message };
  }
};

// Specific booking email functions
const sendNewBookingEmails = async (booking, vehicle) => {
  const hostEmail = emailTemplates.newBookingHost(booking, vehicle);
  const renterEmail = emailTemplates.newBookingRenter(booking, vehicle);

  // Send to host
  await sendEmail(
    booking.hostId.email,
    hostEmail.subject,
    hostEmail.text
  );

  // Send to renter
  await sendEmail(
    booking.guestDetails.email,
    renterEmail.subject,
    renterEmail.text
  );
};

const sendBookingApprovedEmail = async (booking, vehicle) => {
  const email = emailTemplates.bookingApproved(booking, vehicle);
  await sendEmail(
    booking.guestDetails.email,
    email.subject,
    email.text
  );
};

const sendBookingApprovedEmailToHost = async (booking, vehicle) => {
  const email = emailTemplates.bookingApprovedHost(booking, vehicle);
  await sendEmail(
    booking.hostId.email,
    email.subject,
    email.text
  );
};

const sendBookingDeclinedEmail = async (booking, vehicle) => {
  const email = emailTemplates.bookingDeclined(booking, vehicle);
  await sendEmail(
    booking.guestDetails.email,
    email.subject,
    email.text
  );
};

// Host approval email templates
const sendAdminHostRequestEmail = async (user) => {
  const ADMIN_EMAIL = 'abdulazizalbadi91@gmail.com';

  const text = `
Hello Admin,

A new host application has been submitted and is waiting for your review.

👤 HOST DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Name: ${user.name}
• Email: ${user.email}
• Phone: ${user.hostProfile.phone || 'Not provided'}
• Bio: ${user.hostProfile.bio || 'Not provided'}
• Applied: ${new Date(user.hostProfile.requestedAt || Date.now()).toLocaleString()}

📍 ADDRESS:
${user.hostProfile.address ? `
• ${user.hostProfile.address.street || ''}
• ${user.hostProfile.address.city || ''}, ${user.hostProfile.address.state || ''} ${user.hostProfile.address.zipCode || ''}
• ${user.hostProfile.address.country || ''}
` : 'Not provided'}

⚡ ACTION REQUIRED:
Please log in to the admin dashboard to review and approve/reject this host application.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DROOBEE Admin System
  `;

  await sendEmail(
    ADMIN_EMAIL,
    `🏕️ New Host Application - ${user.name}`,
    text
  );
};

const sendHostApprovedEmail = async (user) => {
  const text = `
Hello ${user.name},

Congratulations! 🎉 Your host application has been APPROVED!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You can now:
✅ List your RVs and campers on DROOBEE
✅ Set your own pricing and availability
✅ Accept booking requests from renters
✅ Start earning money from your vehicles!

🚀 NEXT STEPS:
1. Log in to your account
2. Go to "Become a Host" section
3. Add your first vehicle listing
4. Set your availability calendar
5. Start receiving booking requests!

📖 HOST RESOURCES:
• Host guidelines and best practices
• Insurance and safety information
• Tips for pricing your vehicle
• Customer service support

We're excited to have you as part of the DROOBEE hosting community!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Happy hosting!
The DROOBEE Team
  `;

  await sendEmail(
    user.email,
    '🎊 Your Host Application is Approved!',
    text
  );
};

const sendHostRejectedEmail = async (user, reason) => {
  const text = `
Hello ${user.name},

Thank you for your interest in becoming a host on DROOBEE.

Unfortunately, we are unable to approve your host application at this time.

${reason ? `
📋 REASON:
${reason}
` : ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔄 WHAT'S NEXT?
If you believe this decision was made in error or if you'd like to address the concerns, please feel free to:
• Reply to this email with additional information
• Contact our support team
• Resubmit your application after addressing the feedback

We appreciate your understanding and interest in DROOBEE.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Best regards,
The DROOBEE Team
  `;

  await sendEmail(
    user.email,
    '📋 Update on Your Host Application',
    text
  );
};

// New payment-based booking confirmation emails
const sendBookingConfirmationToRenter = async (booking) => {
  const text = `
Hello ${booking.guestName},

Your booking payment has been confirmed! 🎉

📅 BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Vehicle: ${booking.vehicle.title}
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Number of Guests: ${booking.numberOfGuests}

💰 PAYMENT CONFIRMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Rental: $${booking.totalPrice.toFixed(2)}
• Service Fee: $${booking.serviceFee.toFixed(2)}
• Total Paid: $${booking.finalTotal.toFixed(2)}
• Payment Status: ✅ CONFIRMED

⏳ NEXT STEPS:
Your booking request is now awaiting host approval. You'll receive another email once the host reviews your request.

📧 HOST CONTACT:
• Name: ${booking.host.name}
• Email: ${booking.host.email}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Happy adventures!
The DROOBEE Team
  `;

  await sendEmail(
    booking.guestEmail,
    `✅ Payment Confirmed - ${booking.vehicle.title}`,
    text
  );
};

const sendNewBookingNotificationToHost = async (booking) => {
  const text = `
Hello ${booking.host.name},

You have received a new PAID booking request for your ${booking.vehicle.title}! 🎉

📅 BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Number of Guests: ${booking.numberOfGuests}

👤 GUEST INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Name: ${booking.guestName}
• Email: ${booking.guestEmail}
• Phone: ${booking.guestPhone || 'Not provided'}

${booking.specialRequests ? `📝 SPECIAL REQUESTS:\n${booking.specialRequests}\n` : ''}

💰 EARNINGS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Total: $${booking.finalTotal.toFixed(2)}
• Payment Status: ✅ PAID

⚡ ACTION REQUIRED:
Please review and approve/decline this booking request in your dashboard.
Payment has already been secured, so you can approve with confidence!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Best regards,
The DROOBEE Team
  `;

  await sendEmail(
    booking.host.email,
    `🎉 New Paid Booking Request - ${booking.vehicle.title}`,
    text
  );
};

const sendRefundConfirmation = async (booking) => {
  const text = `
Hello ${booking.guestName || 'Guest'},

Your booking has been cancelled and a refund has been issued. 💰

📅 BOOKING DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Vehicle: ${booking.vehicle ? booking.vehicle.title : 'N/A'}
• Check-in: ${new Date(booking.startDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
• Check-out: ${new Date(booking.endDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}

💰 REFUND DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Refund Amount: $${booking.finalTotal.toFixed(2)}
• Status: ✅ PROCESSED

⏱️ TIMELINE:
The refund has been processed and should appear in your account within 5-10 business days, depending on your bank or card issuer.

If you have any questions or concerns, please don't hesitate to contact us.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Thank you for using DROOBEE!
The DROOBEE Team
  `;

  await sendEmail(
    booking.guestEmail || booking.renter?.email,
    '💰 Refund Confirmation',
    text
  );
};

module.exports = {
  sendEmail,
  sendNewBookingEmails,
  sendBookingApprovedEmail,
  sendBookingApprovedEmailToHost,
  sendBookingDeclinedEmail,
  sendAdminHostRequestEmail,
  sendHostApprovedEmail,
  sendHostRejectedEmail,
  sendBookingConfirmationToRenter,
  sendNewBookingNotificationToHost,
  sendRefundConfirmation,
};
