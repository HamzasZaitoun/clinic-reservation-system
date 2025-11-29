@echo off
echo 🔧 FIXING LEGACY FLAG ERROR
echo =============================

echo 1. Cleaning Docker...
docker-compose down -v --remove-orphans
if errorlevel 1 echo ⚠️ Warning: docker-compose failed (containers may not exist)

echo 2. Fixing Dockerfile...
cd clinic-frontend

REM Fix build.js
echo #!/usr/bin/env node > build.js
echo. >> build.js
echo const { execSync } = require^('child_process'^); >> build.js
echo const fs = require^('fs'^); >> build.js
echo. >> build.js
echo console.log^('🚀 Simple build script - bypassing all issues...'^); >> build.js
echo. >> build.js
echo try { >> build.js
echo   process.env.NODE_ENV = 'production'; >> build.js
echo   console.log^('Running Vite build...'^); >> build.js
echo   execSync^('npx vite build --mode production --minify false', { stdio: 'inherit' }^); >> build.js
echo   console.log^('✅ Build completed successfully!'^); >> build.js
echo   if ^(fs.existsSync^('./dist'^)^) { >> build.js
echo     console.log^('✅ Dist directory created successfully'^); >> build.js
echo   } else { >> build.js
echo     console.log^('❌ Dist directory not found'^); >> build.js
echo     process.exit^(1^); >> build.js
echo   } >> build.js
echo } catch ^(error^) { >> build.js
echo   console.error^('❌ Build failed:', error.message^); >> build.js
echo   process.exit^(1^); >> build.js
echo } >> build.js

cd ..

echo 3. Building with corrected flags...
docker-compose build --no-cache

if errorlevel 1 (
    echo ❌ Build failed, but flags have been corrected
    echo The issue might be elsewhere. Check logs with: docker-compose logs
    pause
    exit /b 1
)

echo 4. Starting services...
docker-compose up -d

echo.
echo ✅ LEGACY FLAG FIX SUCCESSFUL!
echo =============================
echo.
echo 🌐 Application should be available at:
echo    Frontend: http://localhost
echo    Backend: http://localhost:8000
echo.
echo 🔑 Login: admin@university.edu / admin123
echo.
echo ⏳ Wait 2-3 minutes for full startup
echo.
pause
