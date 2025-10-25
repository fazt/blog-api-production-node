import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { loggers } from './logger.js';

class EmailService {
  private transporter: Transporter | null = null;
  private isConfigured = false;

  constructor() {
    this.initialize();
  }

  private initialize() {
    // Check if email credentials are configured
    if (!process.env.BREVO_SMTP_HOST || !process.env.BREVO_SMTP_USER || !process.env.BREVO_SMTP_PASS) {
      console.warn('⚠️  Email service not configured. Emails will be logged to console.');
      return;
    }

    // Create Brevo SMTP transporter
    this.transporter = nodemailer.createTransport({
      host: process.env.BREVO_SMTP_HOST,
      port: parseInt(process.env.BREVO_SMTP_PORT || '587'),
      secure: false, // Use TLS
      auth: {
        user: process.env.BREVO_SMTP_USER,
        pass: process.env.BREVO_SMTP_PASS,
      },
    });

    this.isConfigured = true;
    console.log('✓ Email service configured with Brevo SMTP');
  }

  async sendEmail(options: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
  }): Promise<boolean> {
    try {
      if (!this.isConfigured || !this.transporter) {
        console.log('[Email Log]', {
          to: options.to,
          subject: options.subject,
          preview: options.text?.substring(0, 100),
        });
        return true; // Return true in dev mode to not break flow
      }

      await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'noreply@yourblog.com',
        to: options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });

      loggers.email.sent(options.to, options.subject);
      return true;
    } catch (error) {
      loggers.email.failed(options.to, options.subject, error as Error);
      return false;
    }
  }

  // Welcome email template
  async sendWelcomeEmail(to: string, name: string): Promise<boolean> {
    const subject = 'Welcome to Our Blog!';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Our Blog!</h1>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>Thank you for joining our blogging community! We're excited to have you here.</p>
            <p>You can now:</p>
            <ul>
              <li>Create and publish your own blog posts</li>
              <li>Comment on articles</li>
              <li>Follow your favorite authors</li>
              <li>Customize your profile</li>
            </ul>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="button">Start Exploring</a>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `Hi ${name},\n\nThank you for joining our blogging community! We're excited to have you here.\n\nYou can now create and publish your own blog posts, comment on articles, follow your favorite authors, and customize your profile.\n\nVisit: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`;

    return this.sendEmail({ to, subject, html, text });
  }

  // Password reset email template
  async sendPasswordResetEmail(to: string, name: string, resetToken: string): Promise<boolean> {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
    const subject = 'Password Reset Request';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4F46E5; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
          .warning { color: #EF4444; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset</h1>
          </div>
          <div class="content">
            <h2>Hi ${name},</h2>
            <p>You requested to reset your password. Click the button below to set a new password:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p class="warning">This link will expire in 1 hour.</p>
            <p>If you didn't request this, please ignore this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `Hi ${name},\n\nYou requested to reset your password. Visit this link to set a new password:\n\n${resetUrl}\n\nThis link will expire in 1 hour.\n\nIf you didn't request this, please ignore this email.`;

    return this.sendEmail({ to, subject, html, text });
  }

  // New comment notification
  async sendCommentNotification(to: string, authorName: string, postTitle: string, commenter: string): Promise<boolean> {
    const subject = `New comment on "${postTitle}"`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .content { padding: 20px; background: #f9f9f9; }
          .button { display: inline-block; padding: 12px 24px; background: #4F46E5; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="content">
            <h2>Hi ${authorName},</h2>
            <p><strong>${commenter}</strong> commented on your post "<strong>${postTitle}</strong>"</p>
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" class="button">View Comment</a>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `Hi ${authorName},\n\n${commenter} commented on your post "${postTitle}"\n\nVisit: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`;

    return this.sendEmail({ to, subject, html, text });
  }
}

// Singleton instance
const emailService = new EmailService();

export default emailService;
