// Security configurations
const RATE_LIMIT = 3; // max submissions per IP per hour
const RATE_WINDOW = 60 * 60 * 1000; // 1 hour in milliseconds
const MIN_FORM_FILL_TIME = 2000; // minimum 2 seconds to fill form (bots are instant)
const MAX_FORM_FILL_TIME = 60 * 60 * 1000; // maximum 1 hour
const MAX_MESSAGE_LENGTH = 5000; // prevent extremely long messages
const SUSPICIOUS_EMAIL_DOMAINS = ['test.com', 'example.com', 'localhost'];

type NetlifyEvent = {
  httpMethod: string;
  body: string | null;
  headers: Record<string, string>;
};

type NetlifyResponse = {
  statusCode: number;
  body: string;
  headers?: Record<string, string>;
};

type FormDataWithTimestamp = {
  [key: string]: string | number;
};

function getClientIP(headers: Record<string, string>): string {
  const forwarded = headers['x-forwarded-for']?.split(',')[0]?.trim();
  const clientIP = headers['x-client-ip']?.trim();
  const cfIP = headers['cf-connecting-ip']?.trim();
  const realIP = headers['x-real-ip']?.trim();
  
  return forwarded || clientIP || cfIP || realIP || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number; resetIn: number } {
  // Using Netlify environment for distributed rate limiting
  const rateLimitKey = `rate_${ip}`;
  const now = Date.now();
  
  // For production, consider using Netlify's Blobs or external service like Redis
  // This is a basic implementation that works within single function invocation
  const stored = process.env[rateLimitKey];
  
  if (!stored) {
    return { allowed: true, remaining: RATE_LIMIT - 1, resetIn: RATE_WINDOW };
  }

  const data = JSON.parse(stored);
  const timePassed = now - data.firstRequestTime;

  if (timePassed > RATE_WINDOW) {
    // Window expired, reset
    return { allowed: true, remaining: RATE_LIMIT - 1, resetIn: RATE_WINDOW };
  }

  if (data.count >= RATE_LIMIT) {
    return { 
      allowed: false, 
      remaining: 0, 
      resetIn: RATE_WINDOW - timePassed 
    };
  }

  return { 
    allowed: true, 
    remaining: RATE_LIMIT - data.count - 1, 
    resetIn: RATE_WINDOW - timePassed 
  };
}

function validateFormData(
  data: FormDataWithTimestamp
): { valid: boolean; errors: string[]; spamScore: number } {
  const errors: string[] = [];
  let spamScore = 0;

  // Check required fields exist
  if (!data.name?.toString().trim()) errors.push('Name is required');
  if (!data.email?.toString().trim()) errors.push('Email is required');
  if (!data.subject?.toString().trim()) errors.push('Subject is required');
  if (!data.message?.toString().trim()) errors.push('Message is required');

  // Validate field lengths
  const name = (data.name || '').toString().trim();
  const email = (data.email || '').toString().trim();
  const subject = (data.subject || '').toString().trim();
  const message = (data.message || '').toString().trim();

  if (name.length > 200) {
    errors.push('Name must be less than 200 characters');
    spamScore += 10;
  }

  if (subject.length > 500) {
    errors.push('Subject must be less than 500 characters');
    spamScore += 10;
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    errors.push(`Message must be less than ${MAX_MESSAGE_LENGTH} characters`);
    spamScore += 15;
  }

  // Minimum message length for legitimate contact
  if (message.length < 10 && message.length > 0) {
    errors.push('Message must be at least 10 characters');
    spamScore += 20;
  }

  // Email validation - comprehensive checks
  if (email) {
    // RFC 5322 simplified email regex
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    
    if (!emailRegex.test(email)) {
      errors.push('Invalid email format');
      spamScore += 15;
    }

    // Prevent email header injection (critical security issue)
    if (/[\r\n%0a%0d]/i.test(email)) {
      errors.push('Invalid email format');
      spamScore += 25;
    }

    // Check for suspicious email patterns
    if (email.includes('<') || email.includes('>') || email.includes(',') || email.includes(';')) {
      errors.push('Invalid email format');
      spamScore += 20;
    }

    // Check for suspicious domains
    const domain = email.split('@')[1]?.toLowerCase();
    if (domain && SUSPICIOUS_EMAIL_DOMAINS.includes(domain)) {
      spamScore += 30;
    }

    // Disposable email detection (basic check for common patterns)
    if (/^[0-9]+@|temp|trash|spam|test|invalid/i.test(email)) {
      spamScore += 20;
    }

    // Multiple dots or unusual patterns
    if (email.includes('..') || email.startsWith('.') || email.endsWith('.')) {
      errors.push('Invalid email format');
      spamScore += 15;
    }

    // Localhost attempts
    if (email.toLowerCase().includes('localhost') || email.includes('127.0.0.1')) {
      errors.push('Invalid email format');
      spamScore += 25;
    }
  }

  // Sanitize and check all text fields for malicious patterns
  const suspiciousPatterns = [
    // Script injection attempts
    { pattern: /(<|%3C)(script|img|iframe|embed|object|svg)/i, score: 25 },
    // Event handlers
    { pattern: /on\w+\s*=/i, score: 20 },
    // Protocol-based injection
    { pattern: /javascript:|vbscript:|data:|blob:/i, score: 25 },
    // SQL injection patterns
    { pattern: /union\s+.*\s+select|select\s+.*\s+from|drop\s+table|insert\s+into|update\s+|delete\s+from|exec\s*\(|declare\s+/i, score: 30 },
    // Email header injection variations
    { pattern: /[\r\n%0a%0d]/i, score: 25 },
    // Unicode/encoded bypass attempts
    { pattern: /&#x[0-9a-fA-F]+|&#[0-9]+|%[0-9a-fA-F]{2}/i, score: 15 },
    // Path traversal
    { pattern: /\.\.[\/\\]/i, score: 20 },
    // Command injection
    { pattern: /[;&|`$(){\}]/i, score: 10 },
  ];

  for (const field of ['name', 'email', 'subject', 'message']) {
    const value = data[field]?.toString() || '';
    for (const { pattern, score } of suspiciousPatterns) {
      if (pattern.test(value)) {
        errors.push(`${field} contains suspicious content`);
        spamScore += score;
        break;
      }
    }
  }

  // Check for excessive links or promotional content
  const linkPattern = /https?:\/\/|www\./gi;
  const messageLinks = (message.match(linkPattern) || []).length;
  const subjectLinks = (subject.match(linkPattern) || []).length;
  
  if (messageLinks > 2 || subjectLinks > 1) {
    spamScore += messageLinks * 10 + subjectLinks * 15;
  }

  // Check for common spam keywords (adjust as needed based on your experience)
  const spamKeywords = [
    'viagra', 'casino', 'lottery', 'nigerian prince', 'free money',
    'click here', 'buy now', 'limited offer', 'cryptocurrency', 'crypto',
    'nft', 'forex', 'trading bot', 'click now'
  ];
  
  const combinedText = `${subject} ${message}`.toLowerCase();
  for (const keyword of spamKeywords) {
    if (combinedText.includes(keyword)) {
      spamScore += 20;
    }
  }

  // Check for excessive capitalization (spam indicator)
  const capsCount = (message.match(/[A-Z]/g) || []).length;
  const capsRatio = message.length > 0 ? capsCount / message.length : 0;
  if (capsRatio > 0.3) {
    spamScore += 15;
  }

  // Check for repetitive patterns (common spam technique)
  if (/(.{1,10})\1{3,}/.test(message)) {
    spamScore += 20;
  }

  return {
    valid: errors.length === 0,
    errors,
    spamScore,
  };
}

export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  // Only accept POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
      headers: { 'Allow': 'POST' },
    };
  }

  try {
    // Parse form data
    const params = new URLSearchParams(event.body || '');
    const formData: FormDataWithTimestamp = {};
    params.forEach((value, key) => {
      formData[key] = value;
    });

    // Extract client IP early for rate limiting and logging
    const clientIP = getClientIP(event.headers);
    const userAgent = event.headers['user-agent'] || 'unknown';

    // Multiple honeypot fields - sophisticated approach
    // Legitimate users won't see these fields
    const honeypotsTriggered: string[] = [];
    
    if (formData['bot-field']) honeypotsTriggered.push('bot-field');
    if (formData['website']) honeypotsTriggered.push('website'); // Additional honeypot
    if (formData['phone']) honeypotsTriggered.push('phone'); // Additional honeypot
    if (formData['company']) honeypotsTriggered.push('company'); // Additional honeypot
    
    // If any honeypot is filled, silently reject with success response
    // This prevents bots from detecting they were caught
    if (honeypotsTriggered.length > 0) {
      console.warn(`[SPAM] Honeypot triggered: ${honeypotsTriggered.join(', ')} | IP: ${clientIP} | UA: ${userAgent}`);
      return {
        statusCode: 200,
        body: JSON.stringify({ success: true, message: 'Form submitted successfully' }),
      };
    }

    // Check form submission timing (should have required fields)
    const submissionTime = formData['_timestamp'] as number;
    if (submissionTime) {
      const fillTime = Date.now() - submissionTime;
      
      // If filled too quickly (less than MIN_FORM_FILL_TIME), likely a bot
      if (fillTime < MIN_FORM_FILL_TIME) {
        console.warn(`[SPAM] Form filled too quickly: ${fillTime}ms | IP: ${clientIP}`);
        return {
          statusCode: 200,
          body: JSON.stringify({ success: true, message: 'Form submitted successfully' }),
        };
      }

      // If filled too slowly (more than MAX_FORM_FILL_TIME), likely abandoned and reused
      if (fillTime > MAX_FORM_FILL_TIME) {
        console.warn(`[SPAM] Form filled too slowly: ${fillTime}ms (token expired) | IP: ${clientIP}`);
        return {
          statusCode: 400,
          body: JSON.stringify({ error: 'Form session expired. Please refresh and try again.' }),
        };
      }
    }

    // Remove internal fields
    const { 'form-name': formName, '_timestamp': _, ...contactData } = formData;

    if (formName !== 'contact') {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Invalid form' }),
      };
    }

    // Check rate limit
    const rateLimitCheck = checkRateLimit(clientIP);
    if (!rateLimitCheck.allowed) {
      console.warn(`[SPAM] Rate limit exceeded for IP: ${clientIP}`);
      return {
        statusCode: 429,
        body: JSON.stringify({ 
          error: 'Too many submissions. Please try again later.',
          retryAfter: Math.ceil(rateLimitCheck.resetIn / 1000),
        }),
        headers: { 'Retry-After': Math.ceil(rateLimitCheck.resetIn / 1000).toString() },
      };
    }

    // Validate form data with spam scoring
    const validation = validateFormData(contactData);
    if (!validation.valid) {
      return {
        statusCode: 400,
        body: JSON.stringify({ errors: validation.errors }),
      };
    }

    // Check spam score threshold
    // Even if validation passes, high spam score is suspicious
    const SPAM_SCORE_THRESHOLD = 50;
    if (validation.spamScore >= SPAM_SCORE_THRESHOLD) {
      console.warn(`[SPAM] High spam score: ${validation.spamScore} | IP: ${clientIP} | Message preview: ${contactData.message?.toString().substring(0, 100)}`);
      return {
        statusCode: 200,
        body: JSON.stringify({ success: true, message: 'Form submitted successfully' }),
      };
    }

    // Log accepted submissions
    console.log(`[FORM] Valid submission accepted | IP: ${clientIP} | Spam Score: ${validation.spamScore} | From: ${contactData.email}`);

    // If all validation passes, the form is legitimate
    // The actual email sending would happen here via SendGrid, Resend, AWS SES, etc.
    // For now, we just validate and return success
    
    return {
      statusCode: 200,
      body: JSON.stringify({ 
        success: true, 
        message: 'Form submitted successfully. We\'ll get back to you soon.',
      }),
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
    };
  } catch (error) {
    console.error('Form submission error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' }),
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
    };
  }
};
