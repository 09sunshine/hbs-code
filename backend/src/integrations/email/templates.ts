export const emailTemplates = {
  ticketConfirmation: (data: { attendeeName: string; eventTitle: string; ticketCode: string; dateDisplay: string; venue: string }) => ({
    subject: `Your Ticket for ${data.eventTitle} — ${data.ticketCode}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;background:#091b30;color:#fbf8f3;padding:24px;} .card{background:#183f68;padding:24px;border-radius:12px;max-width:560px;margin:auto;} .badge{background:#c5a36a;color:#091b30;padding:4px 10px;border-radius:4px;font-weight:bold;} h1{color:#f4ebdd;margin-top:12px;} .code{font-family:monospace;font-size:20px;letter-spacing:2px;color:#f4d39c;margin:16px 0;}</style></head>
      <body>
        <div class="card">
          <span class="badge">HBS OFFICIAL TICKET</span>
          <h1>Welcome to ${data.eventTitle}</h1>
          <p>Dear ${data.attendeeName},</p>
          <p>Your ticket registration is confirmed. Present your digital ticket code or QR upon entry.</p>
          <div class="code">CODE: ${data.ticketCode}</div>
          <p><strong>Dates:</strong> ${data.dateDisplay}<br><strong>Venue:</strong> ${data.venue}</p>
          <p>We look forward to welcoming you.</p>
          <p>The Haitian Business Summit Team</p>
        </div>
      </body>
      </html>
    `,
  }),

  boothConfirmation: (data: { companyName: string; eventTitle: string; boothNumber: string; amountDisplay: string }) => ({
    subject: `Exhibitor Booth Confirmed — ${data.eventTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
      <body style="font-family:Arial,sans-serif;background:#091b30;color:#fbf8f3;padding:24px;">
        <div style="background:#183f68;padding:24px;border-radius:12px;max-width:560px;margin:auto;">
          <span style="background:#c5a36a;color:#091b30;padding:4px 10px;border-radius:4px;font-weight:bold;">EXHIBITOR PASS</span>
          <h1 style="color:#f4ebdd;">Booth Reservation Confirmed</h1>
          <p>Dear ${data.companyName},</p>
          <p>Your exhibition booth space <strong>${data.boothNumber}</strong> for <strong>${data.eventTitle}</strong> is confirmed.</p>
          <p><strong>Total Paid:</strong> ${data.amountDisplay}</p>
          <p>You can access your exhibitor workspace anytime to manage your company profile and products.</p>
        </div>
      </body>
      </html>
    `,
  }),

  contactAcknowledgment: (name: string) => ({
    subject: "HBS — We received your message",
    html: `
      <!DOCTYPE html>
      <html>
      <body style="font-family:Arial,sans-serif;background:#fbf8f3;color:#091b30;padding:24px;">
        <div style="max-width:540px;margin:auto;border:1px solid #e0d5c1;padding:24px;border-radius:8px;">
          <h2>Thank you for contacting HBS, ${name}.</h2>
          <p>Our partnerships and operations team has received your message and will reply within two business days.</p>
          <p>Best regards,<br>The Haitian Business Summit Team</p>
        </div>
      </body>
      </html>
    `,
  }),

  otpVerification: (data: { name: string; otp: string }) => ({
    subject: `${data.otp} is your HBS email verification code`,
    html: `
      <!DOCTYPE html>
      <html>
      <body style="font-family:Arial,sans-serif;background:#091b30;color:#fbf8f3;padding:24px;">
        <div style="background:#183f68;padding:28px;border-radius:12px;max-width:540px;margin:auto;text-align:center;">
          <span style="background:#c5a36a;color:#091b30;padding:4px 10px;border-radius:4px;font-weight:bold;font-size:12px;">HAITIAN BUSINESS SUMMIT</span>
          <h1 style="color:#f4ebdd;margin:16px 0 8px;">Verify Your Email Address</h1>
          <p style="color:#d0d8e2;font-size:15px;">Welcome to HBS, ${data.name}! Use the 6-digit verification code below to verify your account.</p>
          <div style="font-family:monospace;font-size:32px;letter-spacing:6px;font-weight:bold;color:#f4d39c;background:#0c2542;padding:16px;border-radius:8px;margin:24px 0;">
            ${data.otp}
          </div>
          <p style="color:#a0b0c2;font-size:13px;">This security code will expire in 15 minutes. If you did not create an HBS account, you can safely ignore this email.</p>
        </div>
      </body>
      </html>
    `,
  }),

  passwordResetOtp: (data: { name: string; otp: string }) => ({
    subject: `${data.otp} is your HBS password reset code`,
    html: `
      <!DOCTYPE html>
      <html>
      <body style="font-family:Arial,sans-serif;background:#091b30;color:#fbf8f3;padding:24px;">
        <div style="background:#183f68;padding:28px;border-radius:12px;max-width:540px;margin:auto;text-align:center;">
          <span style="background:#c5a36a;color:#091b30;padding:4px 10px;border-radius:4px;font-weight:bold;font-size:12px;">SECURITY NOTIFICATION</span>
          <h1 style="color:#f4ebdd;margin:16px 0 8px;">Reset Your Password</h1>
          <p style="color:#d0d8e2;font-size:15px;">Hello ${data.name}, we received a request to reset your HBS account password. Use the verification code below to proceed.</p>
          <div style="font-family:monospace;font-size:32px;letter-spacing:6px;font-weight:bold;color:#f4d39c;background:#0c2542;padding:16px;border-radius:8px;margin:24px 0;">
            ${data.otp}
          </div>
          <p style="color:#a0b0c2;font-size:13px;">This code will expire in 15 minutes. If you did not request a password reset, please contact support or ignore this notice.</p>
        </div>
      </body>
      </html>
    `,
  }),
};

