/**
 * Diagnostic script to check upload directory configuration and permissions
 * Run with: npx ts-node src/scripts/check-upload-dir.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { config } from 'dotenv';

// Load environment variables
config();

const uploadDir = process.env.UPLOAD_DIR || './uploads';
const resolvedPath = path.resolve(uploadDir);

console.log('=== Upload Directory Diagnostic ===\n');
console.log('UPLOAD_DIR env var:', process.env.UPLOAD_DIR);
console.log('Resolved path:', resolvedPath);
console.log('Current working directory:', process.cwd());
console.log('\n=== Checking Directory ===\n');

try {
  // Check if directory exists
  if (fs.existsSync(resolvedPath)) {
    console.log('✅ Directory exists');
    
    // Check permissions
    fs.accessSync(resolvedPath, fs.constants.R_OK | fs.constants.W_OK);
    console.log('✅ Directory is readable and writable');
    
    // List contents
    const files = fs.readdirSync(resolvedPath);
    console.log(`✅ Contains ${files.length} items:`, files.slice(0, 5));
    
    // Check customer-photos subdirectory
    const customerPhotosPath = path.join(resolvedPath, 'customer-photos');
    if (fs.existsSync(customerPhotosPath)) {
      const photos = fs.readdirSync(customerPhotosPath);
      console.log(`✅ customer-photos exists with ${photos.length} files`);
    } else {
      console.log('⚠️  customer-photos subdirectory does not exist');
    }
  } else {
    console.log('❌ Directory does not exist');
    console.log('Attempting to create...');
    fs.mkdirSync(resolvedPath, { recursive: true });
    console.log('✅ Directory created successfully');
  }
  
  // Try writing a test file
  const testFile = path.join(resolvedPath, 'test-write.txt');
  fs.writeFileSync(testFile, 'test');
  fs.unlinkSync(testFile);
  console.log('✅ Write test successful');
  
} catch (error) {
  console.error('❌ Error:', (error as Error).message);
  process.exit(1);
}

console.log('\n✅ All checks passed!');
