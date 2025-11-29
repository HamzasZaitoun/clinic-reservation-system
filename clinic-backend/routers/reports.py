import io
import pandas as pd
from datetime import datetime, timedelta, date
from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status, Response, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, and_
from sqlalchemy.orm import selectinload
from database import get_db
from models import User, Doctor, Appointment, Room, AppointmentStatus, PaymentStatus, PaymentMethod, UserRole
from schemas import (
    ResponseModel, StatsResponse, ExcelExportResponse
)
from auth import get_current_staff, check_staff_permission, ERROR_MESSAGES
from config import settings

router = APIRouter(tags=["Reports and Analytics"])

# Arabic messages
SUCCESS_MESSAGES = {
    "stats_retrieved": "تم جلب الإحصائيات بنجاح",
    "export_generated": "تم إنشاء ملف Excel بنجاح",
    "report_generated": "تم إنشاء التقرير بنجاح"
}

ERROR_MESSAGES = {
    "export_failed": "فشل في إنشاء ملف Excel",
    "no_data": "لا توجد بيانات للتصدير",
    "unauthorized_action": "غير مصرح لك بهذا الإجراء"
}

# Add a public test endpoint
@router.get("/test", tags=["Test"])
async def reports_test():
    """Test endpoint to verify reports router is working"""
    return ResponseModel(
        success=True,
        message="Reports router is working",
        data={"test": True}
    )

@router.get("/stats", response_model=ResponseModel)
async def get_clinic_statistics(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get clinic statistics and analytics"""
    
    # Check if user has calendar viewing permission
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Set default date range (last 30 days) if not provided
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get all statistics - simplified approach to avoid errors
    
    # Use the original simple queries first
    total_appointments_result = await session.execute(
        select(func.count(Appointment.id)).where(
            and_(
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        )
    )
    total_appointments = total_appointments_result.scalar() or 0
    
    # Get appointments by status with individual queries (original approach)
    pending_appointments_result = await session.execute(
        select(func.count(Appointment.id)).where(
            and_(
                Appointment.status == AppointmentStatus.PENDING,
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        )
    )
    pending_appointments = pending_appointments_result.scalar() or 0
    
    confirmed_appointments_result = await session.execute(
        select(func.count(Appointment.id)).where(
            and_(
                Appointment.status == AppointmentStatus.CONFIRMED,
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        )
    )
    confirmed_appointments = confirmed_appointments_result.scalar() or 0
    
    completed_appointments_result = await session.execute(
        select(func.count(Appointment.id)).where(
            and_(
                Appointment.status == AppointmentStatus.COMPLETED,
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        )
    )
    completed_appointments = completed_appointments_result.scalar() or 0
    
    cancelled_appointments_result = await session.execute(
        select(func.count(Appointment.id)).where(
            and_(
                Appointment.status == AppointmentStatus.CANCELLED,
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        )
    )
    cancelled_appointments = cancelled_appointments_result.scalar() or 0
    
    # Get total revenue
    total_revenue_result = await session.execute(
        select(func.sum(Appointment.payment_amount)).where(
            and_(
                Appointment.payment_status == PaymentStatus.PAID,
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        )
    )
    total_revenue = float(total_revenue_result.scalar() or 0)
    
    # Get today's appointments
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())
    today_appointments_result = await session.execute(
        select(func.count(Appointment.id)).where(
            and_(
                Appointment.time_slot >= today_start,
                Appointment.time_slot <= today_end
            )
        )
    )
    today_appointments = today_appointments_result.scalar() or 0
    
    # Get active staff count
    active_staff_result = await session.execute(
        select(func.count(User.id)).where(User.role.in_([UserRole.STAFF, UserRole.SUPER_ADMIN]))
    )
    active_staff = active_staff_result.scalar() or 0
    
    # Get top doctor
    top_doctor_query = select(
        Appointment.doctor_id,
        func.count(Appointment.id).label('appointment_count'),
        func.sum(Appointment.payment_amount).label('total_revenue')
    ).where(
        and_(
            Appointment.time_slot >= start_datetime,
            Appointment.time_slot <= end_datetime
        )
    ).group_by(Appointment.doctor_id).order_by(desc('appointment_count')).limit(1)
    
    top_doctor_result = await session.execute(top_doctor_query)
    top_doctor_data = top_doctor_result.first()
    
    top_doctor = None
    if top_doctor_data and top_doctor_data.doctor_id:
        doctor_result = await session.execute(
            select(Doctor.name).where(Doctor.id == top_doctor_data.doctor_id)
        )
        doctor_name = doctor_result.scalar()
        
        top_doctor = {
            "doctor_name": doctor_name or "غير محدد",
            "appointment_count": top_doctor_data.appointment_count or 0,
            "total_revenue": float(top_doctor_data.total_revenue or 0)
        }
    
    # Get monthly trends - simplified
    monthly_trends = []
    for i in range(6):  # Last 6 months
        month_start = date.today().replace(day=1) - timedelta(days=30*i)
        month_end = min(
            month_start.replace(month=month_start.month + 1, day=1) - timedelta(days=1),
            date.today()
        )
        
        month_start_dt = datetime.combine(month_start, datetime.min.time())
        month_end_dt = datetime.combine(month_end, datetime.max.time())
        
        month_count_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.time_slot >= month_start_dt,
                    Appointment.time_slot <= month_end_dt
                )
            )
        )
        month_count = month_count_result.scalar() or 0
        
        monthly_trends.append({
            "month": month_start.strftime("%Y-%m"),
            "appointments": month_count,
            "date": month_start.isoformat()
        })
    
    # Get doctor performance - simplified
    doctor_performance_query = select(
        Appointment.doctor_id,
        func.count(Appointment.id).label('appointment_count'),
        func.sum(Appointment.payment_amount).label('total_revenue')
    ).where(
        and_(
            Appointment.time_slot >= start_datetime,
            Appointment.time_slot <= end_datetime
        )
    ).group_by(Appointment.doctor_id).order_by(desc('appointment_count')).limit(10)
    
    doctor_performance_result = await session.execute(doctor_performance_query)
    doctor_performance = []
    
    for perf in doctor_performance_result.all():
        if perf.doctor_id:
            doctor_result = await session.execute(
                select(Doctor.name).where(Doctor.id == perf.doctor_id)
            )
            doctor_name = doctor_result.scalar()
            
            doctor_performance.append({
                "doctor_id": perf.doctor_id,
                "doctor_name": doctor_name or "غير محدد",
                "appointment_count": perf.appointment_count or 0,
                "total_revenue": float(perf.total_revenue or 0)
            })
    
    # Prepare final response data
    stats_response = {
        "total_appointments": total_appointments,
        "pending_appointments": pending_appointments,
        "confirmed_appointments": confirmed_appointments,
        "completed_appointments": completed_appointments,
        "cancelled_appointments": cancelled_appointments,
        "total_revenue": total_revenue,
        "today_appointments": today_appointments,
        "active_staff": active_staff,
        "top_doctor": top_doctor,
        "monthly_trends": monthly_trends,
        "doctor_performance": doctor_performance,
        "date_range": {
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat()
        }
    }
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["stats_retrieved"],
        data={"statistics": stats_response}
    )

@router.get("/export/excel")
async def export_appointments_excel(
    start_date: Optional[date] = Query(None, description="تاريخ البداية"),
    end_date: Optional[date] = Query(None, description="تاريخ النهاية"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Export appointments data to Excel file"""
    
    # Check if user has calendar viewing permission
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Set default date range (last 30 days) if not provided
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get appointments with all details
    appointments_result = await session.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.student),
            selectinload(Appointment.doctor).selectinload(Doctor.assigned_room)
        )
        .where(
            and_(
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        )
        .order_by(Appointment.time_slot)
    )
    appointments = appointments_result.scalars().all()
    
    if not appointments:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=ERROR_MESSAGES["no_data"]
        )
    
    # Prepare data for Excel export
    export_data = []
    for appointment in appointments:
        export_data.append({
            "معرف الموعد": appointment.id,
            "اسم الطالب": appointment.student.full_name,
            "البريد الإلكتروني": appointment.student.email,
            "اسم الطبيب": appointment.doctor.name,
            "الغرفة": appointment.doctor.assigned_room.name if appointment.doctor.assigned_room else "غير محدد",
            "تاريخ ووقت الموعد": appointment.time_slot.strftime("%Y-%m-%d %H:%M"),
            "حالة الموعد": appointment.status.value,
            "حالة الدفع": appointment.payment_status.value,
            "طريقة الدفع": appointment.payment_method.value if appointment.payment_method != PaymentMethod.NONE else "غير محدد",
            "مبلغ الدفع": appointment.payment_amount / 100,  # Convert from cents to dollars
            "ملاحظات": appointment.notes or "لا توجد",
            "تاريخ الإنشاء": appointment.created_at.strftime("%Y-%m-%d %H:%M")
        })
    
    try:
        # Create DataFrame
        df = pd.DataFrame(export_data)
        
        # Create Excel file in memory
        output = io.BytesIO()
        
        # Create Excel writer with xlsxwriter engine
        with pd.ExcelWriter(output, engine='xlsxwriter') as writer:
            df.to_excel(writer, sheet_name='المواعيد', index=False)
            
            # Get the workbook and worksheet objects
            workbook = writer.book
            worksheet = writer.sheets['المواعيد']
            
            # Add header formatting
            header_format = workbook.add_format({
                'bold': True,
                'text_wrap': True,
                'valign': 'top',
                'fg_color': '#4472C4',
                'font_color': 'white',
                'border': 1
            })
            
            # Write headers with formatting
            for col_num, value in enumerate(df.columns.values):
                worksheet.write(0, col_num, value, header_format)
            
            # Auto-adjust column widths
            for i, col in enumerate(df.columns):
                column_len = max(df[col].astype(str).str.len().max(), len(col)) + 2
                worksheet.set_column(i, i, column_len)
            
            # Add data formatting
            data_format = workbook.add_format({
                'border': 1,
                'valign': 'top'
            })
            
            # Apply data formatting
            for row in range(1, len(df) + 1):
                for col in range(len(df.columns)):
                    worksheet.write(row, col, df.iloc[row-1, col], data_format)
        
        # Prepare response
        output.seek(0)
        filename = f"clinic_appointments_{start_date}_{end_date}.xlsx"
        
        headers = {
            "Content-Disposition": f"attachment; filename={filename}",
            "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        }
        
        return Response(
            content=output.getvalue(),
            headers=headers,
            status_code=200
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=ERROR_MESSAGES["export_failed"]
        )

@router.get("/financial-report", response_model=ResponseModel)
async def get_financial_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get detailed financial report"""
    
    # Check if user has payment processing permission
    if not await check_staff_permission("can_process_payment", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Set default date range (current month) if not provided
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date.replace(day=1)
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get payment statistics by method
    payment_methods_stats = {}
    for method in PaymentMethod:
        if method == PaymentMethod.NONE:
            continue
            
        method_revenue_result = await session.execute(
            select(func.sum(Appointment.payment_amount)).where(
                and_(
                    Appointment.payment_method == method,
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        revenue = method_revenue_result.scalar() or 0
        
        method_count_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.payment_method == method,
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        count = method_count_result.scalar() or 0
        
        payment_methods_stats[method.value] = {
            "revenue": revenue,
            "count": count,
            "average": revenue / count if count > 0 else 0
        }
    
    # Get daily revenue for the period
    daily_revenue = {}
    current_date = start_date
    while current_date <= end_date:
        day_start = datetime.combine(current_date, datetime.min.time())
        day_end = datetime.combine(current_date, datetime.max.time())
        
        day_revenue_result = await session.execute(
            select(func.sum(Appointment.payment_amount)).where(
                and_(
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= day_start,
                    Appointment.time_slot <= day_end
                )
            )
        )
        revenue = day_revenue_result.scalar() or 0
        
        daily_revenue[current_date.isoformat()] = revenue
        current_date += timedelta(days=1)
    
    total_revenue = sum(daily_revenue.values())
    total_transactions = sum(stats["count"] for stats in payment_methods_stats.values())
    
    financial_report = {
        "period": {
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat()
        },
        "summary": {
            "total_revenue": total_revenue,
            "total_transactions": total_transactions,
            "average_transaction": total_revenue / total_transactions if total_transactions > 0 else 0
        },
        "payment_methods": payment_methods_stats,
        "daily_revenue": daily_revenue,
        "generated_by": current_user.full_name,
        "generated_at": datetime.now().isoformat()
    }
    
    return ResponseModel(
        success=True,
        message="تم إنشاء التقرير المالي بنجاح",
        data={"financial_report": financial_report}
    )

@router.get("/doctor-performance", response_model=ResponseModel)
async def get_doctor_performance_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get detailed doctor performance report"""
    
    # Check if user has calendar viewing permission
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Set default date range (last 30 days) if not provided
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get all doctors with their performance
    doctors_result = await session.execute(
        select(Doctor).options(selectinload(Doctor.assigned_room))
    )
    doctors = doctors_result.scalars().all()
    
    doctor_performance = []
    
    for doctor in doctors:
        # Get appointment statistics for this doctor
        total_appointments_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.doctor_id == doctor.id,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        total_appointments = total_appointments_result.scalar() or 0
        
        # Get revenue for this doctor
        revenue_result = await session.execute(
            select(func.sum(Appointment.payment_amount)).where(
                and_(
                    Appointment.doctor_id == doctor.id,
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        revenue = revenue_result.scalar() or 0
        
        # Get appointments by status
        status_breakdown = {}
        for status in AppointmentStatus:
            status_count_result = await session.execute(
                select(func.count(Appointment.id)).where(
                    and_(
                        Appointment.doctor_id == doctor.id,
                        Appointment.status == status,
                        Appointment.time_slot >= start_datetime,
                        Appointment.time_slot <= end_datetime
                    )
                )
            )
            status_breakdown[status.value] = status_count_result.scalar() or 0
        
        doctor_performance.append({
            "doctor_name": doctor.name,
            "room_name": doctor.assigned_room.name if doctor.assigned_room else "غير محدد",
            "total_appointments": total_appointments,
            "total_revenue": revenue,
            "status_breakdown": status_breakdown,
            "average_revenue_per_appointment": revenue / total_appointments if total_appointments > 0 else 0
        })
    
    # Sort by total appointments
    doctor_performance.sort(key=lambda x: x["total_appointments"], reverse=True)
    
    performance_report = {
        "period": {
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat()
        },
        "doctors_performance": doctor_performance,
        "summary": {
            "total_doctors": len(doctors),
            "total_appointments": sum(doc["total_appointments"] for doc in doctor_performance),
            "total_revenue": sum(doc["total_revenue"] for doc in doctor_performance),
            "top_performer": doctor_performance[0] if doctor_performance else None
        },
        "generated_by": current_user.full_name,
        "generated_at": datetime.now().isoformat()
    }
    
    return ResponseModel(
        success=True,
        message="تم إنشاء تقرير أداء الأطباء بنجاح",
        data={"performance_report": performance_report}
    )

@router.get("/appointments", response_model=ResponseModel)
async def get_appointments_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    doctor_id: Optional[int] = None,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get appointments report by status and doctor"""
    
    # Check if user has calendar viewing permission
    if not await check_staff_permission("can_view_calendar", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Set default date range (last 30 days) if not provided
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get appointments by status
    status_breakdown = {}
    for status in AppointmentStatus:
        count_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.status == status,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        status_breakdown[status.value] = count_result.scalar() or 0
    
    # Get appointments by doctor
    doctor_breakdown = []
    doctors_result = await session.execute(
        select(Doctor)
    )
    doctors = doctors_result.scalars().all()
    
    for doctor in doctors:
        doctor_count_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.doctor_id == doctor.id,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        count = doctor_count_result.scalar() or 0
        
        doctor_breakdown.append({
            "doctor_name": doctor.name,
            "count": count
        })
    
    # Sort by count
    doctor_breakdown.sort(key=lambda x: x["count"], reverse=True)
    
    appointments_report = {
        "period": {
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat()
        },
        "by_status": [
            {"status": status, "count": count} 
            for status, count in status_breakdown.items()
        ],
        "by_doctor": doctor_breakdown,
        "total_appointments": sum(status_breakdown.values()),
        "generated_by": current_user.full_name,
        "generated_at": datetime.now().isoformat()
    }
    
    return ResponseModel(
        success=True,
        message="تم إنشاء تقرير المواعيد بنجاح",
        data={"appointments_report": appointments_report}
    )

@router.get("/revenue", response_model=ResponseModel)
async def get_revenue_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get revenue report by month and payment method"""
    
    # Check if user has payment processing permission
    if not await check_staff_permission("can_process_payment", current_user, session):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=ERROR_MESSAGES["unauthorized_action"]
        )
    
    # Set default date range (last 6 months) if not provided
    if not end_date:
        end_date = date.today()
    if not start_date:
        start_date = end_date - timedelta(days=180)
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get revenue by month
    monthly_revenue = []
    current_date = start_date.replace(day=1)
    
    while current_date <= end_date:
        month_start = current_date
        month_end = (month_start.replace(day=1) + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        
        # Get total revenue for this month
        revenue_result = await session.execute(
            select(func.sum(Appointment.payment_amount)).where(
                and_(
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= datetime.combine(month_start, datetime.min.time()),
                    Appointment.time_slot <= datetime.combine(month_end, datetime.max.time())
                )
            )
        )
        revenue = revenue_result.scalar() or 0
        
        # Get appointment count for this month
        count_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= datetime.combine(month_start, datetime.min.time()),
                    Appointment.time_slot <= datetime.combine(month_end, datetime.max.time())
                )
            )
        )
        count = count_result.scalar() or 0
        
        monthly_revenue.append({
            "month": month_start.strftime("%Y-%m"),
            "revenue": revenue,
            "appointment_count": count
        })
        
        # Move to next month
        if month_end.month == 12:
            current_date = month_end.replace(year=month_end.year + 1, month=1, day=1)
        else:
            current_date = month_end.replace(month=month_end.month + 1, day=1)
    
    # Get revenue by payment method
    payment_methods_revenue = []
    for method in PaymentMethod:
        if method == PaymentMethod.NONE:
            continue
            
        method_revenue_result = await session.execute(
            select(func.sum(Appointment.payment_amount)).where(
                and_(
                    Appointment.payment_method == method,
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        revenue = method_revenue_result.scalar() or 0
        
        payment_methods_revenue.append({
            "method": method.value,
            "amount": revenue
        })
    
    revenue_report = {
        "period": {
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat()
        },
        "by_month": monthly_revenue,
        "payment_methods": payment_methods_revenue,
        "total_revenue": sum(method["amount"] for method in payment_methods_revenue),
        "generated_by": current_user.full_name,
        "generated_at": datetime.now().isoformat()
    }
    
    return ResponseModel(
        success=True,
        message="تم إنشاء تقرير الإيرادات بنجاح",
        data={"revenue_report": revenue_report}
    )

# Helper functions for advanced statistics
async def get_monthly_trends(start_date: date, end_date: date, session: AsyncSession) -> Dict[str, Any]:
    """Get monthly appointment trends"""
    monthly_data = {}
    
    current_date = start_date.replace(day=1)  # First day of start month
    while current_date <= end_date:
        month_end = min(
            (current_date.replace(month=current_date.month + 1, day=1) if current_date.month < 12 
             else current_date.replace(year=current_date.year + 1, month=1, day=1)) - timedelta(days=1),
            end_date
        )
        
        # Get appointments for this month
        month_start_dt = datetime.combine(current_date, datetime.min.time())
        month_end_dt = datetime.combine(month_end, datetime.max.time())
        
        count_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.time_slot >= month_start_dt,
                    Appointment.time_slot <= month_end_dt
                )
            )
        )
        monthly_count = count_result.scalar() or 0
        
        monthly_data[current_date.strftime("%Y-%m")] = {
            "month": current_date.strftime("%Y-%m"),
            "appointments": monthly_count,
            "date": current_date.isoformat()
        }
        
        # Move to next month
        if current_date.month == 12:
            current_date = current_date.replace(year=current_date.year + 1, month=1, day=1)
        else:
            current_date = current_date.replace(month=current_date.month + 1, day=1)
    
    return {"monthly_trends": list(monthly_data.values())}

async def get_doctor_performance(start_date: date, end_date: date, session: AsyncSession) -> Dict[str, Any]:
    """Get doctor performance statistics"""
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get doctor performance data
    performance_query = select(
        Appointment.doctor_id,
        func.count(Appointment.id).label('total_appointments'),
        func.sum(Appointment.payment_amount).label('total_revenue')
    ).where(
        and_(
            Appointment.time_slot >= start_datetime,
            Appointment.time_slot <= end_datetime
        )
    ).group_by(Appointment.doctor_id)
    
    performance_result = await session.execute(performance_query)
    performance_data = performance_result.all()
    
    # Get doctor names
    doctor_performance = []
    for perf in performance_data:
        doctor_result = await session.execute(
            select(Doctor).where(Doctor.id == perf.doctor_id)
        )
        doctor = doctor_result.scalar_one_or_none()
        
        if doctor:
            doctor_performance.append({
                "doctor_id": perf.doctor_id,
                "doctor_name": doctor.name,
                "total_appointments": perf.total_appointments or 0,
                "total_revenue": float(perf.total_revenue or 0)
            })
    
    return {"doctor_performance": doctor_performance}

# Missing endpoints that frontend expects
@router.get("/advanced-stats", response_model=ResponseModel)
async def get_advanced_statistics(
    start_date: Optional[date] = Query(None, description="تاريخ البداية"),
    end_date: Optional[date] = Query(None, description="تاريخ النهاية"),
    include_trends: bool = Query(False, description="تضمين الاتجاهات"),
    include_performance: bool = Query(False, description="تضمين الأداء"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get advanced statistics with trends and performance data"""
    
    # Use default date range if not provided
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()
    
    # Call the existing stats function to get basic statistics
    try:
        stats_result = await get_clinic_statistics(
            start_date=start_date,
            end_date=end_date,
            current_user=current_user,
            session=session
        )
        
        stats_data = stats_result.data["statistics"]
        
        # Add trends data if requested
        trends_data = {}
        if include_trends:
            trends_data = await get_monthly_trends_simple(start_date, end_date, session)
        
        # Add performance data if requested
        performance_data = {}
        if include_performance:
            performance_data = await get_doctor_performance_simple(start_date, end_date, session)
        
        return ResponseModel(
            success=True,
            message=SUCCESS_MESSAGES["stats_retrieved"],
            data={
                "statistics": stats_data,
                "trends": trends_data if include_trends else None,
                "performance": performance_data if include_performance else None,
                "date_range": {
                    "start_date": start_date.isoformat(),
                    "end_date": end_date.isoformat()
                }
            }
        )
    except Exception as e:
        print(f"Advanced stats error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="خطأ في جلب الإحصائيات المتقدمة"
        )

# Simplified helper functions to avoid errors
async def get_monthly_trends_simple(start_date: date, end_date: date, session: AsyncSession) -> Dict[str, Any]:
    """Get monthly appointment trends - simplified"""
    try:
        monthly_data = []
        current_date = start_date.replace(day=1)
        end_date_month = end_date.replace(day=1)
        
        while current_date <= end_date:
            month_end = min(
                (current_date.replace(month=current_date.month + 1, day=1) if current_date.month < 12 
                 else current_date.replace(year=current_date.year + 1, month=1, day=1)) - timedelta(days=1),
                end_date
            )
            
            # Get appointments for this month
            month_start_dt = datetime.combine(current_date, datetime.min.time())
            month_end_dt = datetime.combine(month_end, datetime.max.time())
            
            count_result = await session.execute(
                select(func.count(Appointment.id)).where(
                    and_(
                        Appointment.time_slot >= month_start_dt,
                        Appointment.time_slot <= month_end_dt
                    )
                )
            )
            monthly_count = count_result.scalar() or 0
            
            monthly_data.append({
                "month": current_date.strftime("%Y-%m"),
                "appointments": monthly_count,
                "date": current_date.isoformat()
            })
            
            # Move to next month
            if current_date.month == 12:
                current_date = current_date.replace(year=current_date.year + 1, month=1, day=1)
            else:
                current_date = current_date.replace(month=current_date.month + 1, day=1)
        
        return {"monthly_trends": monthly_data}
    except Exception as e:
        print(f"Monthly trends error: {e}")
        return {"monthly_trends": []}

async def get_doctor_performance_simple(start_date: date, end_date: date, session: AsyncSession) -> Dict[str, Any]:
    """Get doctor performance statistics - simplified"""
    try:
        start_datetime = datetime.combine(start_date, datetime.min.time())
        end_datetime = datetime.combine(end_date, datetime.max.time())
        
        # Get doctor performance data
        performance_query = select(
            Appointment.doctor_id,
            func.count(Appointment.id).label('total_appointments'),
            func.sum(Appointment.payment_amount).label('total_revenue')
        ).where(
            and_(
                Appointment.time_slot >= start_datetime,
                Appointment.time_slot <= end_datetime
            )
        ).group_by(Appointment.doctor_id).order_by(desc('total_appointments')).limit(10)
        
        performance_result = await session.execute(performance_query)
        performance_data = performance_result.all()
        
        doctor_performance = []
        for perf in performance_data:
            if perf.doctor_id:
                doctor_result = await session.execute(
                    select(Doctor.name).where(Doctor.id == perf.doctor_id)
                )
                doctor = doctor_result.scalar_one_or_none()
                
                if doctor:
                    doctor_performance.append({
                        "doctor_id": perf.doctor_id,
                        "doctor_name": doctor.name,
                        "total_appointments": perf.total_appointments or 0,
                        "total_revenue": float(perf.total_revenue or 0)
                    })
        
        return {"doctor_performance": doctor_performance}
    except Exception as e:
        print(f"Doctor performance error: {e}")
        return {"doctor_performance": []}

@router.get("/employee-performance", response_model=ResponseModel)
async def get_employee_performance(
    start_date: Optional[date] = Query(None, description="تاريخ البداية"),
    end_date: Optional[date] = Query(None, description="تاريخ النهاية"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get staff/employee performance report"""
    
    # Use default date range if not provided
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()
    
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Get all active staff members
    staff_query = select(
        User.id,
        User.full_name,
        User.email,
        User.role
    ).where(User.role.in_([UserRole.STAFF, UserRole.SUPER_ADMIN]))
    
    staff_result = await session.execute(staff_query)
    staff_members = staff_result.all()
    
    # Calculate performance for each staff member
    employee_performance = []
    
    for staff in staff_members:
        staff_id = staff[0]  # id
        staff_name = staff[1]  # full_name
        staff_email = staff[2]  # email
        staff_role = staff[3]  # role
        
        # For staff performance, we'll count confirmed/managed appointments
        # This is a simplified version - in real system you might track 
        # which staff member confirmed each appointment
        appointment_count_result = await session.execute(
            select(func.count(Appointment.id)).where(
                and_(
                    Appointment.status == AppointmentStatus.CONFIRMED,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        confirmed_appointments = appointment_count_result.scalar() or 0
        
        # Calculate total revenue handled by this staff member's department
        revenue_result = await session.execute(
            select(func.sum(Appointment.payment_amount)).where(
                and_(
                    Appointment.status == AppointmentStatus.CONFIRMED,
                    Appointment.payment_status == PaymentStatus.PAID,
                    Appointment.time_slot >= start_datetime,
                    Appointment.time_slot <= end_datetime
                )
            )
        )
        total_revenue = float(revenue_result.scalar() or 0)
        
        employee_performance.append({
            "staff_id": staff_id,
            "staff_name": staff_name,
            "staff_email": staff_email,
            "staff_role": staff_role.value,
            "confirmed_appointments": confirmed_appointments,
            "total_revenue": total_revenue,
            "performance_score": confirmed_appointments + (total_revenue / 100)  # Simple scoring
        })
    
    # Sort by performance score
    employee_performance.sort(key=lambda x: x["performance_score"], reverse=True)
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["report_generated"],
        data={
            "employee_performance": employee_performance,
            "date_range": {
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat()
            }
        }
    )

@router.get("/daily-report", response_model=ResponseModel)
async def get_daily_report(
    report_date: date = Query(..., description="تاريخ التقرير"),
    include_details: bool = Query(False, description="تضمين التفاصيل"),
    current_user: User = Depends(get_current_staff),
    session: AsyncSession = Depends(get_db)
):
    """Get daily report for a specific date"""
    
    # Get appointments for the specific date
    start_datetime = datetime.combine(report_date, datetime.min.time())
    end_datetime = datetime.combine(report_date, datetime.max.time())
    
    appointments_query = select(Appointment).where(
        and_(
            Appointment.time_slot >= start_datetime,
            Appointment.time_slot <= end_datetime
        )
    ).options(selectinload(Appointment.student), selectinload(Appointment.doctor))
    
    appointments_result = await session.execute(appointments_query)
    appointments = appointments_result.scalars().all()
    
    # Calculate daily statistics
    daily_stats = {
        "date": report_date.isoformat(),
        "total_appointments": len(appointments),
        "confirmed_appointments": len([a for a in appointments if a.status == AppointmentStatus.CONFIRMED]),
        "pending_appointments": len([a for a in appointments if a.status == AppointmentStatus.PENDING]),
        "completed_appointments": len([a for a in appointments if a.status == AppointmentStatus.COMPLETED]),
        "cancelled_appointments": len([a for a in appointments if a.status == AppointmentStatus.CANCELLED]),
        "total_revenue": sum(a.payment_amount for a in appointments if a.payment_status == PaymentStatus.PAID),
        "appointments_by_doctor": {}
    }
    
    # Group by doctor
    for appointment in appointments:
        doctor_name = appointment.doctor.name if appointment.doctor else "غير محدد"
        if doctor_name not in daily_stats["appointments_by_doctor"]:
            daily_stats["appointments_by_doctor"][doctor_name] = 0
        daily_stats["appointments_by_doctor"][doctor_name] += 1
    
    # Add detailed appointments if requested
    detailed_appointments = []
    if include_details:
        for appointment in appointments:
            detailed_appointments.append({
                "id": appointment.id,
                "student_name": appointment.student.full_name if appointment.student else "غير محدد",
                "doctor_name": appointment.doctor.name if appointment.doctor else "غير محدد",
                "time_slot": appointment.time_slot.isoformat(),
                "status": appointment.status.value,
                "payment_status": appointment.payment_status.value,
                "payment_amount": appointment.payment_amount,
                "notes": appointment.notes
            })
    
    return ResponseModel(
        success=True,
        message=SUCCESS_MESSAGES["report_generated"],
        data={
            "daily_statistics": daily_stats,
            "appointments": detailed_appointments if include_details else []
        }
    )