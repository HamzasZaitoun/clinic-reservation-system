from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import uvicorn
import time

from config import settings
from database import engine, AsyncSessionLocal

# Import routers
try:
    from routers import auth, admin, resources, appointments, reports
    print("SUCCESS: All routers imported successfully")
except ImportError as e:
    print(f"ERROR: Router imports failed: {e}")
    # Create dummy routers to prevent crashes
    from fastapi import APIRouter
    auth = APIRouter()
    admin = APIRouter()
    resources = APIRouter()
    appointments = APIRouter()
    reports = APIRouter()

# Arabic application info
APP_INFO = {
    "title": "University PT Clinic Management System",
    "title_ar": "University PT Clinic Management System (Arabic)",
    "description": "Complete backend API for university physical therapy clinic management",
    "description_ar": "Complete backend API for university physical therapy clinic management (Arabic)",
    "version": "1.0.0",
    "language": "Arabic/English"
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("[STARTUP] System starting...")
    print(f"[API] Endpoint: {settings.API_V1_PREFIX}")
    print(f"[PROJECT] Name: {settings.PROJECT_NAME}")
    print("SUCCESS: System started successfully!")
    
    yield
    
    # Shutdown
    print("[SHUTDOWN] System shutting down...")

# Create FastAPI application
app = FastAPI(
    title=APP_INFO["title"],
    description=APP_INFO["description"],
    version=APP_INFO["version"],
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
try:
    app.include_router(auth.router, prefix=settings.API_V1_PREFIX + "/auth", tags=["Authentication"])
    print("SUCCESS: Auth router registered")
except Exception as e:
    print(f"ERROR: Auth router failed: {e}")

try:
    app.include_router(admin.router, prefix=settings.API_V1_PREFIX + "/admin", tags=["Admin Management"])
    print("SUCCESS: Admin router registered")
except Exception as e:
    print(f"ERROR: Admin router failed: {e}")

try:
    app.include_router(resources.router, prefix=settings.API_V1_PREFIX + "/resources", tags=["Resources Management"])
    print("SUCCESS: Resources router registered")
except Exception as e:
    print(f"ERROR: Resources router failed: {e}")

try:
    app.include_router(appointments.router, prefix=settings.API_V1_PREFIX + "/appointments", tags=["Appointments Management"])
    print("SUCCESS: Appointments router registered")
except Exception as e:
    print(f"ERROR: Appointments router failed: {e}")

try:
    app.include_router(reports.router, prefix=settings.API_V1_PREFIX + "/reports", tags=["Reports & Analytics"])
    print("SUCCESS: Reports router registered")
except Exception as e:
    print(f"ERROR: Reports router failed: {e}")

# Root endpoint
@app.get("/", tags=["Root"])
async def root():
    """Root endpoint with API information"""
    return {
        "message": APP_INFO["description"],
        "version": APP_INFO["version"],
        "api_prefix": settings.API_V1_PREFIX,
        "docs_url": "/docs",
        "health_check": "/health"
    }

@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "message": "System is operating normally",
        "timestamp": "2024-01-01T00:00:00Z"
    }

# Test endpoint to verify basic functionality
@app.get("/api/test", tags=["Test"])
async def test_api():
    """Simple test endpoint"""
    return {"status": "ok", "message": "API is working"}

# Add debug endpoint to list all routes
@app.get("/debug/routes", tags=["Debug"])
async def debug_routes():
    """Debug endpoint to check registered routes"""
    routes = []
    for route in app.routes:
        if hasattr(route, 'path') and hasattr(route, 'methods'):
            routes.append({
                "path": route.path,
                "methods": list(route.methods),
                "name": getattr(route, 'name', 'unknown')
            })
    
    return {
        "total_routes": len(routes),
        "routes": routes
    }

# Global exception handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": exc.detail,
            "status_code": exc.status_code
        }
    )

@app.exception_handler(500)
async def internal_server_error_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Internal server error",
            "status_code": 500
        }
    )

@app.exception_handler(404)
async def not_found_handler(request, exc):
    return JSONResponse(
        status_code=404,
        content={
            "success": False,
            "message": "Page not found",
            "status_code": 404
        }
    )

# Middleware for request logging
@app.middleware("http")
async def log_requests(request, call_next):
    """Log all incoming requests"""
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    print(f"[REQUEST] {request.method} {request.url.path} - {response.status_code} - {process_time:.3f}s")
    
    response.headers["X-Process-Time"] = str(process_time)
    return response

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
