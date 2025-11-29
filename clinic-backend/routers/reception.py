from datetime import datetime, date, time
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, update
from sqlalchemy.orm import selectinload
from database import get_db
from models import User, Doctor, Appointment, AppointmentStatus, PaymentStatus, PaymentMethod, UserRole
from schemas import (
    ResponseModel, CalendarFilter, CalendarResponse, AppointmentWithDetails,
    PaymentRequest, PaymentResponse
)
from auth import (
    get_current_staff, check_staff_permission, ERROR_MESSAGES
)
from config import settings

router = APIRouter(tags=["Reception Operations"])

# Arabic messages
SUCCESS_MESSAGES = {
    "appointment_confirmed": "تم تأكيد الموعد بنجاح",
    "payment_processed": "تم معالجة الدفع بنجاح",
    "calendar_updated": "تم تحديث التقويم بنجاح"
}

ERROR_MESSAGES = {
    "appointment_not_found": "الموعد غير موجود",
    "payment_failed": "فشل في معالجة الدفع",
    "already_confirmed": "الموعد مؤكد مسبقاً",
    "invalid_amount": "مبلغ غير صحيح",
    "unauthorized_action": "غير مصرح لك بهذا الإجراء"
}

@router.patch("/appointments/{appointment_id}/confirm", response_model=ResponseModel)
async def confirm_appointment(
    appointment_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Confirm an appointment (requires can_view_calendar permission)"""
    
    # Check if user has calendar viewing permission
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Get appointment
    appointment_result = await session.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["appointment_not_found"]
        )
    
    # Check if already confirmed
    if appointment.status == AppointmentStatus.CONFIRMED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["already_confirmed"]
        )
    
    # Update appointment status
    appointment.status = AppointmentStatus.CONFIRMED
    await session.commit()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["appointment_confirmed"],
        data={
            "appointment_id": appointment_id,
            "new_status": appointment.status,
            "updated_by": current_user.full_name
        }
    )

@router.post("/appointments/{appointment_id}/pay", response_model=ResponseModel)
async def process_payment(
    appointment_id: int,
    payment_data: PaymentRequest,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Process payment for an appointment (requires can_process_payment permission)"""
    
    # Check if user has payment processing permission
    if not await check_staff_permission("can_process_payment", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Validate payment amount
    if payment_data.amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["invalid_amount"]
        )
    
    # Get appointment
    appointment_result = await session.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["appointment_not_found"]
        )
    
    try:
        # Update appointment payment information
        appointment.payment_status = PaymentStatus.PAID
        appointment.payment_method = payment_data.method
        appointment.payment_amount = payment_data.amount
        
        # Update appointment status to confirmed if it's pending
        if appointment.status == AppointmentStatus.PENDING:
            appointment.status = AppointmentStatus.CONFIRMED
        
        await session.commit()
        
        return ResponseModel(
            success=True,
            message=SUCCESS_MESSAGES["payment_processed"],
            data={
                "appointment_id": appointment_id,
                "amount": payment_data.amount,
                "method": payment_data.method,
                "status": appointment.payment_status,
                "processed_by": current_user.full_name
            }
        )
        
    except Exception as e:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=ERROR_MESSAGES["payment_failed"]
        )

@router.get("/calendar", response_model=ResponseModel)
async def get_reception_calendar(
    date_filter: Optional[date] = Query(None, description="فلتر بالتاريخ"),
    doctor_id: Optional[int] = Query(None, description="فلتر بالطبيب"),
    status_filter: Optional[AppointmentStatus] = Query(None, description="فلتر بحالة الموعد"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get appointments calendar for reception (requires can_view_calendar permission)"""
    
    # Check if user has calendar viewing permission
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Build query conditions
    conditions = []
    
    if date_filter:
        start_of_day = datetime.combine(date_filter, time(0, 0))
        end_of_day = datetime.combine(date_filter, time(23, 59, 59))
        conditions.append(
            and_(
                Appointment.time_slot >= start_of_day,
                Appointment.time_slot <= end_of_day
            )
        )
    
    if doctor_id:
        conditions.append(Appointment.doctor_id == doctor_id)
    
    if status_filter:
        conditions.append(Appointment.status == status_filter)
    
    # Execute query
    query = select(Appointment).options(
        selectinload(Appointment.student),
        selectinload(Appointment.doctor).selectinload(Doctor.assigned_room)
    )
    
    if conditions:
        query = query.where(and_(*conditions))
    
    query = query.order_by(Appointment.time_slot)
    
    appointments_result = await session.execute(query)
    appointments = appointments_result.scalars().all()
    
    appointments_data = []
    for appointment in appointments:
        appointment_with_details = {
            "id": appointment.id,
            "time_slot": appointment.time_slot,
            "status": appointment.status,
            "payment_status": appointment.payment_status,
            "payment_method": appointment.payment_method,
            "payment_amount": appointment.payment_amount,
            "notes": appointment.notes,
            "created_at": appointment.created_at,
            "student": {
                "id": appointment.student.id,
                "full_name": appointment.student.full_name,
                "email": appointment.student.email
            },
            "doctor": {
                "id": appointment.doctor.id,
                "name": appointment.doctor.name,
                "room": appointment.doctor.assigned_room.name if appointment.doctor.assigned_room else None
            }
        }
        appointments_data.append(appointment_with_details)
    
    return ResponseModel(
        success=True,
        message="تم جلب التقويم بنجاح",
        data={"appointments": appointments_data}
    )

@router.patch("/appointments/{appointment_id}/cancel", response_model=ResponseModel)
async def cancel_appointment(
    appointment_id: int,
    reason: Optional[str] = Query(None, description="سبب الإلغاء"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Cancel an appointment (requires can_cancel_booking permission)"""
    
    # Check if user has cancellation permission
    if not await check_staff_permission("can_cancel_booking", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Get appointment
    appointment_result = await session.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["appointment_not_found"]
        )
    
    # Update appointment status
    appointment.status = AppointmentStatus.CANCELLED
    
    # Add cancellation reason to notes if provided
    if reason:
        cancellation_note = f"\nتم الإلغاء بواسطة {current_user.full_name}: {reason}"
        if appointment.notes:
            appointment.notes += cancellation_note
        else:
            appointment.notes = cancellation_note
    
    await session.commit()
    
    return ResponseModel(
        success=True,
        message="تم إلغاء الموعد بنجاح",
        data={
            "appointment_id": appointment_id,
            "cancelled_by": current_user.full_name,
            "reason": reason
        }
    )

@router.get("/appointments/{appointment_id}/details", response_model=ResponseModel)
async def get_appointment_details(
    appointment_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get detailed information about an appointment"""
    
    # Get appointment with all relationships
    appointment_result = await session.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.student),
            selectinload(Appointment.doctor).selectinload(Doctor.assigned_room)
        )
        .where(Appointment.id == appointment_id)
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["appointment_not_found"]
        )
    
    appointment_details = {
        "id": appointment.id,
        "time_slot": appointment.time_slot,
        "status": appointment.status,
        "payment_status": appointment.payment_status,
        "payment_method": appointment.payment_method,
        "payment_amount": appointment.payment_amount,
        "notes": appointment.notes,
        "created_at": appointment.created_at,
        "updated_at": appointment.updated_at,
        "student": {
            "id": appointment.student.id,
            "full_name": appointment.student.full_name,
            "email": appointment.student.email
        },
        "doctor": {
            "id": appointment.doctor.id,
            "name": appointment.doctor.name,
            "room": {
                "id": appointment.doctor.assigned_room.id,
                "name": appointment.doctor.assigned_room.name
            } if appointment.doctor.assigned_room else None
        }
    }
    
    return ResponseModel(
        success=True,
        message="تم جلب تفاصيل الموعد بنجاح",
        data={"appointment": appointment_details}
    )

@router.get("/payment-sessions", response_model=ResponseModel)
async def get_payment_sessions(
    date_filter: Optional[date] = Query(None, description="فلتر بالتاريخ"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get all payment sessions (requires can_process_payment permission)"""
    
    # Check if user has payment processing permission
    if not await check_staff_permission("can_process_payment", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Build query for paid appointments
    conditions = [Appointment.payment_status == PaymentStatus.PAID]
    
    if date_filter:
        start_of_day = datetime.combine(date_filter, time(0, 0))
        end_of_day = datetime.combine(date_filter, time(23, 59, 59))
        conditions.append(
            and_(
                Appointment.time_slot >= start_of_day,
                Appointment.time_slot <= end_of_day
            )
        )
    
    # Execute query
    query = select(Appointment).options(
        selectinload(Appointment.student),
        selectinload(Appointment.doctor)
    ).where(and_(*conditions))
    
    appointments_result = await session.execute(query)
    appointments = appointments_result.scalars().all()
    
    payment_sessions = []
    for appointment in appointments:
        payment_sessions.append({
            "appointment_id": appointment.id,
            "student_name": appointment.student.full_name,
            "doctor_name": appointment.doctor.name,
            "amount": appointment.payment_amount,
            "method": appointment.payment_method,
            "time_slot": appointment.time_slot,
            "payment_date": appointment.updated_at
        })
    
    total_amount = sum(session["amount"] for session in payment_sessions)
    
    return ResponseModel(
        success=True,
        message="تم جلب جلسات الدفع بنجاح",
        data={
            "payment_sessions": payment_sessions,
            "total_amount": total_amount,
            "session_count": len(payment_sessions)
        }
    )
