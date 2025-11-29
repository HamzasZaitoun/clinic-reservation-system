from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from database import get_db
from models import User, UserRole, StaffPermission
from schemas import (
    ResponseModel, StaffListResponse, StaffWithPermissions,
    StaffPermissionUpdate, StaffPermissionResponse, RoleUpdate
)
from auth import get_current_super_admin, get_current_staff, get_current_user
from config import settings

router = APIRouter(tags=["Admin Management"])

# Arabic messages
SUCCESS_MESSAGES = {
    "permissions_updated": "تم تحديث الصلاحيات بنجاح",
    "staff_listed": "تم جلب قائمة الموظفين بنجاح"
}

ERROR_MESSAGES = {
    "staff_not_found": "الموظف غير موجود",
    "user_not_staff": "المستخدم ليس موظف",
    "permission_not_found": "الصلاحيات غير موجودة"
}

# Add a public test endpoint
@router.get("/test", tags=["Test"])
async def admin_test():
    """Test endpoint to verify admin router is working"""
    return ResponseModel(
        success=True,
        message="Admin router is working",
        data={"test": True}
    )

@router.get("/staff", response_model=ResponseModel)
async def get_all_staff(
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get all staff members with their permissions"""
    # Get all staff users
    staff_users = await session.execute(
        select(User)
        .where(User.role.in_([UserRole.STAFF, UserRole.SUPER_ADMIN]))
        .options(selectinload(User.staff_permission))
        .order_by(User.created_at)
    )
    
    staff_list = []
    for user in staff_users.scalars().all():
        staff_member = StaffWithPermissions(
            user=user,
            permissions=user.staff_permission
        )
        staff_list.append(staff_member)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["staff_listed"],
        data={"staff_members": staff_list}
    )

@router.get("/staff/{staff_id}", response_model=ResponseModel)
async def get_staff_by_id(
    staff_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get specific staff member with permissions"""
    staff_user = await session.execute(
        select(User)
        .where(User.id == staff_id, User.role.in_([UserRole.STAFF, UserRole.SUPER_ADMIN]))
        .options(selectinload(User.staff_permission))
    )
    
    user = staff_user.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["staff_not_found"]
        )
    
    staff_member = StaffWithPermissions(
        user=user,
        permissions=user.staff_permission
    )
    
    return ResponseModel(
        success=True,
        message="تم جلب بيانات الموظف بنجاح",
        data={"staff_member": staff_member}
    )

@router.patch("/staff/{staff_id}/permissions", response_model=ResponseModel)
async def update_staff_permissions(
    staff_id: int,
    permission_updates: StaffPermissionUpdate,
    current_user: User = Depends(get_current_super_admin),
    session: AsyncSession = Depends(get_db)
):
    """Update staff member permissions (SUPER_ADMIN only)"""
    # Check if user exists and is staff
    staff_user = await session.execute(
        select(User).where(User.id == staff_id)
    )
    user = staff_user.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["staff_not_found"]
        )
    
    if user.role != UserRole.STAFF:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["user_not_staff"]
        )
    
    # Get or create staff permissions
    permissions_result = await session.execute(
        select(StaffPermission).where(StaffPermission.user_id == staff_id)
    )
    permissions = permissions_result.scalar_one_or_none()
    
    if not permissions:
        # Create new permissions if they don't exist
        permissions = StaffPermission(
            user_id=staff_id,
            can_view_calendar=False,
            can_process_payment=False,
            can_manage_schedules=False,
            can_cancel_booking=False
        )
        session.add(permissions)
    else:
        # Update existing permissions with proper mapping
        update_data = permission_updates.dict(exclude_unset=True)
        
        print(f"🔧 Processing permission updates: {update_data}")
        
        # Handle can_manage_appointments (frontend) -> can_manage_schedules (database)
        if "can_manage_appointments" in update_data:
            value = update_data["can_manage_appointments"]
            permissions.can_manage_schedules = value
            print(f"🔧 Mapped can_manage_appointments -> can_manage_schedules: {value}")
        
        # Handle other permissions normally
        for field, value in update_data.items():
            if field != "can_manage_appointments":  # Skip since we handled it above
                if hasattr(permissions, field):
                    setattr(permissions, field, value)
                    print(f"🔧 Updated {field} to {value}")
    
    await session.commit()
    await session.refresh(permissions)
    
    print(f"✅ Saved permissions for staff {staff_id}:")
    print(f"   can_view_calendar: {permissions.can_view_calendar}")
    print(f"   can_process_payment: {permissions.can_process_payment}")
    print(f"   can_manage_schedules: {permissions.can_manage_schedules}")
    print(f"   can_cancel_booking: {permissions.can_cancel_booking}")
    
    # Return with frontend field names
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["permissions_updated"],
        data={
            "staff_id": staff_id,
            "permissions": {
                "can_view_calendar": permissions.can_view_calendar,
                "can_process_payment": permissions.can_process_payment,
                "can_manage_appointments": permissions.can_manage_schedules,  # Map back to frontend name
                "can_cancel_booking": permissions.can_cancel_booking
            }
        }
    )

@router.get("/permissions/{staff_id}", response_model=ResponseModel)
async def get_staff_permissions(
    staff_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get specific staff member permissions"""
    permissions_result = await session.execute(
        select(StaffPermission).where(StaffPermission.user_id == staff_id)
    )
    permissions = permissions_result.scalar_one_or_none()
    
    if not permissions:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["permission_not_found"]
        )
    
    return ResponseModel(
        success=True,
        message="تم جلب الصلاحيات بنجاح",
        data={"permissions": StaffPermissionResponse.from_orm(permissions)}
    )

@router.delete("/staff/{staff_id}", response_model=ResponseModel)
async def deactivate_staff(
    staff_id: int,
    current_user: User = Depends(get_current_super_admin),
    session: AsyncSession = Depends(get_db)
):
    """Deactivate staff member (SUPER_ADMIN only)"""
    # Check if user exists and is staff
    staff_user = await session.execute(
        select(User).where(User.id == staff_id)
    )
    user = staff_user.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["staff_not_found"]
        )
    
    if user.role != UserRole.STAFF:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["user_not_staff"]
        )
    
    # Don't allow deactivating super admin
    if user.role == UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="لا يمكن إلغاء تفعيل المدير العام"
        )
    
    # Deactivate user
    user.is_active = False
    await session.commit()
    
    return ResponseModel(
        success=True,
        message="تم إلغاء تفعيل الموظف بنجاح",
        data={"staff_id": staff_id, "email": user.email}
    )

@router.post("/staff/{staff_id}/activate", response_model=ResponseModel)
async def activate_staff(
    staff_id: int,
    current_user: User = Depends(get_current_super_admin),
    session: AsyncSession = Depends(get_db)
):
    """Activate staff member (SUPER_ADMIN only)"""
    # Check if user exists and is staff
    staff_user = await session.execute(
        select(User).where(User.id == staff_id)
    )
    user = staff_user.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["staff_not_found"]
        )
    
    if user.role != UserRole.STAFF:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["user_not_staff"]
        )
    
    # Activate user
    user.is_active = True
    await session.commit()
    
    return ResponseModel(
        success=True,
        message="تم تفعيل الموظف بنجاح",
        data={"staff_id": staff_id, "email": user.email}
    )

@router.patch("/staff/{staff_id}/role", response_model=ResponseModel)
async def update_staff_role(
    staff_id: int,
    role_update: RoleUpdate,
    current_user: User = Depends(get_current_super_admin),
    session: AsyncSession = Depends(get_db)
):
    """Update staff member role (SUPER_ADMIN only)"""
    # Check if user exists
    staff_user = await session.execute(
        select(User).where(User.id == staff_id)
    )
    user = staff_user.scalar_one_or_none()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["staff_not_found"]
        )
    
    # Don't allow changing STUDENT role
    if user.role == UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="لا يمكن تغيير دور الطالب"
        )
    
    # Don't allow setting STUDENT role
    if role_update.role == UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="لا يمكن تعيين دور طالب"
        )
    
    # Update role
    user.role = role_update.role
    await session.commit()
    
    return ResponseModel(
        success=True,
        message=f"تم تحديث الدور إلى {role_update.role.value}",
        data={"staff_id": staff_id, "email": user.email, "new_role": user.role.value}
    )
