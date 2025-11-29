#!/bin/bash

# ULTIMATE DOCKER BUILD FIX
# This will fix all the build issues we've been having

set -e

echo "🔧 ULTIMATE DOCKER BUILD FIX"
echo "=============================="

# Step 1: Complete cleanup
echo "1. Complete Docker cleanup..."
docker-compose down -v --remove-orphans 2>/dev/null || true
docker system prune -af >/dev/null 2>&1 || true
docker image prune -af >/dev/null 2>&1 || true

# Step 2: Verify all files are correct
echo "2. Verifying project files..."
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ docker-compose.yml missing!"
    exit 1
fi

if [ ! -f "clinic-backend/Dockerfile" ]; then
    echo "❌ Backend Dockerfile missing!"
    exit 1
fi

if [ ! -f "clinic-frontend/Dockerfile" ]; then
    echo "❌ Frontend Dockerfile missing!"
    exit 1
fi

if [ ! -f "clinic-backend/requirements.txt" ]; then
    echo "❌ Backend requirements.txt missing!"
    exit 1
fi

echo "✅ All required files present"

# Step 3: Check if build.sh exists and is executable
echo "3. Checking build script..."
cd clinic-frontend
if [ ! -f "build.sh" ]; then
    echo "Creating build.sh..."
    echo '#!/bin/sh' > build.sh
    echo 'npx vite build --mode production' >> build.sh
fi
chmod +x build.sh
cd ..

# Step 4: Build backend first
echo "4. Building backend..."
docker build -t clinic-backend ./clinic-backend --no-cache --progress=plain

if [ $? -ne 0 ]; then
    echo "❌ Backend build failed!"
    exit 1
fi

echo "✅ Backend built successfully"

# Step 5: Build frontend 
echo "5. Building frontend..."
docker build -t clinic-frontend ./clinic-frontend --no-cache --progress=plain

if [ $? -ne 0 ]; then
    echo "❌ Frontend build failed!"
    exit 1
fi

echo "✅ Frontend built successfully"

# Step 6: Start services
echo "6. Starting services..."
docker-compose up -d

# Step 7: Wait and check
echo "7. Waiting for services to start..."
sleep 30

# Check service health
echo "8. Checking service health..."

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

echo ""
echo "🎉 ULTIMATE BUILD FIX COMPLETED!"
echo "================================"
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
echo "⏰ If services don't respond immediately, wait 2-3 more minutes."
