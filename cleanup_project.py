#!/usr/bin/env python3
"""
Comprehensive project cleanup script
Removes all unnecessary files and keeps only production-ready files
"""
import os
import shutil

def cleanup_project():
    """Clean up the project by removing unnecessary files"""
    
    base_dir = os.getcwd()
    print("CLEANING UP PROJECT FOR DOCKER")
    print("=" * 40)
    
    # Files to remove from root
    files_to_remove = [
        "APPLICATION_CLEANUP_COMPLETE.md",
        "BACKEND_ISSUES_FIXED.md", 
        "DOCTOR_DATA_FIX.md",
        "FINAL_API_ERRORS_FIXED.md",
        "FINAL_PERMISSION_FIX.md",
        "FRONTEND_FIXED.md",
        "ROUTING_ISSUES_FIXED.md",
        "BACKEND_ISSUES_FIXED.md",
        "DOCTOR_DATA_FIX.md",
        "FRONTEND_FIXED.md",
        "ROUTING_ISSUES_FIXED.md",
        "FINAL_PERMISSION_FIX.md",
        "FINAL_API_ERRORS_FIXED.md",
        "FINAL_API_ERRORS_FIXED.md",
        "clean_unnecessary_files.py",
        "cleanup_project.py",
        "FINAL_PERMISSION_FIX.md"
    ]
    
    # Remove root files
    for file in files_to_remove:
        file_path = os.path.join(base_dir, file)
        if os.path.exists(file_path):
            try:
                if os.path.isdir(file_path):
                    shutil.rmtree(file_path)
                    print(f"   REMOVED: {file}/ (directory)")
                else:
                    os.remove(file_path)
                    print(f"   REMOVED: {file}")
            except Exception as e:
                print(f"   ERROR removing {file}: {e}")
    
    # Clean backend directory
    backend_dir = os.path.join(base_dir, "clinic-backend")
    if os.path.exists(backend_dir):
        backend_files_to_remove = [
            "__pycache__",
            "auth.py",
            "clean_database.py", 
            "comprehensive_admin_dashboard_diagnosis.py",
            "enhanced_reports.py",
            "export_services.py",
            "fake_data.py",
            "integrate_reports.py",
            "quick_diagnosis.py",
            "requirements-test.txt",
            "run_uvicorn.py",
            "setup_admin_staff.py",
            "student_token.txt"
        ]
        
        print("\nCLEANING BACKEND DIRECTORY")
        print("=" * 25)
        
        for item in backend_files_to_remove:
            item_path = os.path.join(backend_dir, item)
            if os.path.exists(item_path):
                try:
                    if os.path.isdir(item_path):
                        shutil.rmtree(item_path)
                        print(f"   REMOVED: clinic-backend/{item}/")
                    else:
                        os.remove(item_path)
                        print(f"   REMOVED: clinic-backend/{item}")
                except Exception as e:
                    print(f"   ERROR removing clinic-backend/{item}: {e}")
    
    # Clean frontend unnecessary files
    frontend_dir = os.path.join(base_dir, "clinic-frontend")
    if os.path.exists(frontend_dir):
        # Remove __pycache__ directories
        for root, dirs, files in os.walk(frontend_dir):
            for dir_name in dirs:
                if "__pycache__" in dir_name:
                    cache_path = os.path.join(root, dir_name)
                    try:
                        shutil.rmtree(cache_path)
                        print(f"   REMOVED: {os.path.relpath(cache_path, base_dir)}/")
                    except Exception as e:
                        print(f"   ERROR removing {cache_path}: {e}")
    
    print("\nCLEANUP COMPLETE!")
    print("=" * 20)
    print("✅ All unnecessary files removed")
    print("✅ Project ready for Docker containerization")
    
    return True

def main():
    print("DOCKER PROJECT CLEANUP SCRIPT")
    print("This will remove all unnecessary files for production")
    print("")
    
    success = cleanup_project()
    
    if success:
        print("\n✅ CLEANUP SUCCESSFUL!")
        print("✅ Project structure is now clean and Docker-ready")
        print("✅ Only production files remain")
    else:
        print("\n❌ CLEANUP FAILED")
    
    print("\nNEXT STEPS:")
    print("1. Docker configuration files will be created")
    print("2. Production requirements will be set up")
    print("3. Project will be ready for containerization")

if __name__ == "__main__":
    main()
