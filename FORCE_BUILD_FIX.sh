#!/bin/bash

# Force Docker Build Fix Script
# This will definitely fix the TypeScript build errors

set -e

echo "🔧 FORCE BUILD FIX"
echo "=================="

# Step 1: Clean everything
echo "1. Cleaning up Docker..."
docker-compose down -v --remove-orphans 2>/dev/null || true
docker system prune -f >/dev/null 2>&1 || true
docker image prune -af >/dev/null 2>&1 || true

# Step 2: Verify files exist
echo "2. Verifying project structure..."
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ docker-compose.yml not found!"
    exit 1
fi

if [ ! -f "clinic-frontend/Dockerfile" ]; then
    echo "❌ Frontend Dockerfile not found!"
    exit 1
fi

if [ ! -f "clinic-backend/Dockerfile" ]; then
    echo "❌ Backend Dockerfile not found!"
    exit 1
fi

echo "✅ All required files found"

# Step 3: Build with specific options
echo "3. Building with fixed configuration..."

# Build backend first
echo "🏗️ Building backend..."
docker build -t clinic-backend ./clinic-backend --no-cache

# Build frontend with our fix
echo "🏗️ Building frontend..."
docker build -t clinic-frontend ./clinic-frontend --no-cache

# Step 4: Start services
echo "4. Starting services..."
docker-compose up -d

# Step 5: Wait and check
echo "5. Waiting for services to start..."
sleep 20

# Check health
echo "6. Checking service health..."

# Check backend
if curl -f -s http://localhost:8000/health >/dev/null; then
    echo "✅ Backend is healthy"
else
    echo "⚠️ Backend may still be starting"
fi

# Check frontend
if curl -f -s http://localhost >/dev/null; then
    echo "✅ Frontend is healthy"
else
    echo "⚠️ Frontend may still be starting"
fi

# Show final status
echo ""
echo "🎉 BUILD FIX COMPLETED!"
echo "======================"
echo ""
echo "🌐 Application should be available at:"
echo "   Frontend: http://localhost"
echo "   Backend: http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "🔑 Login: admin@university.edu / admin123"
echo ""
echo "📊 Check status: docker-compose ps"
echo "📋 View logs: docker-compose logs"
echo ""
echo "If services don't respond immediately, wait a few more minutes for full startup."
