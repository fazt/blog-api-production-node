import { S3Client } from '@aws-sdk/client-s3';

// Configure DigitalOcean Spaces (S3-compatible)
const spacesClient = new S3Client({
  endpoint: process.env.DO_SPACES_ENDPOINT || 'https://nyc3.digitaloceanspaces.com',
  region: process.env.DO_SPACES_REGION || 'nyc3',
  credentials: {
    accessKeyId: process.env.DO_SPACES_KEY || '',
    secretAccessKey: process.env.DO_SPACES_SECRET || '',
  },
  forcePathStyle: false, // Configures to use subdomain/virtual calling format
});

export default spacesClient;

export const SPACES_CONFIG = {
  bucket: process.env.DO_SPACES_BUCKET || 'blog-uploads',
  cdn: process.env.DO_SPACES_CDN || '', // CDN URL if you have one configured
  acl: 'public-read', // Make files publicly accessible
};
