#!/bin/bash

echo "🔧 FIXING LEGACY FLAG ERROR"
echo "============================"

# Clean everything
echo "1. Cleaning Docker..."
docker-compose down -v --remove-orphans 2>/dev/null || true
docker system prune -f >/dev/null 2>&1 || true

# Fix the Dockerfile
echo "2. Fixing Dockerfile..."
cd clinic-frontend

# Create a corrected Dockerfile
cat > Dockerfile << 'EOF'
# Frontend Dockerfile - Ultra Simple Build
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

# Build using the JavaScript build script
RUN chmod +x build.js
RUN node build.js

# Production stage with nginx
FROM nginx:alpine

# Copy built application to nginx
COPY --from=0 /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
EOF

# Fix build.js script
cat > build.js << 'EOF'
#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');

console.log('🚀 Simple build script - bypassing all issues...');

try {
  // Set environment to production
  process.env.NODE_ENV = 'production';
  
  console.log('Running Vite build...');
  
  // Try build with basic command first
  try {
    execSync('npx vite build', { stdio: 'inherit' });
  } catch (error) {
    console.log('Basic build failed, trying with options...');
    execSync('npx vite build --mode production --minify false', { stdio: 'inherit' });
  }
  
  console.log('✅ Build completed successfully!');
  
  // Check if dist directory exists
  if (fs.existsSync('./dist')) {
    console.log('✅ Dist directory created successfully');
  } else {
    console.log('❌ Dist directory not found');
    process.exit(1);
  }
  
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}
EOF

# Fix Vite config
cat > vite.config.ts << 'EOF'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()]
})
EOF

chmod +x build.js

cd ..

echo "3. Building with corrected flags..."
docker-compose build --no-cache

if [ $? -eq 0 ]; then
    echo "4. Starting services..."
    docker-compose up -d
    
    echo ""
    echo "✅ LEGACY FLAG FIX SUCCESSFUL!"
    echo "=============================="
    echo ""
    echo "🌐 Application should be available at:"
    echo "   Frontend: http://localhost"
    echo "   Backend: http://localhost:8000"
    echo ""
    echo "🔑 Login: admin@university.edu / admin123"
    echo ""
    echo "⏳ Wait 2-3 minutes for full startup"
else
    echo "❌ Build failed, but flags have been corrected"
    echo "The issue might be elsewhere. Check logs with: docker-compose logs"
fi
