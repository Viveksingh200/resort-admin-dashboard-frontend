"use client";

import { useMemo, useSyncExternalStore } from "react";
import { apiClient, hasBackendToken, syncWithBackend } from "@/lib/api-client";
import { INITIAL_EMPLOYEES } from "@/constants/employees-data";
import { DEFAULT_PROPERTY_ID } from "@/constants/properties-data";
import {
  getActivePropertyState,
  useProperties,
} from "@/features/properties/hooks/useProperties";

const STORAGE_KEY = "resortia_employees_v1";

let memoryEmployees = INITIAL_EMPLOYEES;
let hydrated = false;
let hydratedFromApi = false;
const listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function loadFromStorageOnce() {
  if (typeof window !== "undefined" && !hydratedFromApi && hasBackendToken()) {
    hydratedFromApi = true;
    syncWithBackend(() => apiClient.get("/employees")).then((res) => {
      if (Array.isArray(res?.data?.employees)) {
        setEmployeesStore(res.data.employees);
      }
    });
  }
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryEmployees = parsed;
      }
    }
  } catch {
    memoryEmployees = INITIAL_EMPLOYEES;
  }
}

function setEmployeesStore(updater) {
  loadFromStorageOnce();
  memoryEmployees =
    typeof updater === "function" ? updater(memoryEmployees) : updater;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(memoryEmployees)
      );
    } catch {
      // Ignore storage errors
    }
  }
  emitChange();
}

function subscribe(listener) {
  loadFromStorageOnce();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  loadFromStorageOnce();
  return memoryEmployees;
}

function getServerSnapshot() {
  return INITIAL_EMPLOYEES;
}

export function getAttendanceTokens(status) {
  switch (status) {
    case "Present":
      return { pill: "bg-[#eaf1ec] text-[#1b4332]", dot: "bg-[#1b4332]" };
    case "Late":
      return { pill: "bg-[#f4ece4] text-[#9d6b43]", dot: "bg-[#b68964]" };
    case "Half Day":
      return { pill: "bg-[#f4ece4] text-[#9d6b43]", dot: "bg-[#b68964]" };
    case "Absent":
      return { pill: "bg-[#fcece8] text-[#b9503a]", dot: "bg-[#b9503a]" };
    case "On Leave":
      return { pill: "bg-[#f2f1ec] text-[#5a635e]", dot: "bg-[#8a908c]" };
    default:
      return { pill: "bg-[#f2f1ec] text-[#5a635e]", dot: "bg-[#8a908c]" };
  }
}

export function formatSalaryInr(amount) {
  return `₹${(Number(amount) || 0).toLocaleString("en-IN")}`;
}

export function useEmployees() {
  const allEmployees = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const { activePropertyId } = useProperties();

  const employees = useMemo(
    () =>
      allEmployees.filter(
        (emp) => (emp.propertyId || DEFAULT_PROPERTY_ID) === activePropertyId
      ),
    [allEmployees, activePropertyId]
  );

  function addEmployee(formData) {
    const { activePropertyId: currentPropId, activeProperty } =
      getActivePropertyState();
    const nextNum =
      Math.max(
        0,
        ...allEmployees.map((e) => Number(e.id.replace("EMP-", "")) || 0)
      ) + 1;
    const initials = formData.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");

    const newEmployee = {
      id: `EMP-${String(nextNum).padStart(3, "0")}`,
      propertyId: currentPropId,
      initials: initials || "ST",
      name: formData.name.trim(),
      roleTitle: formData.roleTitle.trim(),
      department: formData.department || "Front Desk",
      duties: formData.duties.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim() || activeProperty.email || "staff@resortia.in",
      address: formData.address.trim() || activeProperty.location || "Udaipur",
      joinedDate: formData.joinedDate || "2026-11-29",
      shift: formData.shift || "Day (09:00 – 17:00)",
      monthlySalary: Math.max(0, Number(formData.monthlySalary) || 0),
      salaryStatus: formData.salaryStatus || "Pending",
      paymentMode: formData.paymentMode || "Bank Transfer",
      accountNote: formData.accountNote.trim() || "—",
      attendanceToday: formData.attendanceToday || "Present",
      checkInTime:
        formData.attendanceToday === "Absent" ||
        formData.attendanceToday === "On Leave"
          ? "—"
          : "09:00 AM",
      daysPresent: 1,
      workingDays: 1,
    };

    setEmployeesStore((prev) => [newEmployee, ...prev]);
    syncWithBackend(() => apiClient.post("/employees", newEmployee));
    return newEmployee;
  }

  function updateEmployee(id, patch) {
    setEmployeesStore((prev) =>
      prev.map((emp) => {
        if (emp.id !== id) return emp;
        const nextName = patch.name ? patch.name.trim() : emp.name;
        const initials = nextName
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() || "")
          .join("");
        return {
          ...emp,
          ...patch,
          name: nextName,
          initials: initials || emp.initials,
          monthlySalary:
            patch.monthlySalary !== undefined
              ? Math.max(0, Number(patch.monthlySalary) || 0)
              : emp.monthlySalary,
        };
      })
    );
    syncWithBackend(() => apiClient.patch(`/employees/${id}`, patch));
  }

  function markAttendance(id, status) {
    const nowTime = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    setEmployeesStore((prev) =>
      prev.map((emp) => {
        if (emp.id !== id) return emp;
        const wasPresentLike =
          emp.attendanceToday === "Present" ||
          emp.attendanceToday === "Late" ||
          emp.attendanceToday === "Half Day";
        const isPresentLike =
          status === "Present" || status === "Late" || status === "Half Day";

        let nextDaysPresent = emp.daysPresent;
        if (!wasPresentLike && isPresentLike) {
          nextDaysPresent = Math.min(emp.workingDays, emp.daysPresent + 1);
        } else if (wasPresentLike && !isPresentLike) {
          nextDaysPresent = Math.max(0, emp.daysPresent - 1);
        }

        return {
          ...emp,
          attendanceToday: status,
          checkInTime: isPresentLike
            ? emp.checkInTime === "—"
              ? nowTime
              : emp.checkInTime
            : "—",
          daysPresent: nextDaysPresent,
        };
      })
    );
    syncWithBackend(() =>
      apiClient.patch(`/employees/${id}/attendance`, { status })
    );
  }

  function toggleSalaryStatus(id) {
    setEmployeesStore((prev) =>
      prev.map((emp) =>
        emp.id === id
          ? {
              ...emp,
              salaryStatus: emp.salaryStatus === "Paid" ? "Pending" : "Paid",
            }
          : emp
      )
    );
    syncWithBackend(() =>
      apiClient.post(`/employees/${id}/salary/toggle`, {})
    );
  }

  function removeEmployee(id) {
    setEmployeesStore((prev) => prev.filter((emp) => emp.id !== id));
    syncWithBackend(() => apiClient.delete(`/employees/${id}`));
  }

  return {
    employees,
    allEmployees,
    addEmployee,
    updateEmployee,
    markAttendance,
    toggleSalaryStatus,
    removeEmployee,
  };
}
