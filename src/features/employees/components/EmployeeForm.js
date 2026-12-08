"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";
import {
  employeeFormSchema,
  validateWithYupSync,
} from "@/lib/validation/schemas";
import {
  ATTENDANCE_STATUSES,
  EMPLOYEE_DEPARTMENTS,
  EMPLOYEE_SHIFTS,
  SALARY_PAYMENT_MODES,
} from "@/constants/employees-data";

export default function EmployeeForm({
  initialEmployee = null,
  onSubmit,
  onCancel,
}) {
  const toast = useToast();
  const [formData, setFormData] = useState({
    name: initialEmployee?.name || "",
    roleTitle: initialEmployee?.roleTitle || "",
    department: initialEmployee?.department || EMPLOYEE_DEPARTMENTS[0],
    duties: initialEmployee?.duties || "",
    phone: initialEmployee?.phone || "",
    email: initialEmployee?.email || "",
    address: initialEmployee?.address || "",
    joinedDate: initialEmployee?.joinedDate || "2026-11-29",
    shift: initialEmployee?.shift || EMPLOYEE_SHIFTS[1],
    monthlySalary:
      initialEmployee?.monthlySalary !== undefined
        ? String(initialEmployee.monthlySalary)
        : "20000",
    paymentMode: initialEmployee?.paymentMode || SALARY_PAYMENT_MODES[0],
    salaryStatus: initialEmployee?.salaryStatus || "Pending",
    accountNote: initialEmployee?.accountNote || "",
    attendanceToday: initialEmployee?.attendanceToday || "Present",
  });
  const [errors, setErrors] = useState({});

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field] || errors._form) {
      setErrors((prev) => ({ ...prev, [field]: undefined, _form: undefined }));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validation = validateWithYupSync(employeeFormSchema, {
      ...formData,
      monthlySalary:
        formData.monthlySalary === "" ? NaN : Number(formData.monthlySalary),
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      toast.error("Check employee details", validation.firstMessage);
      return;
    }

    setErrors({});
    onSubmit?.(formData);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {errors._form ? (
        <div className="rounded-lg border border-[#f4d2c9] bg-[#fcece8] px-3 py-2 text-xs text-[#b9503a]">
          {errors._form}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Input
          id="emp-name"
          label="Full Name"
          placeholder="e.g. Vikram Solanki"
          value={formData.name}
          onChange={(e) => handleChange("name", e.target.value)}
          error={errors.name}
        />
        <Input
          id="emp-role"
          label="Role Title"
          placeholder="e.g. Head Chef, Room Attendant"
          value={formData.roleTitle}
          onChange={(e) => handleChange("roleTitle", e.target.value)}
          error={errors.roleTitle}
        />
        <Select
          id="emp-dept"
          label="Department"
          options={EMPLOYEE_DEPARTMENTS.map((d) => ({ value: d, label: d }))}
          value={formData.department}
          onChange={(e) => handleChange("department", e.target.value)}
        />
        <Select
          id="emp-shift"
          label="Work Shift"
          options={EMPLOYEE_SHIFTS.map((s) => ({ value: s, label: s }))}
          value={formData.shift}
          onChange={(e) => handleChange("shift", e.target.value)}
        />
        <Input
          id="emp-phone"
          type="tel"
          label="Phone Number"
          placeholder="+91 98290 11402"
          value={formData.phone}
          onChange={(e) => handleChange("phone", e.target.value)}
          error={errors.phone}
        />
        <Input
          id="emp-email"
          type="email"
          label="Email"
          placeholder="staff@resortia.in"
          value={formData.email}
          onChange={(e) => handleChange("email", e.target.value)}
          error={errors.email}
        />
        <Input
          id="emp-address"
          label="Address / Area"
          placeholder="e.g. Hiran Magri, Udaipur"
          value={formData.address}
          onChange={(e) => handleChange("address", e.target.value)}
        />
        <Input
          id="emp-joined"
          type="date"
          label="Joining Date"
          value={formData.joinedDate}
          onChange={(e) => handleChange("joinedDate", e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="emp-duties"
          className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#6c736f]"
        >
          What They Do (Duties &amp; Responsibilities)
        </label>
        <textarea
          id="emp-duties"
          rows={2}
          placeholder="Describe daily responsibilities (e.g., suite cleaning, kitchen prep, front desk check-ins...)"
          value={formData.duties}
          onChange={(e) => handleChange("duties", e.target.value)}
          className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[#181e1b] placeholder:text-[#8a908c] outline-none transition-colors focus:ring-2 ${
            errors.duties
              ? "border-[#b9503a] focus:border-[#b9503a] focus:ring-[#b9503a]/15"
              : "border-[#e8e6e0] focus:border-[#1b4332] focus:ring-[#1b4332]/15"
          }`}
        />
        {errors.duties ? (
          <p className="text-xs text-[#b9503a]">{errors.duties}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3.5 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3.5 sm:grid-cols-2">
        <Input
          id="emp-salary"
          type="number"
          min="0"
          label="Monthly Salary (₹)"
          value={formData.monthlySalary}
          onChange={(e) => handleChange("monthlySalary", e.target.value)}
          error={errors.monthlySalary}
        />
        <Select
          id="emp-pay-mode"
          label="Salary Payment Mode"
          options={SALARY_PAYMENT_MODES.map((m) => ({ value: m, label: m }))}
          value={formData.paymentMode}
          onChange={(e) => handleChange("paymentMode", e.target.value)}
        />
        <Input
          id="emp-account"
          label="Account / UPI / Payroll Note"
          placeholder="e.g. HDFC **** 4419 or Cash Payroll"
          value={formData.accountNote}
          onChange={(e) => handleChange("accountNote", e.target.value)}
        />
        <Select
          id="emp-attendance"
          label="Attendance Today"
          options={ATTENDANCE_STATUSES.map((s) => ({ value: s, label: s }))}
          value={formData.attendanceToday}
          onChange={(e) => handleChange("attendanceToday", e.target.value)}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button
            variant="outline"
            onClick={onCancel}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="primary" className="w-full sm:w-auto">
          {initialEmployee ? "Save employee details" : "Add employee"}
        </Button>
      </div>
    </form>
  );
}
