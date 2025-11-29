#!/bin/bash

# Quick Fix Script for Frontend Build Error
# This fixes the "tsc: not found" error

echo "🔧 QUICK FIX: Frontend Build Error"
echo "=================================="

# Stop services
echo "1. Stopping services..."
docker-compose down -v

# Clean up Docker images
echo "2. Cleaning up Docker images..."
docker image prune -f

# Rebuild with the fixed Dockerfile
echo "3. Rebuilding with fixed configuration..."
docker-compose build --no-cache

if [ $? -eq 0 ]; then
    echo "4. Starting services..."
    docker-compose up -d
    
    echo ""
    echo "✅ FIX SUCCESSFUL!"
    echo ""
    echo "Your clinic management system should now be running at:"
    echo "🌐 Frontend: http://localhost"
    echo "🔧 Backend: http://localhost:8000"
    echo "📚 API Docs: http://localhost:8000/docs"
    echo ""
    echo "Login: admin@university.edu / admin123"
else
    echo "❌ Fix failed. Try the manual steps in FIX_BUILD_ERROR.md"
fi
