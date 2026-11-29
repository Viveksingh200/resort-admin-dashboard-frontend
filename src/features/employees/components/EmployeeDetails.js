"use client";

import Button from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icons";
import { ATTENDANCE_STATUSES } from "@/constants/employees-data";
import {
  formatSalaryInr,
  getAttendanceTokens,
} from "../hooks/useEmployees";

export default function EmployeeDetails({
  employee,
  onMarkAttendance,
  onToggleSalaryStatus,
  onEdit,
  onRemove,
}) {
  if (!employee) {
    return (
      <p className="text-sm text-[#6c736f]">
        Select an employee to view their full profile, duties, attendance, and salary.
      </p>
    );
  }

  const attendanceTokens = getAttendanceTokens(employee.attendanceToday);
  const attendancePct =
    employee.workingDays > 0
      ? Math.round((employee.daysPresent / employee.workingDays) * 100)
      : 100;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eaf1ec] text-sm font-semibold text-[#1b4332]">
            {employee.initials}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#8a908c]">
                {employee.id}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#5a635e] border border-[#eceae3]">
                {employee.department}
              </span>
            </div>
            <h3 className="mt-0.5 text-base font-semibold text-[#181e1b]">
              {employee.name}
            </h3>
            <p className="text-xs text-[#6c736f]">{employee.roleTitle}</p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${attendanceTokens.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${attendanceTokens.dot}`} />
          {employee.attendanceToday}
        </span>
      </div>

      <div className="space-y-1.5 rounded-lg border border-[#eceae3] bg-white p-3.5">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
          What They Do (Responsibilities)
        </span>
        <p className="text-xs leading-relaxed text-[#424b47]">
          {employee.duties}
        </p>
      </div>

      <div className="space-y-2.5 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
            Mark Today&apos;s Attendance
          </span>
          <span className="tabular-nums text-[11px] text-[#5a635e]">
            Check-in: {employee.checkInTime} · {employee.daysPresent}/
            {employee.workingDays} days ({attendancePct}%)
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ATTENDANCE_STATUSES.map((status) => {
            const active = employee.attendanceToday === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => onMarkAttendance?.(employee.id, status)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#1b4332] text-white"
                    : "border border-[#eceae3] bg-white text-[#5a635e] hover:text-[#181e1b]"
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-[#eceae3] bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
              Salary &amp; Payroll
            </span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#181e1b]">
              {formatSalaryInr(employee.monthlySalary)}
              <span className="text-xs font-normal text-[#7c837e]"> / month</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#6c736f]">
              {employee.paymentMode} · {employee.accountNote}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleSalaryStatus?.(employee.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              employee.salaryStatus === "Paid"
                ? "bg-[#eaf1ec] text-[#1b4332]"
                : "bg-[#fcece8] text-[#b9503a]"
            }`}
          >
            {employee.salaryStatus === "Paid"
              ? "Salary Paid"
              : "Mark Salary Paid"}
          </button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-lg border border-[#eceae3] p-3">
          <dt className="font-mono text-[10px] uppercase text-[#8a908c]">
            Phone
          </dt>
          <dd className="mt-0.5 font-medium text-[#181e1b]">
            {employee.phone || "—"}
          </dd>
        </div>
        <div className="rounded-lg border border-[#eceae3] p-3">
          <dt className="font-mono text-[10px] uppercase text-[#8a908c]">
            Shift
          </dt>
          <dd className="mt-0.5 font-medium text-[#181e1b]">
            {employee.shift}
          </dd>
        </div>
        <div className="rounded-lg border border-[#eceae3] p-3">
          <dt className="font-mono text-[10px] uppercase text-[#8a908c]">
            Email
          </dt>
          <dd className="mt-0.5 truncate font-medium text-[#181e1b]">
            {employee.email}
          </dd>
        </div>
        <div className="rounded-lg border border-[#eceae3] p-3">
          <dt className="font-mono text-[10px] uppercase text-[#8a908c]">
            Address &amp; Joined
          </dt>
          <dd className="mt-0.5 font-medium text-[#181e1b]">
            {employee.address} · {employee.joinedDate}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0eee8] pt-3">
        <div className="flex items-center gap-2">
          {employee.phone ? (
            <a
              href={`tel:${employee.phone.replace(/\s+/g, "")}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#eceae3] bg-white px-3 text-xs font-medium text-[#181e1b] hover:bg-[#faf9f6]"
            >
              <Icon name="phone" className="h-3.5 w-3.5" />
              <span>Call</span>
            </a>
          ) : null}
          {onRemove ? (
            <Button
              variant="ghost"
              size="md"
              onClick={() => onRemove(employee.id)}
              className="text-[#b9503a] hover:bg-[#fcece8] hover:text-[#b9503a]"
            >
              <Icon name="trash" className="h-3.5 w-3.5" />
              <span>Remove</span>
            </Button>
          ) : null}
        </div>

        {onEdit ? (
          <Button variant="primary" size="md" onClick={() => onEdit(employee)}>
            <Icon name="edit" className="h-3.5 w-3.5" />
            <span>Edit employee</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
