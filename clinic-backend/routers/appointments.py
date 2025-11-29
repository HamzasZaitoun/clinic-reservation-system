from datetime import datetime, date, time, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func
from sqlalchemy.orm import selectinload
from database import get_db
from models import User, Doctor, Room, Availability, Appointment, AppointmentStatus, PaymentStatus, DayOfWeek, UserRole, DoctorAvailabilitySlot
from schemas import (
    ResponseModel, AvailableSlotsResponse, AvailableSlotResponse, BookingRequest, BookingResponse,
    MyAppointmentResponse, AppointmentWithDetails, AppointmentResponse, AppointmentCreate, PaymentRequest
)
from auth import get_current_student, get_current_staff, check_staff_permission, ERROR_MESSAGES
from config import settings

router = APIRouter(tags=["Appointments Management"])

# Arabic messages
SUCCESS_MESSAGES = {
    "booking_success": "تم حجز الموعد بنجاح",
    "appointment_updated": "تم تحديث الموعد بنجاح",
    "slots_retrieved": "تم جلب الأوقات المتاحة بنجاح",
    "my_appointments_retrieved": "تم جلب مواعيدك بنجاح",
    "appointments_retrieved": "تم جلب قائمة المواعيد بنجاح"
}

ERROR_MESSAGES = {
    "doctor_not_found": "الطبيب غير موجود",
    "slot_unavailable": "الوقت المحدد غير متاح",
    "booking_conflict": "موعد محجوز مسبقاً",
    "past_booking": "لا يمكن حجز موعد في الماضي",
    "time_not_in_schedule": "الوقت خارج أوقات عمل الطبيب",
    "appointment_not_found": "الموعد غير موجود",
    "access_denied": "ليس لديك صلاحية للوصول لهذا الموعد",
    "unauthorized_action": "غير مصرح لك بهذا الإجراء"
}

# Add a public test endpoint
@router.get("/test", tags=["Test"])
async def appointments_test():
    """Test endpoint to verify appointments router is working"""
    return ResponseModel(
        success=True,
        message="Appointments router is working",
        data={"test": True}
    )

async def calculate_available_slots(
    doctor_id: int,
    target_date: date,
    session: AsyncSession
) -> List[datetime]:
    """Calculate available 30-minute slots for a doctor on a specific date"""
    
    # Get doctor availability for the target day
    day_name = target_date.strftime("%a").upper()
    
    availability_result = await session.execute(
        select(Availability).where(
            and_(
                Availability.doctor_id == doctor_id,
                Availability.day_of_week == day_name
            )
        )
    )
    availabilities = availability_result.scalars().all()
    
    if not availabilities:
        return []
    
    # Get existing appointments for the doctor on the target date
    start_of_day = datetime.combine(target_date, time(0, 0))
    end_of_day = datetime.combine(target_date, time(23, 59, 59))
    
    appointments_result = await session.execute(
        select(Appointment).where(
            and_(
                Appointment.doctor_id == doctor_id,
                Appointment.status != AppointmentStatus.CANCELLED,
                Appointment.time_slot >= start_of_day,
                Appointment.time_slot <= end_of_day
            )
        )
    )
    existing_appointments = appointments_result.scalars().all()
    
    # Get booked time slots
    booked_slots = {apt.time_slot for apt in existing_appointments}
    
    available_slots = []
    
    # Generate slots for each availability period
    for availability in availabilities:
        current_slot = datetime.combine(target_date, availability.start_time)
        end_slot = datetime.combine(target_date, availability.end_time)
        
        # Generate 30-minute slots
        while current_slot < end_slot:
            # Check if slot is in the future
            if current_slot > datetime.now():
                # Check if slot is not already booked
                if current_slot not in booked_slots:
                    available_slots.append(current_slot)
            
            current_slot += timedelta(minutes=30)
    
    return sorted(available_slots)

@router.get("/doctors", response_model=ResponseModel)
async def get_available_doctors(
    current_user: User = Depends(get_current_student),
    session: AsyncSession = Depends(get_db)
):
    """Get list of all active doctors"""
    doctors_result = await session.execute(
        select(Doctor)
        .options(selectinload(Doctor.assigned_room))
        .where(Doctor.is_active == True)
        .order_by(Doctor.name)
    )
    doctors = doctors_result.scalars().all()
    
    doctors_data = []
    for doctor in doctors:
        doctors_data.append({
            "id": doctor.id,
            "name": doctor.name,
            "room_name": doctor.assigned_room.name if doctor.assigned_room else None,
            "room_id": doctor.assigned_room_id
        })
    
    return ResponseModel(
        success=True,
        message="تم جلب قائمة الأطباء بنجاح",
        data={"doctors": doctors_data}
    )

@router.get("/doctors/{doctor_id}/slots", response_model=ResponseModel)
async def get_doctor_available_slots(
    doctor_id: int,
    target_date: date = Query(..., description="التاريخ بالتنسيق YYYY-MM-DD"),
    current_user: User = Depends(get_current_student),
    session: AsyncSession = Depends(get_db)
):
    """Get available time slots for a doctor on a specific date from predefined slots"""
    
    # Check if doctor exists and is active
    doctor_result = await session.execute(
        select(Doctor).where(Doctor.id == doctor_id, Doctor.is_active == True)
    )
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    # NEW LOGIC: Get predefined availability slots for this date
    slots_result = await session.execute(
        select(DoctorAvailabilitySlot).where(
            DoctorAvailabilitySlot.doctor_id == doctor_id,
            DoctorAvailabilitySlot.date == target_date,
            DoctorAvailabilitySlot.is_active == True
        ).order_by(DoctorAvailabilitySlot.time_slot)
    )
    slots = slots_result.scalars().all()
    
    # Convert to response format
    slots_data = [
        {
            "id": slot.id,  # Include slot ID for booking
            "time_slot": slot.time_slot.isoformat(),
            "available": slot.is_available  # Whether this slot can be booked
        }
        for slot in slots
    ]
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["slots_retrieved"],
        data={
            "doctor_id": doctor_id,
            "date": target_date.isoformat(),
            "slots": slots_data
        }
    )

@router.post("/book", response_model=ResponseModel)
async def book_appointment(
    booking_data: BookingRequest,
    current_user: User = Depends(get_current_student),
    session: AsyncSession = Depends(get_db)
):
    """Book an appointment from predefined availability slots"""
    
    # Check if doctor exists and is active
    doctor_result = await session.execute(
        select(Doctor).where(Doctor.id == booking_data.doctor_id, Doctor.is_active == True)
    )
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    # Check if appointment time is in the future
    if booking_data.time_slot <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["past_booking"]
        )
    
    # NEW LOGIC: Find the predefined availability slot
    slot_result = await session.execute(
        select(DoctorAvailabilitySlot).where(
            DoctorAvailabilitySlot.doctor_id == booking_data.doctor_id,
            DoctorAvailabilitySlot.time_slot == booking_data.time_slot,
            DoctorAvailabilitySlot.is_active == True,
            DoctorAvailabilitySlot.is_available == True
        )
    )
    availability_slot = slot_result.scalar_one_or_none()
    
    if not availability_slot:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["slot_unavailable"]
        )
    
    # Use database transaction to prevent double-booking
    try:
        # Double-check: verify no appointment exists for this slot
        existing_appointment = await session.execute(
            select(Appointment).where(
                and_(
                    Appointment.availability_slot_id == availability_slot.id,
                    Appointment.status != AppointmentStatus.CANCELLED
                )
            )
        )
        existing = existing_appointment.scalar_one_or_none()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=ERROR_MESSAGES["booking_conflict"]
            )
        
        # Create the appointment and mark slot as unavailable atomically
        new_appointment = Appointment(
            student_id=current_user.id,
            doctor_id=booking_data.doctor_id,
            availability_slot_id=availability_slot.id,
            time_slot=booking_data.time_slot,
            status=AppointmentStatus.PENDING,
            notes=booking_data.notes
        )
        
        # Mark the slot as unavailable
        availability_slot.is_available = False
        
        session.add(new_appointment)
        await session.commit()
        await session.refresh(new_appointment)
        
        return ResponseModel(
            success=True,
            message=SUCCESS_MESSAGES["booking_success"],
            data={
                "appointment_id": new_appointment.id,
                "doctor_name": doctor.name,
                "time_slot": new_appointment.time_slot.isoformat() if new_appointment.time_slot else None,
                "status": new_appointment.status.value,
                "message": "تم حجز الموعد بنجاح"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"خطأ في حجز الموعد: {str(e)}"
        )

@router.get("/my-appointments", response_model=ResponseModel)
async def get_my_appointments(
    current_user: User = Depends(get_current_student),
    session: AsyncSession = Depends(get_db)
):
    """Get current student's appointments"""
    
    appointments_result = await session.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.student),
            selectinload(Appointment.doctor).selectinload(Doctor.assigned_room)
        )
        .where(Appointment.student_id == current_user.id)
        .order_by(Appointment.time_slot.desc())
    )
    appointments = appointments_result.scalars().all()
    
    appointments_data = []
    for appointment in appointments:
        # Simplify the response to avoid complex nested structures
        appointment_dict = {
            "id": appointment.id,
            "student_id": appointment.student_id,
            "doctor_id": appointment.doctor_id,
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
                "assigned_room_id": appointment.doctor.assigned_room_id,
                "is_active": appointment.doctor.is_active,
                "created_at": appointment.doctor.created_at,
                "updated_at": appointment.doctor.updated_at
            }
        }
        
        # Add room info if available
        if appointment.doctor.assigned_room:
            appointment_dict["doctor"]["assigned_room"] = {
                "id": appointment.doctor.assigned_room.id,
                "name": appointment.doctor.assigned_room.name,
                "description": appointment.doctor.assigned_room.description,
                "is_available": appointment.doctor.assigned_room.is_available,
                "created_at": appointment.doctor.assigned_room.created_at,
                "updated_at": appointment.doctor.assigned_room.updated_at
            }
        
        appointments_data.append(appointment_dict)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["my_appointments_retrieved"],
        data={"appointments": appointments_data}
    )

@router.get("/calendar", response_model=ResponseModel)
async def get_appointments_calendar(
    date_filter: Optional[date] = Query(None, description="فلتر بالتاريخ"),
    doctor_id: Optional[int] = Query(None, description="فلتر بالطبيب"),
    status_filter: Optional[AppointmentStatus] = Query(None, description="فلتر بحالة الموعد"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get appointments calendar for staff (requires can_view_calendar permission)"""
    
    # Check if user has calendar viewing permission
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="غير مصرح لك بهذا الإجراء"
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

@router.delete("/{appointment_id}", response_model=ResponseModel)
async def cancel_my_appointment(
    appointment_id: int,
    current_user: User = Depends(get_current_student),
    session: AsyncSession = Depends(get_db)
):
    """Student can cancel their own appointment"""
    
    # Get appointment
    appointment_result = await session.execute(
        select(Appointment).where(
            and_(
                Appointment.id == appointment_id,
                Appointment.student_id == current_user.id
            )
        )
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="الموعد غير موجود"
        )
    
    # Check if appointment can be cancelled (not already confirmed or completed)
    if appointment.status in [AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="لا يمكن إلغاء موعد مؤكد أو مكتمل"
        )
    
    # Update appointment status
    appointment.status = AppointmentStatus.CANCELLED
    await session.commit()
    
    return ResponseModel(
        success=True,
        message="تم إلغاء الموعد بنجاح",
        data={"appointment_id": appointment_id}
    )

# Appointment Management Endpoints (moved from reception)
@router.patch("/{appointment_id}/confirm", response_model=ResponseModel)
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
            detail="غير مصرح لك بهذا الإجراء"
        )
    
    # Get appointment
    appointment_result = await session.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="الموعد غير موجود"
        )
    
    # Check if already confirmed
    if appointment.status == AppointmentStatus.CONFIRMED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="الموعد مؤكد مسبقاً"
        )
    
    # Update appointment status
    appointment.status = AppointmentStatus.CONFIRMED
    await session.commit()
    
    # Return the full appointment object with proper serialization
    return ResponseModel(
        success=True,
        message="تم تأكيد الموعد بنجاح",
        data=AppointmentResponse.from_orm(appointment)
    )

@router.post("/{appointment_id}/pay", response_model=ResponseModel)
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
            detail="غير مصرح لك بهذا الإجراء"
        )
    
    # Validate payment amount
    if payment_data.amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="مبلغ غير صحيح"
        )
    
    # Get appointment
    appointment_result = await session.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="الموعد غير موجود"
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
            message="تم معالجة الدفع بنجاح",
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
            detail="فشل في معالجة الدفع"
        )

@router.patch("/{appointment_id}/cancel", response_model=ResponseModel)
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
            detail="غير مصرح لك بهذا الإجراء"
        )
    
    # Get appointment
    appointment_result = await session.execute(
        select(Appointment).where(Appointment.id == appointment_id)
    )
    appointment = appointment_result.scalar_one_or_none()
    
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="الموعد غير موجود"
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

# Add new admin endpoints for dashboard
@router.get("/admin/appointments", response_model=ResponseModel)
async def get_admin_appointments(
    date_filter: Optional[str] = Query(None, description="Filter by specific date (YYYY-MM-DD)"),
    status_filter: Optional[str] = Query(None, description="Filter by appointment status"),
    limit: Optional[int] = Query(None, description="Limit number of results"),
    sort: Optional[str] = Query(None, description="Sort field"),
    order: Optional[str] = Query(None, description="Sort order (asc/desc)"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get appointments for admin dashboard with filtering options"""
    
    # Check permissions
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Build base query
    query = select(Appointment).options(
        selectinload(Appointment.student),
        selectinload(Appointment.doctor)
    )
    
    # Apply filters
    if date_filter:
        try:
            filter_date = datetime.strptime(date_filter, "%Y-%m-%d").date()
            start_datetime = datetime.combine(filter_date, datetime.min.time())
            end_datetime = datetime.combine(filter_date, datetime.max.time())
            query = query.where(
                and_(
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid date format. Use YYYY-MM-DD"
            )
    
    if status_filter:
        try:
            appointment_status = AppointmentStatus(status_filter)
            query = query.where(Appointment.status == appointment_status)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {status_filter}"
            )
    
    # Apply sorting
    if sort:
        if sort == "time_slot":
            if order == "desc":
                query = query.order_by(Appointment.time_slot.desc())
            else:
                query = query.order_by(Appointment.time_slot.asc())
        elif sort == "created_at":
            if order == "desc":
                query = query.order_by(Appointment.created_at.desc())
            else:
                query = query.order_by(Appointment.created_at.asc())
        else:
            query = query.order_by(Appointment.created_at.desc())  # Default sort
    else:
        query = query.order_by(Appointment.created_at.desc())  # Default sort
    
    # Apply limit
    if limit:
        query = query.limit(limit)
    
    # Execute query
    appointments_result = await session.execute(query)
    appointments = appointments_result.scalars().all()
    
    # Transform to response format
    appointments_data = []
    for appointment in appointments:
        appointment_data = {
            "id": appointment.id,
            "time_slot": appointment.time_slot.isoformat(),
            "status": appointment.status.value,
            "payment_status": appointment.payment_status.value,
            "payment_method": appointment.payment_method.value if appointment.payment_method else None,
            "payment_amount": appointment.payment_amount,
            "notes": appointment.notes,
            "created_at": appointment.created_at.isoformat(),
            "updated_at": appointment.updated_at.isoformat() if appointment.updated_at else None,
            "student": {
                "id": appointment.student.id,
                "full_name": appointment.student.full_name,
                "email": appointment.student.email
            } if appointment.student else None,
            "doctor": {
                "id": appointment.doctor.id,
                "name": appointment.doctor.name
            } if appointment.doctor else None
        }
        appointments_data.append(appointment_data)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["appointments_retrieved"],
        data={
            "appointments": appointments_data,
            "total_count": len(appointments_data)
        }
    )
