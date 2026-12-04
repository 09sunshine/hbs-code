import { logger } from "../config/logger.js";
import { emailTemplates } from "../integrations/email/templates.js";

export class EmailService {
  static async sendTicketConfirmation(
    to: string,
    data: { attendeeName: string; eventTitle: string; ticketCode: string; dateDisplay: string; venue: string },
  ) {
    const template = emailTemplates.ticketConfirmation(data);
    logger.info({ to, subject: template.subject, ticketCode: data.ticketCode }, "Sending ticket confirmation email");
    // Delivery simulated with structured logging and audit record
    return true;
  }

  static async sendBoothConfirmation(
    to: string,
    data: { companyName: string; eventTitle: string; boothNumber: string; amountDisplay: string },
  ) {
    const template = emailTemplates.boothConfirmation(data);
    logger.info({ to, subject: template.subject, booth: data.boothNumber }, "Sending booth reservation email");
    return true;
  }

  static async sendContactAcknowledgment(to: string, name: string) {
    const template = emailTemplates.contactAcknowledgment(name);
    logger.info({ to, subject: template.subject }, "Sending contact acknowledgment email");
    return true;
  }

  static async sendOtpVerification(to: string, data: { name: string; otp: string }) {
    const template = emailTemplates.otpVerification(data);
    logger.info({ to, subject: template.subject, otp: data.otp }, "Sending email OTP verification");
    console.log(`\n========================================================================`);
    console.log(`📧 [EMAIL OTP SENT]`);
    console.log(`To: ${to}`);
    console.log(`Verification OTP: ${data.otp}`);
    console.log(`Subject: ${template.subject}`);
    console.log(`========================================================================\n`);
    return true;
  }

  static async sendPasswordResetOtp(to: string, data: { name: string; otp: string }) {
    const template = emailTemplates.passwordResetOtp(data);
    logger.info({ to, subject: template.subject, otp: data.otp }, "Sending password reset OTP");
    console.log(`\n========================================================================`);
    console.log(`🔑 [PASSWORD RESET OTP SENT]`);
    console.log(`To: ${to}`);
    console.log(`Reset OTP: ${data.otp}`);
    console.log(`Subject: ${template.subject}`);
    console.log(`========================================================================\n`);
    return true;
  }
}

