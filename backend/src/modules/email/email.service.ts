import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

type SendArgs = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

/**
 * Email delivery. In development (no SMTP_* env vars), every message is
 * logged to stdout so OTP / reset codes are visible in the backend logs.
 * In production, set SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM
 * — works with any SMTP relay (AWS SES, Resend, Mailgun, Postmark, Gmail, ...).
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    const port = Number(this.config.get<string>('SMTP_PORT') ?? 587);
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');
    this.from =
      this.config.get<string>('SMTP_FROM') ?? 'PipNova <no-reply@pipnova.local>';

    if (host && user && pass) {
      this.transporter = createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      this.logger.log(`SMTP configured: ${host}:${port} (from ${this.from})`);
    } else {
      this.transporter = null;
      this.logger.warn(
        'SMTP not configured — emails will be logged to stdout (dev mode). Set SMTP_HOST/USER/PASS for real delivery.',
      );
    }
  }

  async send({ to, subject, text, html }: SendArgs): Promise<void> {
    if (!this.transporter) {
      this.logger.log(
        `\n┌─── EMAIL (dev) ─────────────────────────────\n│ To:      ${to}\n│ Subject: ${subject}\n├─────────────────────────────────────────────\n${text
          .split('\n')
          .map((l) => `│ ${l}`)
          .join('\n')}\n└─────────────────────────────────────────────`,
      );
      return;
    }
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject,
        text,
        html: html ?? text.replace(/\n/g, '<br>'),
      });
    } catch (e) {
      this.logger.error(`Failed to send email to ${to}: ${(e as Error).message}`);
      throw e;
    }
  }

  async sendOtp(to: string, code: string, purpose: 'signup' | 'reset'): Promise<void> {
    const subject =
      purpose === 'signup' ? 'Confirm your PipNova email' : 'Reset your PipNova password';
    const intro =
      purpose === 'signup'
        ? "Welcome to PipNova! Use this code to finish creating your account."
        : "Use this code to reset your PipNova password. If you didn't ask for this, ignore this email.";
    const text = `${intro}\n\nYour code: ${code}\n\nThis code expires in 10 minutes.`;
    await this.send({ to, subject, text });
  }
}
