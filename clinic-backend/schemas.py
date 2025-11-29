from datetime import datetime, date, time
from typing import Optional, List, Dict
from pydantic import BaseModel, EmailStr, Field
from models import UserRole, DayOfWeek, AppointmentStatus, PaymentStatus, PaymentMethod

# Role update schema (ADD THIS)
class RoleUpdate(BaseModel):
    """Schema for updating user role"""
    role: UserRole

# Common response schema
class ResponseModel(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None

# Authentication Schemas
class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: Optional["UserResponse"] = None

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=2)
    role: UserRole

class StudentCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=2)

class StaffCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=2)

# User Schemas
class UserBase(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime

class UserResponse(UserBase):
    # Add permissions for frontend compatibility
    permissions: Optional[Dict[str, bool]] = None
    
    class Config:
        from_attributes = True

class UserListResponse(BaseModel):
    users: List[UserResponse]

# Staff Permission Schemas
class StaffPermissionCreate(BaseModel):
    can_view_calendar: bool = False
    can_process_payment: bool = False
    can_manage_schedules: bool = False
    can_cancel_booking: bool = False

class StaffPermissionUpdate(BaseModel):
    """Schema for updating staff permissions with frontend/backend field mapping"""
    # Frontend field names (what the frontend sends)
    can_view_calendar: Optional[bool] = Field(None, description="عرض التقويم")
    can_process_payment: Optional[bool] = Field(None, description="معالجة المدفوعات")
    can_manage_appointments: Optional[bool] = Field(None, description="إدارة المواعيد")
    can_cancel_booking: Optional[bool] = Field(None, description="إلغاء الحجوزات")

class StaffPermissionResponse(BaseModel):
    """Schema for staff permissions response"""
    can_view_calendar: bool = False
    can_process_payment: bool = False
    can_manage_appointments: bool = False  # Maps to database can_manage_schedules
    can_cancel_booking: bool = False
    
    class Config:
        from_attributes = True

class StaffWithPermissions(BaseModel):
    user: "UserResponse"
    permissions: Optional[StaffPermissionResponse] = None

# Room Schemas
class RoomCreate(BaseModel):
    name: str = Field(min_length=1, description="اسم الغرفة")
    description: Optional[str] = Field(None, description="وصف الغرفة")

class RoomUpdate(BaseModel):
    name: Optional[str] = Field(None, description="اسم الغرفة")
    description: Optional[str] = Field(None, description="وصف الغرفة")
    is_available: Optional[bool] = Field(None, description="حالة توفر الغرفة")

class RoomResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    is_available: bool = True
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

class RoomListResponse(BaseModel):
    rooms: List[RoomResponse]

# Doctor Schemas
class DoctorCreate(BaseModel):
    name: str = Field(min_length=1, description="اسم الطبيب")
    assigned_room_id: int = Field(description="معرف الغرفة المخصصة")

class DoctorUpdate(BaseModel):
    name: Optional[str] = Field(None, description="اسم الطبيب")
    assigned_room_id: Optional[int] = Field(None, description="معرف الغرفة المخصصة")
    is_active: Optional[bool] = Field(None, description="حالة النشاط")

class DoctorResponse(BaseModel):
    id: int
    name: str
    assigned_room_id: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

class DoctorWithRoom(DoctorResponse):
    assigned_room: Optional[RoomResponse] = None

class DoctorListResponse(BaseModel):
    doctors: List[DoctorWithRoom]

# Availability Schemas
class AvailabilityCreate(BaseModel):
    doctor_id: int
    day_of_week: DayOfWeek
    start_time: time
    end_time: time

class AvailabilityUpdate(BaseModel):
    day_of_week: Optional[DayOfWeek] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None

class AvailabilityResponse(BaseModel):
    id: int
    doctor_id: int
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    created_at: datetime

    class Config:
        from_attributes = True

class AvailabilityListResponse(BaseModel):
    availabilities: List[AvailabilityResponse]

# Appointment Schemas
class AppointmentCreate(BaseModel):
    doctor_id: int
    time_slot: datetime = Field(description="موعد الحجز")
    notes: Optional[str] = Field(None, description="ملاحظات")

class AppointmentUpdate(BaseModel):
    status: Optional[AppointmentStatus] = None
    payment_status: Optional[PaymentStatus] = None
    payment_method: Optional[PaymentMethod] = None
    notes: Optional[str] = None

class AppointmentResponse(BaseModel):
    id: int
    student_id: int
    doctor_id: int
    time_slot: datetime
    status: AppointmentStatus
    payment_status: PaymentStatus
    payment_method: PaymentMethod
    payment_amount: int
    notes: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

class AppointmentWithDetails(AppointmentResponse):
    student: Optional["UserResponse"] = None
    doctor: Optional[DoctorWithRoom] = None

class MyAppointmentResponse(BaseModel):
    appointments: List[AppointmentWithDetails]

class AppointmentListResponse(BaseModel):
    appointments: List[AppointmentWithDetails]

# Booking Schemas
class AvailableSlotResponse(BaseModel):
    time_slot: datetime
    available: bool = True

class AvailableSlotsResponse(BaseModel):
    doctor_id: int
    date: date
    slots: List[AvailableSlotResponse]

class BookingRequest(BaseModel):
    doctor_id: int
    time_slot: datetime
    notes: Optional[str] = None

class BookingResponse(BaseModel):
    appointment_id: int
    doctor_name: str
    time_slot: datetime
    status: str
    message: str

# Payment Schemas
class PaymentRequest(BaseModel):
    amount: int = Field(gt=0, description="مبلغ الدفع")
    method: PaymentMethod

class PaymentResponse(BaseModel):
    appointment_id: int
    amount: int
    method: PaymentMethod
    status: PaymentStatus
    message: str

# Calendar Schemas
class CalendarFilter(BaseModel):
    date: Optional[date] = None
    doctor_id: Optional[int] = None
    status: Optional[AppointmentStatus] = None

class CalendarResponse(BaseModel):
    appointments: List[AppointmentWithDetails]

# Analytics Schemas
class StatsResponse(BaseModel):
    total_appointments: int
    total_revenue: int
    top_doctor: Optional[Dict[str, str]]
    pending_appointments: int
    confirmed_appointments: int
    completed_appointments: int

# Error Response Schema
class ErrorResponse(BaseModel):
    detail: str
    code: Optional[str] = None

# Admin Schemas
class StaffPermissionUpdate(BaseModel):
    """Schema for updating staff permissions"""
    can_view_calendar: Optional[bool] = Field(None, description="عرض التقويم")
    can_process_payment: Optional[bool] = Field(None, description="معالجة المدفوعات")  
    can_manage_appointments: Optional[bool] = Field(None, description="إدارة المواعيد")
    can_cancel_booking: Optional[bool] = Field(None, description="إلغاء الحجوزات")

class StaffListResponse(BaseModel):
    staff_members: List[StaffWithPermissions]

class StaffPermissionResponse(BaseModel):
    """Schema for staff permissions response"""
    can_view_calendar: bool = False
    can_process_payment: bool = False
    can_manage_appointments: bool = False  # Maps to database can_manage_schedules
    can_cancel_booking: bool = False
    
    class Config:
        from_attributes = True

class PasswordResetRequest(BaseModel):
    user_id: int
    new_password: str = Field(min_length=6)

# Report Schemas
class ExcelExportResponse(BaseModel):
    download_url: str
    filename: str
    message: str

# Search and Filter Schemas
class PaginationParams(BaseModel):
    page: int = Field(default=1, gt=0)
    size: int = Field(default=10, gt=0, le=100)

class PaginatedResponse(BaseModel):
    items: List
    total: int
    page: int
    size: int
    pages: int
