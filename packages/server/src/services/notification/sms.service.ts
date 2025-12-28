import { logger } from '../../utils/logger';
import type { MatchedPost } from '../../types';

// D7 Networks API
const D7_API_URL = 'https://api.d7networks.com/messages/v1/send';

interface D7Response {
  request_id: string;
  status: string;
  created_at: string;
}

export async function sendSMS(
  to: string | string[],
  match: MatchedPost,
  ruleName: string
): Promise<void> {
  const apiKey = process.env.D7_API_KEY;
  const fromNumber = process.env.D7_FROM_NUMBER;

  if (!apiKey) {
    logger.warn('D7 Networks API key not configured. Skipping SMS notification.');
    return;
  }

  const recipients = Array.isArray(to) ? to : [to];

  const message = `[Reddit Alert] ${ruleName}
r/${match.subreddit}: ${match.title.substring(0, 80)}...
By: u/${match.author}
${match.postUrl}`;

  try {
    for (const recipient of recipients) {
      logger.info('Sending SMS notification', { to: recipient });

      const response = await fetch(D7_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          messages: [
            {
              channel: 'sms',
              recipients: [recipient],
              content: message,
              msg_type: 'text',
              ...(fromNumber && { originator: fromNumber }),
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`D7 API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json() as D7Response;
      logger.info('SMS notification sent', { requestId: result.request_id });
    }
  } catch (error) {
    logger.error('Failed to send SMS notification', { error });
    throw error;
  }
}

export async function testConnection(): Promise<boolean> {
  const apiKey = process.env.D7_API_KEY;

  if (!apiKey) {
    logger.warn('D7 Networks API key not configured');
    return false;
  }

  try {
    // Check API balance/status
    const response = await fetch('https://api.d7networks.com/messages/v1/balance', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (response.ok) {
      logger.info('D7 Networks connection verified');
      return true;
    }
    return false;
  } catch (error) {
    logger.error('D7 Networks connection test failed', { error });
    return false;
  }
}
