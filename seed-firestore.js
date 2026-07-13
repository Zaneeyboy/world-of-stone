#!/usr/bin/env node
/**
 * Seed script for World of Stone Firebase Firestore
 * Uses Firestore REST API instead of Admin SDK
 *
 * Run with: node seed-firestore.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '.env.local') });
const https = require('https');

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID;
const PRIVATE_KEY = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
const CLIENT_EMAIL = process.env.FIREBASE_CLIENT_EMAIL;

console.log('Loaded env vars:', { PROJECT_ID: !!PROJECT_ID, PRIVATE_KEY: !!PRIVATE_KEY, CLIENT_EMAIL: !!CLIENT_EMAIL });

// Sample products to seed
const sampleProducts = [
  {
    name: 'Premium Black Granite',
    slug: 'premium-black-granite',
    description: 'High-quality black granite with gold flecks',
    materialType: 'granite',
    color: 'Black',
    colorTags: ['Black', 'Charcoal'],
    pricePerSqFt: 850,
    pricePerSheet: 12750,
    featured: true,
    visibility: 'public',
    categories: ['kitchen-tops', 'flooring'],
    useCases: ['kitchen', 'flooring'],
    availability: 'in_stock',
    viewCount: 0,
    inquiryCount: 0,
    rankOrder: 1,
    images: ['https://images.unsplash.com/photo-1552321554-5fefe8c9ef14'],
  },
  {
    name: 'Elegant White Marble',
    slug: 'elegant-white-marble',
    description: 'Pure white marble perfect for luxury installations',
    materialType: 'marble',
    color: 'White',
    colorTags: ['White', 'Cream'],
    pricePerSqFt: 1200,
    pricePerSheet: 18000,
    featured: true,
    visibility: 'public',
    categories: ['kitchen-tops', 'bathroom'],
    useCases: ['kitchen', 'bathroom'],
    availability: 'in_stock',
    viewCount: 0,
    inquiryCount: 0,
    rankOrder: 2,
    images: ['https://images.unsplash.com/photo-1598300042247-d088f8ab3a91'],
  },
  {
    name: 'Modern Gray Quartz',
    slug: 'modern-gray-quartz',
    description: 'Engineered quartz with modern gray finish',
    materialType: 'quartz',
    color: 'Gray',
    colorTags: ['Gray', 'Charcoal'],
    pricePerSqFt: 650,
    pricePerSheet: 9750,
    featured: true,
    visibility: 'public',
    categories: ['kitchen-tops', 'flooring'],
    useCases: ['kitchen', 'flooring'],
    availability: 'in_stock',
    viewCount: 0,
    inquiryCount: 0,
    rankOrder: 3,
    images: ['https://images.unsplash.com/photo-1565211267498-175c2f1f1d1e'],
  },
  {
    name: 'Warm Travertine Tiles',
    slug: 'warm-travertine-tiles',
    description: 'Beautiful travertine tiles with natural warmth',
    materialType: 'travertine',
    color: 'Beige',
    colorTags: ['Beige', 'Tan'],
    pricePerSqFt: 480,
    pricePerSheet: 7200,
    featured: false,
    visibility: 'public',
    categories: ['flooring', 'outdoor'],
    useCases: ['flooring', 'patio'],
    availability: 'in_stock',
    viewCount: 0,
    inquiryCount: 0,
    rankOrder: 4,
    images: ['https://images.unsplash.com/photo-1603666528603-8e0e33b20a15'],
  },
];

async function seedProducts() {
  try {
    console.log('🌱 Starting Firestore seed...\n');
    console.log('Getting Firebase access token...');

    const accessToken = await getAccessToken();
    console.log('✅ Got access token\n');

    console.log('Seeding products...\n');
    let count = 0;

    for (const product of sampleProducts) {
      try {
        await addProduct(accessToken, product);
        count++;
        console.log(`✅ Added: ${product.name}`);
      } catch (err) {
        console.error(`❌ Failed to add ${product.name}:`, err.message);
      }
    }

    console.log(`\n✨ Successfully seeded ${count} products!\n`);
    console.log('Next steps:');
    console.log('1. Create admin user at: https://console.firebase.google.com/project/ians-granite/authentication/users');
    console.log('   Email: admin@worldofstone.test');
    console.log('   Password: WorldOfStone#2026Test\n');
    console.log('2. Test at http://localhost:3000/admin/login\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding products:', error);
    process.exit(1);
  }
}

// Get Firebase auth token
async function getAccessToken() {
  const crypto = require('crypto');

  if (!PRIVATE_KEY || !CLIENT_EMAIL || !PROJECT_ID) {
    throw new Error(`Missing Firebase credentials: PRIVATE_KEY=${!!PRIVATE_KEY}, CLIENT_EMAIL=${!!CLIENT_EMAIL}, PROJECT_ID=${!!PROJECT_ID}`);
  }

  const header = {
    alg: 'RS256',
    typ: 'JWT',
  };

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: CLIENT_EMAIL,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };

  const headerEncoded = Buffer.from(JSON.stringify(header)).toString('base64url');
  const payloadEncoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const message = `${headerEncoded}.${payloadEncoded}`;

  const signature = crypto.createSign('RSA-SHA256').update(message).sign(PRIVATE_KEY, 'base64');

  const jwt = `${message}.${Buffer.from(signature, 'base64').toString('base64url')}`;

  return new Promise((resolve, reject) => {
    const postData = `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`;

    const options = {
      hostname: 'oauth2.googleapis.com',
      port: 443,
      path: '/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve(response.access_token);
        } catch (err) {
          reject(new Error(`Failed to parse token response: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// Add document to Firestore
async function addProduct(accessToken, product) {
  const now = new Date().toISOString();
  const fields = {};

  for (const [key, value] of Object.entries(product)) {
    if (Array.isArray(value)) {
      // Handle arrays
      fields[key] = {
        arrayValue: {
          values: value.map((item) => {
            if (typeof item === 'string') {
              return { stringValue: item };
            } else if (typeof item === 'number') {
              return { integerValue: item };
            } else if (typeof item === 'boolean') {
              return { booleanValue: item };
            }
            return { stringValue: String(item) };
          }),
        },
      };
    } else if (typeof value === 'string') {
      fields[key] = { stringValue: value };
    } else if (typeof value === 'number') {
      fields[key] = { integerValue: value };
    } else if (typeof value === 'boolean') {
      fields[key] = { booleanValue: value };
    } else {
      fields[key] = { stringValue: String(value) };
    }
  }

  fields.createdAt = { timestampValue: now };
  fields.updatedAt = { timestampValue: now };

  const docData = { fields };

  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(docData);

    const options = {
      hostname: 'firestore.googleapis.com',
      port: 443,
      path: `/v1/projects/${PROJECT_ID}/databases/(default)/documents/products`,
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(true);
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

// Run the seed
seedProducts();
