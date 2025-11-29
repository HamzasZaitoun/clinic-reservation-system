# Routers package

# Import all routers to ensure they are properly registered
from . import auth
from . import admin  
from . import resources
from . import appointments
from . import reports
from . import reception

# Export router instances
__all__ = ['auth', 'admin', 'resources', 'appointments', 'reports', 'reception']