# Clinic Management System - Docker Deployment

A complete clinic management system with FastAPI backend and React frontend, ready for Docker containerization.

## 🏗️ Architecture

- **Backend**: FastAPI + PostgreSQL + SQLAlchemy (Async)
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Database**: PostgreSQL 15
- **Cache**: Redis (Optional)
- **Reverse Proxy**: Nginx

## 🚀 Quick Start

### Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+

### 1. Clone and Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd clinic

# Copy environment file
cp env.example .env

# Edit environment variables (IMPORTANT!)
nano .env
```

### 2. Environment Configuration

Edit the `.env` file with your settings:

```bash
# Change these in production!
SECRET_KEY=your-super-secret-key-change-in-production-min-32-chars
POSTGRES_PASSWORD=your-secure-database-password

# Update other settings as needed
DEBUG=false
ENVIRONMENT=production
```

### 3. Build and Run

```bash
# Build and start all services
docker-compose up --build

# Or run in background
docker-compose up --build -d
```

### 4. Access the Application

- **Frontend**: http://localhost
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Database**: localhost:5432

## 📋 Default Credentials

### Admin Account
- **Email**: admin@university.edu
- **Password**: admin123

> ⚠️ **Important**: Change these credentials in production!

## 🔧 Services

### Backend Service (clinic-backend)
- **Port**: 8000
- **Health Check**: /health
- **API Docs**: /docs
- **Environment**: Production-ready with proper logging

### Frontend Service (clinic-frontend)
- **Port**: 80 (HTTP)
- **Health Check**: /
- **Features**: Static files, API proxy, compression

### Database Service (postgres)
- **Port**: 5432
- **Database**: clinic_db
- **User**: clinic
- **Data Persistence**: Volume `postgres_data`

### Redis Service (redis)
- **Port**: 6379
- **Purpose**: Caching and sessions
- **Data Persistence**: Volume `redis_data`

## 📁 Project Structure

```
clinic/
├── clinic-backend/          # FastAPI Backend
│   ├── Dockerfile          # Backend container config
│   ├── .dockerignore       # Backend ignore patterns
│   ├── requirements.txt    # Python dependencies
│   ├── main.py            # FastAPI application
│   ├── database.py        # Database configuration
│   ├── models.py          # SQLAlchemy models
│   ├── schemas.py         # Pydantic schemas
│   ├── config.py          # Application settings
│   └── routers/           # API route modules
│       ├── auth.py        # Authentication
│       ├── appointments.py # Appointments
│       ├── doctors.py     # Doctors management
│       ├── rooms.py       # Rooms management
│       ├── staff.py       # Staff management
│       └── reports.py     # Reports and analytics
│
├── clinic-frontend/        # React Frontend
│   ├── Dockerfile         # Frontend container config
│   ├── .dockerignore      # Frontend ignore patterns
│   ├── nginx.conf         # Nginx configuration
│   ├── package.json       # Node dependencies
│   ├── vite.config.ts     # Vite configuration
│   ├── tailwind.config.js # Tailwind CSS config
│   ├── tsconfig.json      # TypeScript config
│   └── src/               # Source code
│       ├── components/    # Reusable components
│       ├── pages/         # Application pages
│       ├── services/      # API services
│       ├── utils/         # Utility functions
│       └── types/         # TypeScript types
│
├── docker-compose.yml     # Docker orchestration
└── env.example           # Environment template
```

## 🛠️ Development

### Backend Development

```bash
# Enter backend container
docker-compose exec backend bash

# Install new dependencies
pip install package_name

# Run database migrations
alembic upgrade head

# Check logs
docker-compose logs -f backend
```

### Frontend Development

```bash
# Enter frontend container
docker-compose exec frontend sh

# Install new dependencies
npm install package_name

# Build for production
npm run build

# Check logs
docker-compose logs -f frontend
```

### Database Operations

```bash
# Connect to database
docker-compose exec postgres psql -U clinic -d clinic_db

# Backup database
docker-compose exec postgres pg_dump -U clinic clinic_db > backup.sql

# Restore database
docker-compose exec -T postgres psql -U clinic clinic_db < backup.sql
```

## 🔄 Management Commands

### Start Services
```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d backend
```

### Stop Services
```bash
# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

### Update Services
```bash
# Rebuild and restart services
docker-compose up --build -d

# Pull latest images
docker-compose pull
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

## 🔒 Security Considerations

### Production Checklist

- [ ] Change default admin credentials
- [ ] Update SECRET_KEY with a strong 32+ character key
- [ ] Change database password
- [ ] Enable HTTPS (add SSL certificates)
- [ ] Configure firewall rules
- [ ] Set up regular database backups
- [ ] Enable monitoring and logging
- [ ] Update CORS origins for production domains
- [ ] Remove DEBUG mode
- [ ] Set up proper SSL certificates

### SSL/HTTPS Setup

For production HTTPS, update the frontend nginx.conf and docker-compose.yml:

```yaml
# In docker-compose.yml
frontend:
  ports:
    - "443:443"
    - "80:80"
  volumes:
    - ./ssl:/etc/nginx/ssl:ro
```

## 📊 Monitoring

### Health Checks

All services include health checks:

- **Backend**: http://localhost:8000/health
- **Frontend**: http://localhost
- **Database**: `docker-compose exec postgres pg_isready`
- **Redis**: `docker-compose exec redis redis-cli ping`

### Logs

View application logs:

```bash
# Application logs
docker-compose logs -f

# Database logs
docker-compose logs -f postgres

# Nginx logs
docker-compose logs -f frontend
```

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Change ports in docker-compose.yml
   ports:
     - "8001:8000"  # Backend
     - "8080:80"    # Frontend
   ```

2. **Database connection failed**
   ```bash
   # Check if database is ready
   docker-compose logs postgres
   
   # Restart database
   docker-compose restart postgres
   ```

3. **Permission denied**
   ```bash
   # Fix file permissions
   sudo chown -R $USER:$USER .
   ```

4. **Out of disk space**
   ```bash
   # Clean up Docker
   docker system prune -a
   ```

### Debug Mode

For development, you can enable debug mode:

```bash
# In .env file
DEBUG=true
LOG_LEVEL=DEBUG
```

## 📈 Scaling

### Horizontal Scaling

Scale services independently:

```bash
# Scale backend instances
docker-compose up --scale backend=3 -d

# Scale frontend instances (requires load balancer)
docker-compose up --scale frontend=2 -d
```

### Load Balancing

For production scaling, consider:
- Nginx load balancer
- Docker Swarm
- Kubernetes
- AWS ECS/EKS

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes
4. Test locally with Docker
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the logs: `docker-compose logs`
2. Review this README
3. Check the API documentation: http://localhost:8000/docs
4. Create an issue on GitHub

---

**Built with ❤️ using Docker, FastAPI, React, and PostgreSQL**
