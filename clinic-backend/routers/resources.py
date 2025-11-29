from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete
from sqlalchemy.orm import selectinload
from database import get_db
from models import Room, Doctor, Availability, DayOfWeek, User, UserRole, StaffPermission, DoctorAvailabilitySlot
from schemas import (
    ResponseModel, RoomCreate, RoomUpdate, RoomResponse, RoomListResponse,
    DoctorCreate, DoctorUpdate, DoctorResponse, DoctorListResponse, DoctorWithRoom,
    AvailabilityCreate, AvailabilityUpdate, AvailabilityResponse, AvailabilityListResponse
)
from auth import (
    get_current_super_admin, 
    get_current_staff, 
    get_current_student,
    get_current_staff_or_student,  # New dependency for both roles
    get_current_user
)
from config import settings
from datetime import date, datetime
from typing import Optional

router = APIRouter(tags=["Resources Management"])

# Arabic messages
SUCCESS_MESSAGES = {
    "room_created": "تم إنشاء الغرفة بنجاح",
    "room_updated": "تم تحديث بيانات الغرفة بنجاح",
    "room_deleted": "تم حذف الغرفة بنجاح",
    "doctor_created": "تم إنشاء الطبيب بنجاح",
    "doctor_updated": "تم تحديث بيانات الطبيب بنجاح",
    "doctor_deleted": "تم حذف الطبيب بنجاح",
    "availability_created": "تم إنشاء أوقات العمل بنجاح",
    "availability_updated": "تم تحديث أوقات العمل بنجاح",
    "availability_deleted": "تم حذف أوقات العمل بنجاح",
    "rooms_listed": "تم جلب قائمة الغرف بنجاح",
    "doctors_listed": "تم جلب قائمة الأطباء بنجاح",
    "availability_listed": "تم جلب أوقات العمل بنجاح",
    "doctors_retrieved": "تم جلب بيانات الأطباء بنجاح"
}

ERROR_MESSAGES = {
    "room_not_found": "الغرفة غير موجودة",
    "doctor_not_found": "الطباء غير موجود",
    "availability_not_found": "أوقات العمل غير موجودة",
    "room_assigned": "الغرفة مخصصة لطبيب حاليًا",
    "invalid_room": "الغرفة غير صالحة",
    "invalid_doctor": "الطباء غير صالحة"
}

# Add a public test endpoint
@router.get("/test", tags=["Test"])
async def resources_test():
    """Test endpoint to verify resources router is working"""
    return ResponseModel(
        success=True,
        message="Resources router is working",
        data={"test": True}
    )

# Room endpoints
@router.get("/rooms", response_model=ResponseModel)
async def get_rooms(
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get all rooms"""
    rooms_result = await session.execute(select(Room).order_by(Room.created_at))
    rooms = rooms_result.scalars().all()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["rooms_listed"],
        data={"rooms": [RoomResponse.from_orm(room) for room in rooms]}
    )

@router.get("/rooms/{room_id}", response_model=ResponseModel)
async def get_room(
    room_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get specific room by ID"""
    room_result = await session.execute(select(Room).where(Room.id == room_id))
    room = room_result.scalar_one_or_none()
    
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["room_not_found"]
        )
    
    return ResponseModel(
        success=True,
        message="تم جلب بيانات الغرفة بنجاح",
        data={"room": RoomResponse.from_orm(room)}
    )

@router.post("/rooms", response_model=ResponseModel)
async def create_room(
    room_data: RoomCreate,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Create new room"""
    new_room = Room(
        name=room_data.name,
        description=room_data.description
    )
    
    session.add(new_room)
    await session.commit()
    await session.refresh(new_room)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["room_created"],
        data={"room": RoomResponse.from_orm(new_room)}
    )

@router.put("/rooms/{room_id}", response_model=ResponseModel)
async def update_room(
    room_id: int,
    room_updates: RoomUpdate,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Update room information"""
    room_result = await session.execute(select(Room).where(Room.id == room_id))
    room = room_result.scalar_one_or_none()
    
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["room_not_found"]
        )
    
    # Update room data
    for field, value in room_updates.dict(exclude_unset=True).items():
        if hasattr(room, field):
            setattr(room, field, value)
    
    await session.commit()
    await session.refresh(room)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["room_updated"],
        data={"room": RoomResponse.from_orm(room)}
    )

@router.delete("/rooms/{room_id}", response_model=ResponseModel)
async def delete_room(
    room_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Delete room"""
    room_result = await session.execute(select(Room).where(Room.id == room_id))
    room = room_result.scalar_one_or_none()
    
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["room_not_found"]
        )
    
    # Check if room is assigned to any doctor
    doctors_result = await session.execute(
        select(Doctor).where(Doctor.assigned_room_id == room_id)
    )
    
    if doctors_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["room_assigned"]
        )
    
    await session.delete(room)
    await session.commit()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["room_deleted"],
        data={"room_id": room_id}
    )

# Doctor endpoints
@router.get("/doctors", response_model=ResponseModel)
async def get_doctors(
    include_inactive: bool = False,
    current_user: User = Depends(get_current_staff_or_student),  # Allow both staff and students
    session: AsyncSession = Depends(get_db)
):
    """Get all doctors with their assigned rooms (optionally include inactive)"""
    query = select(Doctor).options(selectinload(Doctor.assigned_room))
    
    # Only filter by active status if include_inactive is False
    if not include_inactive:
        query = query.where(Doctor.is_active == True)
    
    query = query.order_by(Doctor.created_at)
    doctors_result = await session.execute(query)
    doctors = doctors_result.scalars().all()

    # Transform to expected format
    doctors_data = []
    for doctor in doctors:
        doctor_data = {
            "id": doctor.id,
            "name": doctor.name,
            "assigned_room_id": doctor.assigned_room_id,
            "is_active": doctor.is_active,  # Use is_active to match frontend
            "created_at": doctor.created_at.isoformat() if doctor.created_at else None,
            "updated_at": doctor.updated_at.isoformat() if doctor.updated_at else None
        }
        
        # Include room information if available
        if doctor.assigned_room:
            doctor_data["assigned_room"] = {
                "id": doctor.assigned_room.id,
                "name": doctor.assigned_room.name,
                "is_available": doctor.assigned_room.is_available
            }
        
        doctors_data.append(doctor_data)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["doctors_retrieved"],
        data={"doctors": doctors_data}
    )

@router.get("/doctors/{doctor_id}", response_model=ResponseModel)
async def get_doctor(
    doctor_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get specific doctor by ID"""
    doctor_result = await session.execute(
        select(Doctor)
        .options(selectinload(Doctor.assigned_room))
        .where(Doctor.id == doctor_id)
    )
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    doctor_with_room = DoctorWithRoom(
        id=doctor.id,
        name=doctor.name,
        assigned_room_id=doctor.assigned_room_id,
        is_active=doctor.is_active,
        created_at=doctor.created_at,
        updated_at=doctor.updated_at,
        assigned_room=doctor.assigned_room
    )
    
    return ResponseModel(
        success=True,
        message="تم جلب بيانات الطبيب بنجاح",
        data={"doctor": doctor_with_room}
    )

@router.post("/doctors", response_model=ResponseModel)
async def create_doctor(
    doctor_data: DoctorCreate,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Create new doctor"""
    # Check if room exists
    room_result = await session.execute(select(Room).where(Room.id == doctor_data.assigned_room_id))
    room = room_result.scalar_one_or_none()
    
    if not room:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=ERROR_MESSAGES["invalid_room"]
        )
    
    new_doctor = Doctor(
        name=doctor_data.name,
        assigned_room_id=doctor_data.assigned_room_id,
        is_active=True
    )
    
    session.add(new_doctor)
    await session.commit()
    await session.refresh(new_doctor)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["doctor_created"],
        data={"doctor": DoctorResponse.from_orm(new_doctor)}
    )

@router.put("/doctors/{doctor_id}", response_model=ResponseModel)
async def update_doctor(
    doctor_id: int,
    doctor_updates: DoctorUpdate,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Update doctor information"""
    doctor_result = await session.execute(select(Doctor).where(Doctor.id == doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    # If room is being updated, check if it exists
    if doctor_updates.assigned_room_id:
        room_result = await session.execute(select(Room).where(Room.id == doctor_updates.assigned_room_id))
        if not room_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=ERROR_MESSAGES["invalid_room"]
            )
    
    # Update doctor data
    for field, value in doctor_updates.dict(exclude_unset=True).items():
        if hasattr(doctor, field):
            setattr(doctor, field, value)
    
    await session.commit()
    await session.refresh(doctor)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["doctor_updated"],
        data={"doctor": DoctorResponse.from_orm(doctor)}
    )

@router.delete("/doctors/{doctor_id}", response_model=ResponseModel)
async def delete_doctor(
    doctor_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Delete doctor"""
    doctor_result = await session.execute(select(Doctor).where(Doctor.id == doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    await session.delete(doctor)
    await session.commit()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["doctor_deleted"],
        data={"doctor_id": doctor_id}
    )

@router.patch("/doctors/{doctor_id}/deactivate", response_model=ResponseModel)
async def deactivate_doctor(
    doctor_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Deactivate doctor (set is_active to false)"""
    doctor_result = await session.execute(select(Doctor).where(Doctor.id == doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    # Deactivate doctor
    doctor.is_active = False
    await session.commit()
    
    return ResponseModel(
        success=True,
        message="تم إلغاء تفعيل الطبيب بنجاح",
        data={"doctor_id": doctor_id, "name": doctor.name}
    )

@router.patch("/doctors/{doctor_id}/activate", response_model=ResponseModel)
async def activate_doctor(
    doctor_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Activate doctor (set is_active to true)"""
    doctor_result = await session.execute(select(Doctor).where(Doctor.id == doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    # Activate doctor
    doctor.is_active = True
    await session.commit()
    
    return ResponseModel(
        success=True,
        message="تم تفعيل الطبيب بنجاح",
        data={"doctor_id": doctor_id, "name": doctor.name}
    )

# Availability endpoints
@router.get("/doctors/{doctor_id}/availability", response_model=ResponseModel)
async def get_doctor_availability(
    doctor_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get doctor availability schedule"""
    availability_result = await session.execute(
        select(Availability).where(Availability.doctor_id == doctor_id).order_by(Availability.day_of_week)
    )
    availabilities = availability_result.scalars().all()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["availability_listed"],
        data={"availabilities": [AvailabilityResponse.from_orm(avail) for avail in availabilities]}
    )

@router.post("/doctors/{doctor_id}/availability", response_model=ResponseModel)
async def create_doctor_availability(
    doctor_id: int,
    availability_data: AvailabilityCreate,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Create doctor availability schedule"""
    # Check if doctor exists
    doctor_result = await session.execute(select(Doctor).where(Doctor.id == doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    new_availability = Availability(
        doctor_id=doctor_id,
        day_of_week=availability_data.day_of_week,
        start_time=availability_data.start_time,
        end_time=availability_data.end_time
    )
    
    session.add(new_availability)
    await session.commit()
    await session.refresh(new_availability)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["availability_created"],
        data={"availability": AvailabilityResponse.from_orm(new_availability)}
    )

@router.put("/availability/{availability_id}", response_model=ResponseModel)
async def update_availability(
    availability_id: int,
    availability_updates: AvailabilityUpdate,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Update availability schedule"""
    availability_result = await session.execute(select(Availability).where(Availability.id == availability_id))
    availability = availability_result.scalar_one_or_none()
    
    if not availability:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["availability_not_found"]
        )
    
    # Update availability data
    for field, value in availability_updates.dict(exclude_unset=True).items():
        if hasattr(availability, field):
            setattr(availability, field, value)
    
    await session.commit()
    await session.refresh(availability)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["availability_updated"],
        data={"availability": AvailabilityResponse.from_orm(availability)}
    )

@router.delete("/availability/{availability_id}", response_model=ResponseModel)
async def delete_availability(
    availability_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Delete availability schedule"""
    availability_result = await session.execute(select(Availability).where(Availability.id == availability_id))
    availability = availability_result.scalar_one_or_none()
    
    if not availability:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["availability_not_found"]
        )
    
    await session.delete(availability)
    await session.commit()
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["availability_deleted"],
        data={"availability_id": availability_id}
    )

# NEW: Doctor Availability Slots Management
# These endpoints manage predefined time slots that students can book from

@router.get("/doctors/{doctor_id}/availability-slots", response_model=ResponseModel)
async def get_doctor_availability_slots(
    doctor_id: int,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get availability slots for a doctor (with optional date range)"""
    
    # Check if doctor exists
    doctor_result = await session.execute(select(Doctor).where(Doctor.id == doctor_id))
    doctor = doctor_result.scalar_one_or_none()
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["doctor_not_found"]
        )
    
    # Build query for availability slots
    query = select(DoctorAvailabilitySlot).where(
        DoctorAvailabilitySlot.doctor_id == doctor_id,
        DoctorAvailabilitySlot.is_active == True
    )
    
    # Add date range filter if provided
    if start_date:
        query = query.where(DoctorAvailabilitySlot.date >= start_date)
    if end_date:
        query = query.where(DoctorAvailabilitySlot.date <= end_date)
    
    query = query.order_by(DoctorAvailabilitySlot.date, DoctorAvailabilitySlot.time_slot)
    
    slots_result = await session.execute(query)
    slots = slots_result.scalars().all()
    
    # Transform to response format
    slots_data = []
    for slot in slots:
        slots_data.append({
            "id": slot.id,
            "doctor_id": slot.doctor_id,
            "date": slot.date.isoformat(),
            "time_slot": slot.time_slot.isoformat(),
            "is_available": slot.is_available,
            "is_active": slot.is_active,
            "created_at": slot.created_at.isoformat() if slot.created_at else None
        })
    
    return ResponseModel(
        success=True,
        message="تم جلب الأوقات المتاحة بنجاح",
        data={"availability_slots": slots_data}
    )

@router.post("/doctors/{doctor_id}/availability-slots", response_model=ResponseModel)
async def create_availability_slots(
    doctor_id: int,
    slots_data: dict,  # Will accept list of slots or slot creation request
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Create availability slots for a doctor"""
    
    try:
        # Check if doctor exists
        doctor_result = await session.execute(select(Doctor).where(Doctor.id == doctor_id))
        doctor = doctor_result.scalar_one_or_none()
        
        if not doctor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=ERROR_MESSAGES["doctor_not_found"]
            )
        
        created_slots = []
        
        # Handle bulk creation or single slot creation
        if isinstance(slots_data, dict) and 'slots' in slots_data:
            # Bulk creation
            print(f"🔧 Bulk creation with {len(slots_data['slots'])} slots")
            for slot_info in slots_data['slots']:
                # Convert string dates/times to proper Python objects
                slot_date = date.fromisoformat(slot_info['date']) if isinstance(slot_info['date'], str) else slot_info['date']
                slot_time = datetime.fromisoformat(slot_info['time_slot'].replace('Z', '+00:00')) if isinstance(slot_info['time_slot'], str) else slot_info['time_slot']
                
                slot = DoctorAvailabilitySlot(
                    doctor_id=doctor_id,
                    date=slot_date,
                    time_slot=slot_time,
                    is_available=True,
                    is_active=True
                )
                session.add(slot)
                created_slots.append(slot)
        else:
            # Single slot creation - FIXED with proper data type conversion
            print(f"🔧 Single slot creation with data: {slots_data}")
            
            # Handle both possible data structures
            date_field = slots_data.get('date') or slots_data.get('slotData', {}).get('date')
            time_field = slots_data.get('time_slot') or slots_data.get('slotData', {}).get('time_slot')
            
            if not date_field or not time_field:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Both 'date' and 'time_slot' are required"
                )
            
            # Convert string dates to proper Python date/datetime objects
            slot_date = date.fromisoformat(date_field) if isinstance(date_field, str) else date_field
            slot_time = datetime.fromisoformat(time_field.replace('Z', '+00:00')) if isinstance(time_field, str) else time_field
            
            print(f"🔧 Creating slot: date={slot_date} ({type(slot_date)}), time_slot={slot_time} ({type(slot_time)})")
            
            slot = DoctorAvailabilitySlot(
                doctor_id=doctor_id,
                date=slot_date,
                time_slot=slot_time,
                is_available=True,
                is_active=True
            )
            session.add(slot)
            created_slots.append(slot)
        
        await session.commit()
        
        # Refresh to get IDs
        for slot in created_slots:
            await session.refresh(slot)
        
        print(f"✅ Successfully created {len(created_slots)} slots")
        
        return ResponseModel(
            success=True,
            message=f"تم إنشاء {len(created_slots)} وقت متاح بنجاح",
            data={
                "doctor_id": doctor_id,
                "created_slots": [
                    {
                        "id": slot.id,
                        "date": slot.date.isoformat(),
                        "time_slot": slot.time_slot.isoformat(),
                        "is_available": slot.is_available
                    } for slot in created_slots
                ]
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error creating availability slots: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"خطأ في إنشاء الأوقات المتاحة: {str(e)}"
        )

@router.delete("/availability-slots/{slot_id}", response_model=ResponseModel)
async def delete_availability_slot(
    slot_id: int,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Delete (deactivate) an availability slot"""
    
    slot_result = await session.execute(
        select(DoctorAvailabilitySlot).where(DoctorAvailabilitySlot.id == slot_id)
    )
    slot = slot_result.scalar_one_or_none()
    
    if not slot:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="الوقت المحدد غير موجود"
        )
    
    # Check if slot is already booked
    if not slot.is_available:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="لا يمكن حذف وقت محجوز مسبقاً"
        )
    
    # Deactivate the slot instead of deleting
    slot.is_active = False
    await session.commit()
    
    return ResponseModel(
        success=True,
        message="تم إلغاء الوقت المحدد بنجاح",
        data={"slot_id": slot_id}
    )
