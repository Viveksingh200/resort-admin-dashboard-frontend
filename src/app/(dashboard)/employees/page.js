"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import EmployeeForm from "@/features/employees/components/EmployeeForm";
import EmployeeDetails from "@/features/employees/components/EmployeeDetails";
import {
  formatSalaryInr,
  getAttendanceTokens,
  useEmployees,
} from "@/features/employees/hooks/useEmployees";
import {
  ATTENDANCE_STATUSES,
  EMPLOYEE_DEPARTMENTS,
} from "@/constants/employees-data";

const TABS = ["All Staff", "Present", "Absent / Leave", ...EMPLOYEE_DEPARTMENTS];

export default function EmployeesPage() {
  const toast = useToast();
  const {
    employees,
    addEmployee,
    updateEmployee,
    markAttendance,
    toggleSalaryStatus,
    removeEmployee,
  } = useEmployees();

  const [activeTab, setActiveTab] = useState("All Staff");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const metrics = useMemo(() => {
    const present = employees.filter(
      (e) => e.attendanceToday === "Present" || e.attendanceToday === "Late"
    ).length;
    const late = employees.filter((e) => e.attendanceToday === "Late").length;
    const absentOrLeave = employees.filter(
      (e) =>
        e.attendanceToday === "Absent" || e.attendanceToday === "On Leave"
    ).length;
    const totalPayroll = employees.reduce(
      (sum, emp) => sum + (Number(emp.monthlySalary) || 0),
      0
    );
    const pendingSalaries = employees.filter(
      (e) => e.salaryStatus !== "Paid"
    ).length;

    return {
      total: employees.length,
      present,
      late,
      absentOrLeave,
      totalPayroll,
      pendingSalaries,
    };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return employees.filter((emp) => {
      let matchesTab = true;
      if (activeTab === "Present") {
        matchesTab =
          emp.attendanceToday === "Present" ||
          emp.attendanceToday === "Late" ||
          emp.attendanceToday === "Half Day";
      } else if (activeTab === "Absent / Leave") {
        matchesTab =
          emp.attendanceToday === "Absent" ||
          emp.attendanceToday === "On Leave";
      } else if (activeTab !== "All Staff") {
        matchesTab = emp.department === activeTab;
      }

      const matchesSearch =
        !query ||
        emp.name.toLowerCase().includes(query) ||
        emp.roleTitle.toLowerCase().includes(query) ||
        emp.duties.toLowerCase().includes(query) ||
        emp.department.toLowerCase().includes(query) ||
        emp.phone.toLowerCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [employees, activeTab, search]);

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedId) || null,
    [employees, selectedId]
  );

  const editingEmployee = useMemo(
    () => employees.find((e) => e.id === editingId) || null,
    [employees, editingId]
  );

  function openAddModal() {
    setEditingId(null);
    setIsFormOpen(true);
  }

  function openEditModal(emp) {
    setSelectedId(null);
    setEditingId(emp.id);
    setIsFormOpen(true);
  }

  function handleSaveEmployee(formData) {
    if (editingEmployee) {
      updateEmployee(editingEmployee.id, formData);
      toast.success("Employee updated", formData.name);
    } else {
      addEmployee(formData);
      toast.success("Employee added", `${formData.name} added to roster`);
    }
    setIsFormOpen(false);
    setEditingId(null);
  }

  function handleExportCsv() {
    const rows = [
      [
        "ID",
        "Name",
        "Role",
        "Department",
        "What They Do",
        "Shift",
        "Attendance Today",
        "Check-in",
        "Monthly Salary (INR)",
        "Salary Status",
        "Phone",
      ],
      ...employees.map((e) => [
        e.id,
        e.name,
        e.roleTitle,
        e.department,
        e.duties,
        e.shift,
        e.attendanceToday,
        e.checkInTime,
        e.monthlySalary,
        e.salaryStatus,
        e.phone,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "resortia-employees-attendance.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const columns = [
    {
      key: "name",
      label: "Employee",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eef2ef] text-[11px] font-medium text-[#1b4332]">
            {row.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-[#181e1b]">{row.name}</p>
            <p className="font-mono text-[10.5px] text-[#8a908c]">
              {row.id} · {row.phone}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role & What They Do",
      render: (row) => (
        <div className="max-w-xs">
          <p className="font-medium text-[#181e1b]">
            {row.roleTitle}{" "}
            <span className="text-[11px] font-normal text-[#7c837e]">
              · {row.department}
            </span>
          </p>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-[#7c837e]">
            {row.duties}
          </p>
        </div>
      ),
    },
    {
      key: "shift",
      label: "Shift & Check-in",
      render: (row) => (
        <div>
          <p className="text-xs text-[#181e1b]">{row.shift.split(" ")[0]}</p>
          <p className="text-[11px] tabular-nums text-[#8a908c]">
            In: {row.checkInTime} · {row.daysPresent}/{row.workingDays}d
          </p>
        </div>
      ),
    },
    {
      key: "salary",
      label: "Salary",
      render: (row) => (
        <div>
          <p className="font-semibold tabular-nums text-[#181e1b]">
            {formatSalaryInr(row.monthlySalary)}
          </p>
          <p
            className={`text-[10.5px] font-medium ${
              row.salaryStatus === "Paid"
                ? "text-[#1b4332]"
                : "text-[#b9503a]"
            }`}
          >
            {row.salaryStatus} · {row.paymentMode}
          </p>
        </div>
      ),
    },
    {
      key: "attendanceToday",
      label: "Attendance Today",
      render: (row) => {
        const tokens = getAttendanceTokens(row.attendanceToday);
        return (
          <div
            onClick={(event) => event.stopPropagation()}
            className="inline-flex items-center"
          >
            <select
              aria-label={`Attendance for ${row.name}`}
              value={row.attendanceToday}
              onChange={(event) => {
                const nextStatus = event.target.value;
                markAttendance(row.id, nextStatus);
                toast.success("Attendance updated", `${row.name} · ${nextStatus}`);
              }}
              className={`h-7 rounded-full px-2.5 text-[11px] font-medium outline-none cursor-pointer ${tokens.pill}`}
            >
              {ATTENDANCE_STATUSES.map((status) => (
                <option
                  key={status}
                  value={status}
                  className="bg-white text-[#181e1b]"
                >
                  {status}
                </option>
              ))}
            </select>
          </div>
        );
      },
    },
    {
      key: "actions",
      label: "",
      headerClassName: "w-8",
      cellClassName: "text-right",
      render: () => (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8a908c] hover:bg-[#f2f0ea] hover:text-[#181e1b]">
          <Icon name="moreHorizontal" className="h-4 w-4" />
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Staff Attendance · Payroll &amp; Duties
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.035em] text-[#181e1b] sm:text-[28px]">
            Employees &amp; Attendance
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e] sm:text-[13px]">
            Track daily attendance, monthly salaries, contact details, and what every team member handles.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            variant="outline"
            size="md"
            onClick={handleExportCsv}
            className="w-full sm:w-auto"
          >
            <Icon name="download" className="h-3.5 w-3.5 text-[#5a635e]" />
            <span>Export staff</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={openAddModal}
            className="w-full sm:w-auto"
          >
            <Icon name="plus" className="h-3.5 w-3.5" />
            <span>Add employee</span>
          </Button>
        </div>
      </section>

      <section className="sm:hidden rounded-lg border border-[#143527] bg-gradient-to-br from-[#193d2e] via-[#1b4332] to-[#112a1f] p-4 text-white">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-mono uppercase tracking-[0.1em] text-[#a7c7b7]">
            Staff Attendance · Today
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[#d8ece2]">
            {metrics.present}/{metrics.total} present
          </span>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between">
          <div>
            <p className="text-xl font-semibold tracking-[-0.03em] tabular-nums">
              {formatSalaryInr(metrics.totalPayroll)}
            </p>
            <p className="text-[11px] text-[#b4d0c2]">
              Monthly payroll · {metrics.pendingSalaries} pending payout
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {[
            { label: "Total", value: metrics.total, bar: "bg-[#88e2b2]" },
            { label: "Present", value: metrics.present, bar: "bg-[#88e2b2]" },
            { label: "Late", value: metrics.late, bar: "bg-[#d8ab82]" },
            {
              label: "Leave",
              value: metrics.absentOrLeave,
              bar: "bg-[#eb8f7a]",
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-2"
            >
              <span className="block font-mono text-[9px] uppercase text-[#9ec0af]">
                {tile.label}
              </span>
              <span className="mt-1 block text-base font-semibold tabular-nums">
                {tile.value}
              </span>
              <span className={`mt-1.5 block h-0.5 w-full rounded-full ${tile.bar}`} />
            </div>
          ))}
        </div>
      </section>

      <section className="hidden grid-cols-4 gap-4 sm:grid">
        {[
          {
            label: "Total Employees",
            value: metrics.total,
            note: "Active resort & dining staff",
            tone: "text-[#181e1b]",
          },
          {
            label: "Present Today",
            value: `${metrics.present} / ${metrics.total}`,
            note: `${metrics.late} late check-in`,
            tone: "text-[#1b4332]",
          },
          {
            label: "Absent / On Leave",
            value: metrics.absentOrLeave,
            note: "Not on shift today",
            tone: "text-[#b9503a]",
          },
          {
            label: "Monthly Payroll",
            value: formatSalaryInr(metrics.totalPayroll),
            note: `${metrics.pendingSalaries} salaries pending`,
            tone: "text-[#181e1b]",
          },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
              {card.label}
            </p>
            <p
              className={`mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums ${card.tone}`}
            >
              {card.value}
            </p>
            <p className="mt-1 text-[11px] text-[#7c837e]">{card.note}</p>
          </article>
        ))}
      </section>

      <section className="space-y-4 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
        <div className="flex flex-col gap-3 border-b border-[#f0eee8] pb-0 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mb-px flex items-center gap-4 overflow-x-auto">
            {TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`whitespace-nowrap border-b-2 pb-2.5 text-xs transition-colors ${
                    active
                      ? "border-[#181e1b] font-medium text-[#181e1b]"
                      : "border-transparent font-normal text-[#7c837e] hover:text-[#181e1b]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="relative pb-2.5 lg:w-56">
            <Icon
              name="search"
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#8a908c]"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, role, duty..."
              aria-label="Search employees"
              className="h-8 w-full rounded-lg border border-[#eceae3] bg-white pl-8 pr-2.5 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332]"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredEmployees}
          embedded
          onRowClick={(emp) => setSelectedId(emp.id)}
          emptyMessage="No employees match the current filter."
          renderMobileCard={(row) => {
            const tokens = getAttendanceTokens(row.attendanceToday);
            return (
              <div className="space-y-2.5 py-3.5">
                <div className="flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedId(row.id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eaf1ec] text-xs font-semibold text-[#1b4332]">
                      {row.initials}
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${tokens.dot}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[#181e1b]">
                        {row.name}
                      </p>
                      <p className="truncate text-[11.5px] text-[#5a635e]">
                        {row.roleTitle} · {row.department}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#7c837e]">
                        {row.duties}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-xs font-semibold tabular-nums text-[#181e1b]">
                      {formatSalaryInr(row.monthlySalary)}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        row.salaryStatus === "Paid"
                          ? "text-[#1b4332]"
                          : "text-[#b9503a]"
                      }`}
                    >
                      {row.salaryStatus}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pl-12 text-[11px]">
                  <span className="text-[#8a908c]">
                    In: {row.checkInTime} · {row.daysPresent}/{row.workingDays}d
                  </span>
                  <select
                    aria-label={`Attendance for ${row.name}`}
                    value={row.attendanceToday}
                    onChange={(event) => {
                      const nextStatus = event.target.value;
                      markAttendance(row.id, nextStatus);
                      toast.success("Attendance updated", `${row.name} · ${nextStatus}`);
                    }}
                    className={`h-7 rounded-full px-2.5 text-[10.5px] font-medium outline-none ${tokens.pill}`}
                  >
                    {ATTENDANCE_STATUSES.map((status) => (
                      <option
                        key={status}
                        value={status}
                        className="bg-white text-[#181e1b]"
                      >
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          }}
        />
      </section>

      <Modal
        isOpen={Boolean(selectedEmployee)}
        title={selectedEmployee ? selectedEmployee.name : ""}
        subtitle={
          selectedEmployee
            ? `${selectedEmployee.roleTitle} · ${selectedEmployee.department}`
            : ""
        }
        onClose={() => setSelectedId(null)}
      >
        <EmployeeDetails
          employee={selectedEmployee}
          onMarkAttendance={(id, status) => {
            markAttendance(id, status);
            toast.success("Attendance updated", `${selectedEmployee?.name || id} · ${status}`);
          }}
          onToggleSalaryStatus={(id) => {
            toggleSalaryStatus(id);
            toast.success("Salary status updated", selectedEmployee?.name || id);
          }}
          onEdit={openEditModal}
          onRemove={(id) => {
            removeEmployee(id);
            setSelectedId(null);
            toast.info("Employee removed", selectedEmployee?.name || id);
          }}
        />
      </Modal>

      <Modal
        isOpen={isFormOpen}
        title={
          editingEmployee
            ? `Edit ${editingEmployee.name}`
            : "Add New Employee"
        }
        subtitle="Record full employee profile, daily duties, salary, and shift."
        onClose={() => {
          setIsFormOpen(false);
          setEditingId(null);
        }}
      >
        <EmployeeForm
          key={editingEmployee?.id || "new"}
          initialEmployee={editingEmployee}
          onSubmit={handleSaveEmployee}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingId(null);
          }}
        />
      </Modal>
    </div>
  );
}
