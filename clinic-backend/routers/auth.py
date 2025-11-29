from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database import get_db
from models import User, UserRole, StaffPermission
from auth import (
    authenticate_user, create_access_token, get_current_user,
    get_password_hash, get_current_super_admin, ERROR_MESSAGES
)
from schemas import (
    UserLogin, Token, StudentCreate, StaffCreate, ResponseModel,
    UserResponse
)
from config import settings

router = APIRouter(prefix="", tags=["Authentication"])

# Arabic success messages
SUCCESS_MESSAGES = {
    "login_success": "تم تسجيل الدخول بنجاح",
    "student_registered": "تم تسجيل الطالب بنجاح",
    "staff_registered": "تم تسجيل الموظف بنجاح",
    "password_reset": "تم إعادة تعيين كلمة المرور بنجاح"
}

@router.post("/login")
async def login(
    user_credentials: UserLogin,
    session: AsyncSession = Depends(get_db)
):
    """User login endpoint"""
    user = await authenticate_user(
        session, user_credentials.email, user_credentials.password
    )
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=ERROR_MESSAGES["invalid_credentials"],
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    
    # Create user response with permissions
    user_response = UserResponse.from_orm(user)
    
    # Add permissions for staff and admin users
    if user.role in [UserRole.STAFF, UserRole.SUPER_ADMIN]:
        if user.role == UserRole.SUPER_ADMIN:
            # SUPER_ADMIN gets all permissions automatically
            user_response.permissions = {
                "can_view_calendar": True,
                "can_process_payment": True,
                "can_manage_appointments": True,
                "can_cancel_booking": True,
                "can_manage_staff": True,
                "can_view_reports": True,
                "can_manage_resources": True,
            }
        else:
            # Get staff permissions for STAFF users
            permission_result = await session.execute(
                select(StaffPermission).where(StaffPermission.user_id == user.id)
            )
            permissions = permission_result.scalar_one_or_none()
            
            if permissions:
                user_response.permissions = {
                    "can_view_calendar": permissions.can_view_calendar,
                    "can_process_payment": permissions.can_process_payment,
                    "can_manage_appointments": permissions.can_manage_schedules,
                    "can_cancel_booking": permissions.can_cancel_booking,
                    "can_manage_staff": False,
                    "can_view_reports": False,
                    "can_manage_resources": False,
                }
            else:
                # Default permissions for new staff
                user_response.permissions = {
                    "can_view_calendar": False,
                    "can_process_payment": False,
                    "can_manage_appointments": False,
                    "can_cancel_booking": False,
                    "can_manage_staff": False,
                    "can_view_reports": False,
                    "can_manage_resources": False,
                }
    else:
        # Students have no permissions
        user_response.permissions = {
            "can_view_calendar": False,
            "can_process_payment": False,
            "can_manage_appointments": False,
            "can_cancel_booking": False,
            "can_manage_staff": False,
            "can_view_reports": False,
            "can_manage_resources": False,
        }
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user_response
    }

@router.post("/register/student", response_model=ResponseModel)
async def register_student(
    student_data: StudentCreate,
    session: AsyncSession = Depends(get_db)
):
    """Student registration endpoint"""
    # Check if user already exists
    existing_user = await session.execute(
        select(User).where(User.email == student_data.email)
    )
    
    if existing_user.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="البريد الإلكتروني مستخدم بالفعل"
        )
    
    # Create new student
    hashed_password = get_password_hash(student_data.password)
    new_user = User(
        email=student_data.email,
        hashed_password=hashed_password,
        full_name=student_data.full_name,
        role=UserRole.STUDENT,
        is_active=True
    )
    
    session.add(new_user)
    await session.commit()
    await session.refresh(new_user)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["student_registered"],
        data={"user_id": new_user.id, "email": new_user.email}
    )

@router.post("/register/staff", response_model=ResponseModel)
async def register_staff(
    staff_data: StaffCreate,
    current_user: User = Depends(get_current_super_admin),
    session: AsyncSession = Depends(get_db)
):
    """Staff registration endpoint (SUPER_ADMIN only)"""
    # Check if user already exists
    existing_user = await session.execute(
        select(User).where(User.email == staff_data.email)
    )
    
    if existing_user.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="البريد الإلكتروني مستخدم بالفعل"
        )
    
    # Create new staff member
    hashed_password = get_password_hash(staff_data.password)
    new_user = User(
        email=staff_data.email,
        hashed_password=hashed_password,
        full_name=staff_data.full_name,
        role=UserRole.STAFF,
        is_active=True
    )
    
    session.add(new_user)
    await session.commit()
    await session.refresh(new_user)
    
    # Create default staff permissions
    default_permissions = StaffPermission(
        user_id=new_user.id,
        can_view_calendar=True,
        can_process_payment=False,
        can_manage_schedules=False,
        can_cancel_booking=False
    )
    
    session.add(default_permissions)
    await session.commit()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["staff_registered"],
        data={"user_id": new_user.id, "email": new_user.email}
    )

@router.post("/reset-password", response_model=ResponseModel)
async def reset_password(
    user_id: int,
    new_password: str,
    current_user: User = Depends(get_current_super_admin),
    session: AsyncSession = Depends(get_db)
):
    """Password reset endpoint (SUPER_ADMIN only)"""
    # Get user to reset password for
    user_to_update = await session.execute(
        select(User).where(User.id == user_id)
    )
    user = user_to_update.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="المستخدم غير موجود"
        )
    
    # Update password
    hashed_password = get_password_hash(new_password)
    user.hashed_password = hashed_password
    
    await session.commit()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["password_reset"],
        data={"user_id": user.id, "email": user.email}
    )

@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db)
):
    """Get current user information with permissions"""
    
    # Create user response
    user_response = UserResponse.from_orm(current_user)
    
    # Add permissions for staff and admin users
    if current_user.role in [UserRole.STAFF, UserRole.SUPER_ADMIN]:
        if current_user.role == UserRole.SUPER_ADMIN:
            # SUPER_ADMIN gets all permissions automatically
            user_response.permissions = {
                "can_view_calendar": True,
                "can_process_payment": True,
                "can_manage_appointments": True,
                "can_cancel_booking": True,
                "can_manage_staff": True,
                "can_view_reports": True,
                "can_manage_resources": True,
            }
        else:
            # Get staff permissions for STAFF users
            permission_result = await session.execute(
                select(StaffPermission).where(StaffPermission.user_id == current_user.id)
            )
            permissions = permission_result.scalar_one_or_none()
            
            if permissions:
                user_response.permissions = {
                    "can_view_calendar": permissions.can_view_calendar,
                    "can_process_payment": permissions.can_process_payment,
                    "can_manage_appointments": permissions.can_manage_schedules,
                    "can_cancel_booking": permissions.can_cancel_booking,
                    "can_manage_staff": False,
                    "can_view_reports": False,
                    "can_manage_resources": False,
                }
            else:
                # Default permissions for new staff
                user_response.permissions = {
                    "can_view_calendar": False,
                    "can_process_payment": False,
                    "can_manage_appointments": False,
                    "can_cancel_booking": False,
                    "can_manage_staff": False,
                    "can_view_reports": False,
                    "can_manage_resources": False,
                }
    else:
        # Students have no permissions
        user_response.permissions = {
            "can_view_calendar": False,
            "can_process_payment": False,
            "can_manage_appointments": False,
            "can_cancel_booking": False,
            "can_manage_staff": False,
            "can_view_reports": False,
            "can_manage_resources": False,
        }
    
    return user_response

@router.get("/verify-token", response_model=ResponseModel)
async def verify_token(
    current_user: User = Depends(get_current_user)
):
    """Verify if the current token is valid"""
    return ResponseModel(
        success=True,
        message="Token is valid",
        data={
            "user_id": current_user.id,
            "email": current_user.email,
            "role": current_user.role,
            "full_name": current_user.full_name
        }
    )
