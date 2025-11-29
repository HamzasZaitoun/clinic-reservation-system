#!/bin/bash

# Quick fix for requirements.txt error
echo "🔧 FIXING REQUIREMENTS.TXT ERROR"
echo "================================="

# Step 1: Stop and clean
echo "1. Stopping and cleaning containers..."
docker-compose down -v --remove-orphans 2>/dev/null || true

# Step 2: Clean Docker cache
echo "2. Cleaning Docker cache..."
docker image prune -f >/dev/null 2>&1 || true

# Step 3: Rebuild with fixed requirements
echo "3. Rebuilding with corrected requirements.txt..."
docker-compose build --no-cache

if [ $? -eq 0 ]; then
    echo "4. Starting services..."
    docker-compose up -d
    
    echo ""
    echo "✅ FIX SUCCESSFUL!"
    echo "===================="
    echo ""
    echo "🌐 Application should be available at:"
    echo "   Frontend: http://localhost"
    echo "   Backend: http://localhost:8000"
    echo "   API Docs: http://localhost:8000/docs"
    echo ""
    echo "🔑 Login: admin@university.edu / admin123"
    echo ""
    echo "⏳ Wait 2-3 minutes for full startup if services don't respond immediately"
else
    echo "❌ Build failed. Check error messages above."
fi
