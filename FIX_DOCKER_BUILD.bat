@echo off
echo 🔧 ULTIMATE DOCKER BUILD FIX
echo ==============================

echo 1. Stopping and cleaning containers...
docker-compose down -v --remove-orphans
if errorlevel 1 echo ⚠️ Warning: docker-compose failed (containers may not exist)

echo 2. Cleaning Docker cache...
docker system prune -f
if errorlevel 1 echo ⚠️ Warning: docker system prune failed

echo 3. Building backend...
docker build -t clinic-backend ./clinic-backend --no-cache
if errorlevel 1 (
    echo ❌ Backend build failed!
    pause
    exit /b 1
)

echo 4. Building frontend...
docker build -t clinic-frontend ./clinic-frontend --no-cache
if errorlevel 1 (
    echo ❌ Frontend build failed!
    pause
    exit /b 1
)

echo 5. Starting services...
docker-compose up -d

echo 6. Waiting for services to start...
timeout /t 30 /nobreak >nul

echo 7. Checking service health...
curl -f -s http://localhost:8000/health >nul && echo ✅ Backend is healthy || echo ⚠️ Backend may still be starting
curl -f -s http://localhost >nul && echo ✅ Frontend is healthy || echo ⚠️ Frontend may still be starting

echo.
echo 🎉 BUILD FIX COMPLETED!
echo ========================
echo.
echo 🌐 Application should be available at:
echo    Frontend: http://localhost
echo    Backend: http://localhost:8000
echo    API Docs: http://localhost:8000/docs
echo.
echo 🔑 Login: admin@university.edu / admin123
echo.
echo 📊 Check status: docker-compose ps
echo 📋 View logs: docker-compose logs
echo.
echo ⏰ If services don't respond immediately, wait 2-3 more minutes.
echo.
pause
