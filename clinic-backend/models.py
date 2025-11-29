import enum
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum, Time, Text, Date
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

# Enums for better type safety
class UserRole(str, enum.Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    STAFF = "STAFF"
    STUDENT = "STUDENT"

class DayOfWeek(str, enum.Enum):
    MON = "MON"
    TUE = "TUE"
    WED = "WED"
    THU = "THU"
    FRI = "FRI"
    SAT = "SAT"
    SUN = "SUN"

class AppointmentStatus(str, enum.Enum):
    PENDING = "PENDING"
    CONFIRMED = "CONFIRMED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

class PaymentStatus(str, enum.Enum):
    UNPAID = "UNPAID"
    PAID = "PAID"

class PaymentMethod(str, enum.Enum):
    CASH = "CASH"
    VISA = "VISA"
    NONE = "NONE"

# User Model
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False)
    full_name = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    staff_permission = relationship("StaffPermission", back_populates="user", uselist=False)
    student_appointments = relationship("Appointment", foreign_keys="Appointment.student_id", back_populates="student")

# StaffPermission Model
class StaffPermission(Base):
    __tablename__ = "staff_permissions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    can_view_calendar = Column(Boolean, default=False)
    can_process_payment = Column(Boolean, default=False)
    can_manage_schedules = Column(Boolean, default=False)
    can_cancel_booking = Column(Boolean, default=False)
    
    # Relationships
    user = relationship("User", back_populates="staff_permission")

# Room Model
class Room(Base):
    __tablename__ = "rooms"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)  # Arabic room names
    description = Column(Text)  # Arabic description
    is_available = Column(Boolean, default=True)  # Room availability status
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    doctors = relationship("Doctor", back_populates="assigned_room")

# Doctor Model
class Doctor(Base):
    __tablename__ = "doctors"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)  # Arabic doctor names
    assigned_room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    assigned_room = relationship("Room", back_populates="doctors")
    availabilities = relationship("Availability", back_populates="doctor", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="doctor")
    availability_slots = relationship("DoctorAvailabilitySlot", back_populates="doctor", cascade="all, delete-orphan")

# Availability Model
class Availability(Base):
    __tablename__ = "availabilities"
    
    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    day_of_week = Column(Enum(DayOfWeek), nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    doctor = relationship("Doctor", back_populates="availabilities")

# Doctor Availability Slot Model - NEW
class DoctorAvailabilitySlot(Base):
    __tablename__ = "doctor_availability_slots"
    
    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    date = Column(Date, nullable=False)
    time_slot = Column(DateTime(timezone=True), nullable=False)
    is_available = Column(Boolean, default=True)  # True = available for booking, False = booked/unavailable
    is_active = Column(Boolean, default=True)     # True = slot is active, False = disabled by admin
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    doctor = relationship("Doctor", back_populates="availability_slots")
    appointments = relationship("Appointment", back_populates="availability_slot")

# Appointment Model
class Appointment(Base):
    __tablename__ = "appointments"
    
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    availability_slot_id = Column(Integer, ForeignKey("doctor_availability_slots.id"), nullable=True)  # NEW: Link to predefined slot
    time_slot = Column(DateTime(timezone=True), nullable=False)
    status = Column(Enum(AppointmentStatus), default=AppointmentStatus.PENDING)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.UNPAID)
    payment_method = Column(Enum(PaymentMethod), default=PaymentMethod.NONE)
    payment_amount = Column(Integer, default=0)  # Amount in cents
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    student = relationship("User", foreign_keys=[student_id], back_populates="student_appointments")
    doctor = relationship("Doctor", back_populates="appointments")
    availability_slot = relationship("DoctorAvailabilitySlot", back_populates="appointments")
