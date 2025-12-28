import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { logger } from '../../utils/logger';
import type { MatchedPost } from '../../types';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD;

    if (!user || !pass) {
      throw new Error('Gmail credentials not configured. Please set GMAIL_USER and GMAIL_APP_PASSWORD.');
    }

    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
  }

  return transporter;
}

export async function sendNotification(
  to: string | string[],
  match: MatchedPost,
  ruleName: string
): Promise<void> {
  const transport = getTransporter();
  const recipients = Array.isArray(to) ? to.join(', ') : to;

  const subject = `[Reddit Alert] New match in r/${match.subreddit}: ${match.title.substring(0, 50)}...`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #ff4500;">Reddit Alert: New Match Found</h2>

      <div style="background: #f6f7f8; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
        <p><strong>Rule:</strong> ${ruleName}</p>
        <p><strong>Subreddit:</strong> r/${match.subreddit}</p>
        <p><strong>Author:</strong> u/${match.author}</p>
        <p><strong>Matched At:</strong> ${new Date(match.matchedAt).toLocaleString()}</p>
      </div>

      <h3 style="color: #1a1a1b;">${match.title}</h3>

      <div style="background: #ffffff; border: 1px solid #edeff1; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
        <p>${match.body ? match.body.substring(0, 500) + (match.body.length > 500 ? '...' : '') : '<em>(No body text)</em>'}</p>
      </div>

      ${match.matchedKeywords.length > 0 ? `
        <p><strong>Matched Keywords:</strong> ${match.matchedKeywords.join(', ')}</p>
      ` : ''}

      ${match.aiAnalysis ? `
        <div style="background: #e8f4f8; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
          <p><strong>AI Analysis:</strong></p>
          <p>${match.aiAnalysis.reason}</p>
        </div>
      ` : ''}

      <a href="${match.postUrl}"
         style="display: inline-block; background: #ff4500; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px;">
        View on Reddit
      </a>

      <hr style="margin: 30px 0; border: none; border-top: 1px solid #edeff1;">
      <p style="color: #787c7e; font-size: 12px;">
        This notification was sent by Reddit Alert Service.
      </p>
    </div>
  `;

  const text = `
Reddit Alert: New Match Found

Rule: ${ruleName}
Subreddit: r/${match.subreddit}
Author: u/${match.author}
Title: ${match.title}

${match.body ? match.body.substring(0, 500) : '(No body text)'}

Matched Keywords: ${match.matchedKeywords.join(', ') || 'N/A'}
${match.aiAnalysis ? `AI Analysis: ${match.aiAnalysis.reason}` : ''}

View on Reddit: ${match.postUrl}
  `;

  try {
    logger.info('Sending email notification', { to: recipients, subject });

    await transport.sendMail({
      from: process.env.GMAIL_USER,
      to: recipients,
      subject,
      text,
      html,
    });

    logger.info('Email notification sent successfully');
  } catch (error) {
    logger.error('Failed to send email notification', { error });
    throw error;
  }
}

export async function testConnection(): Promise<boolean> {
  try {
    const transport = getTransporter();
    await transport.verify();
    logger.info('Email service connection verified');
    return true;
  } catch (error) {
    logger.error('Email service connection failed', { error });
    return false;
  }
}
