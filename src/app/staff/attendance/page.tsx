"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Users,
  UserCheck,
  LogOut,
  Clock,
  Plus,
  Search,
  Calendar,
  Download,
  BarChart3,
  Printer,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  studentName: string;
  entryTime: string;
  exitTime: string;
  durationMinutes: number;
  duration: string;
  status: "IN" | "OUT";
}

interface StudentMonthlyRow {
  studentId: string;
  studentName: string;
  daysPresent: number;
  visits: number;
  totalMinutes: number;
  totalHours: string;
  avgHours: string;
  lastVisit: string;
}

interface DayMonthlyRow {
  date: string;
  total: number;
  inCount: number;
  outCount: number;
  totalMinutes: number;
  totalHours: string;
}

interface MonthlyStats {
  totalVisits: number;
  uniqueStudents: number;
  activeDays: number;
  avgDaily: string;
  totalMinutes: number;
  totalHours: string;
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function StaffAttendancePage() {
  const today = useMemo(() => getTodayDateString(), []);
  const [activeTab, setActiveTab] = useState<"daily" | "monthly">("daily");
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [selectedMonth, setSelectedMonth] = useState<string>(today.slice(0, 7));

  // Daily state
  const [dailyRecords, setDailyRecords] = useState<AttendanceRecord[]>([]);
  const [dailySummary, setDailySummary] = useState({ inCount: 0, outCount: 0, total: 0 });
  const [loadingDaily, setLoadingDaily] = useState(false);
  const [attendanceFilter, setAttendanceFilter] = useState<"ALL" | "IN" | "OUT">("ALL");
  const [attendanceSearch, setAttendanceSearch] = useState("");
  const [showCheckInForm, setShowCheckInForm] = useState(false);
  const [newStudentId, setNewStudentId] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [membersList, setMembersList] = useState<
    { id: string; memberNo: string; fullName: string; fatherName?: string | null; phone?: string | null }[]
  >([]);
  const [activeLookupField, setActiveLookupField] = useState<"id" | "name" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Monthly state
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats>({
    totalVisits: 0,
    uniqueStudents: 0,
    activeDays: 0,
    avgDaily: "0",
    totalMinutes: 0,
    totalHours: "0m",
  });
  const [studentMonthlySummary, setStudentMonthlySummary] = useState<StudentMonthlyRow[]>([]);
  const [dayMonthlySummary, setDayMonthlySummary] = useState<DayMonthlyRow[]>([]);
  const [loadingMonthly, setLoadingMonthly] = useState(false);
  const [reportView, setReportView] = useState<"students" | "days">("students");

  const fetchDailyAttendance = useCallback(async () => {
    setLoadingDaily(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ date: selectedDate });
      if (attendanceFilter !== "ALL") params.set("status", attendanceFilter);
      if (attendanceSearch.trim()) params.set("search", attendanceSearch.trim());

      const res = await fetch(`/api/attendance?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load attendance");

      setDailyRecords(data.records || []);
      setDailySummary(data.summary || { inCount: 0, outCount: 0, total: 0 });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load attendance");
    } finally {
      setLoadingDaily(false);
    }
  }, [selectedDate, attendanceFilter, attendanceSearch]);

  const fetchMonthlyReport = useCallback(async () => {
    setLoadingMonthly(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ month: selectedMonth });
      const res = await fetch(`/api/attendance/monthly?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load monthly report");

      setMonthlyStats(
        data.stats || {
          totalVisits: 0,
          uniqueStudents: 0,
          activeDays: 0,
          avgDaily: "0",
          totalMinutes: 0,
          totalHours: "0m",
        }
      );
      setStudentMonthlySummary(data.students || []);
      setDayMonthlySummary(data.days || []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load monthly report");
    } finally {
      setLoadingMonthly(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    if (activeTab === "daily") {
      fetchDailyAttendance();
    } else {
      fetchMonthlyReport();
    }
  }, [activeTab, fetchDailyAttendance, fetchMonthlyReport]);

  useEffect(() => {
    if (showCheckInForm && membersList.length === 0) {
      fetch("/api/members")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.members)) {
            setMembersList(data.members);
          }
        })
        .catch(() => {});
    }
  }, [showCheckInForm, membersList.length]);

  const idSuggestions = useMemo(() => {
    const q = newStudentId.trim().toLowerCase();
    if (!q || activeLookupField !== "id") return [];
    return membersList
      .filter(
        (m) =>
          m.memberNo.toLowerCase().includes(q) ||
          m.fullName.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [newStudentId, membersList, activeLookupField]);

  const nameSuggestions = useMemo(() => {
    const q = newStudentName.trim().toLowerCase();
    if (!q || activeLookupField !== "name") return [];
    return membersList
      .filter(
        (m) =>
          m.fullName.toLowerCase().includes(q) ||
          m.memberNo.toLowerCase().includes(q) ||
          (m.phone && m.phone.includes(q))
      )
      .slice(0, 6);
  }, [newStudentName, membersList, activeLookupField]);

  const matchedMember = useMemo(() => {
    const idQ = newStudentId.trim().toLowerCase();
    const nameQ = newStudentName.trim().toLowerCase();
    return membersList.find(
      (m) =>
        (idQ && m.memberNo.toLowerCase() === idQ) ||
        (nameQ && m.fullName.toLowerCase() === nameQ)
    );
  }, [newStudentId, newStudentName, membersList]);

  const handleStudentIdChange = (val: string) => {
    setNewStudentId(val);
    setActiveLookupField("id");
    const q = val.trim().toLowerCase();
    if (!q) return;
    const exact = membersList.find((m) => m.memberNo.toLowerCase() === q);
    if (exact) {
      setNewStudentName(exact.fullName);
      setActiveLookupField(null);
    }
  };

  const handleStudentNameChange = (val: string) => {
    setNewStudentName(val);
    setActiveLookupField("name");
    const q = val.trim().toLowerCase();
    if (!q) return;
    const exact = membersList.find((m) => m.fullName.toLowerCase() === q);
    if (exact) {
      setNewStudentId(exact.memberNo);
      setActiveLookupField(null);
    }
  };

  const selectSuggestedMember = (m: { memberNo: string; fullName: string }) => {
    setNewStudentId(m.memberNo);
    setNewStudentName(m.fullName);
    setActiveLookupField(null);
  };

  const handleMarkExit = async (recordId: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/attendance/${recordId}`, { method: "PATCH" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to mark exit");
      await fetchDailyAttendance();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to mark exit");
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/attendance/${recordId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete record");
      await fetchDailyAttendance();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete record");
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = newStudentId.trim().toUpperCase();
    const name = newStudentName.trim();
    if (!id && !name) {
      setErrorMsg("Please enter Student ID or Student Name");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: id,
          studentName: name,
          date: selectedDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to mark entry");

      setNewStudentId("");
      setNewStudentName("");
      setShowCheckInForm(false);
      await fetchDailyAttendance();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to mark entry");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDailyCsv = () => {
    downloadCsv(
      `attendance-${selectedDate}.csv`,
      ["Date", "Student ID", "Student Name", "Entry Time", "Exit Time", "Duration", "Status"],
      dailyRecords.map((r) => [
        r.date,
        r.studentId,
        r.studentName,
        r.entryTime,
        r.exitTime,
        r.duration,
        r.status,
      ])
    );
  };

  const handleExportMonthlyCsv = () => {
    if (reportView === "students") {
      downloadCsv(
        `monthly-attendance-students-${selectedMonth}.csv`,
        ["Month", "Student ID", "Student Name", "Days Present", "Total Visits", "Total Hours", "Last Visit"],
        studentMonthlySummary.map((s) => [
          selectedMonth,
          s.studentId,
          s.studentName,
          s.daysPresent,
          s.visits,
          s.totalHours,
          s.lastVisit,
        ])
      );
    } else {
      downloadCsv(
        `monthly-attendance-daily-${selectedMonth}.csv`,
        ["Date", "Total Visits", "Currently IN", "Checked OUT", "Total Study Hours"],
        dayMonthlySummary.map((d) => [
          d.date,
          d.total,
          d.inCount,
          d.outCount,
          d.totalHours,
        ])
      );
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#e2f6ee] text-[#0d7a55] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Live Attendance &amp; Reports
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Track daily student entry/exit and generate monthly attendance reports.
            </p>
          </div>
        </div>

        {activeTab === "daily" ? (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={fetchDailyAttendance}
              disabled={loadingDaily}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shadow-xs cursor-pointer disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDaily ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={handleExportDailyCsv}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => setShowCheckInForm(!showCheckInForm)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0d7a55] hover:bg-[#0a6344] text-white text-xs font-semibold transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Mark Entry</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 self-start sm:self-auto print:hidden">
            <button
              onClick={fetchMonthlyReport}
              disabled={loadingMonthly}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shadow-xs cursor-pointer disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingMonthly ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              onClick={handleExportMonthlyCsv}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0d7a55] hover:bg-[#0a6344] text-white text-xs font-semibold transition shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Monthly CSV</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-3 rounded-xl">
          {errorMsg}
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6 overflow-x-auto text-xs font-medium pt-1 print:hidden">
        <button
          onClick={() => setActiveTab("daily")}
          className={`pb-2.5 font-medium transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            activeTab === "daily"
              ? "border-b-2 border-[#0d7a55] text-[#0d7a55] font-semibold"
              : "border-b-2 border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Daily Attendance
        </button>
        <button
          onClick={() => setActiveTab("monthly")}
          className={`pb-2.5 font-medium transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
            activeTab === "monthly"
              ? "border-b-2 border-[#0d7a55] text-[#0d7a55] font-semibold"
              : "border-b-2 border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Monthly Report
        </button>
      </div>

      {/* TAB 1: DAILY ATTENDANCE */}
      {activeTab === "daily" && (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{dailySummary.inCount}</div>
                <div className="text-xs text-slate-500">Currently IN</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{dailySummary.outCount}</div>
                <div className="text-xs text-slate-500">Checked OUT</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{dailySummary.total}</div>
                <div className="text-xs text-slate-500">
                  Visits on {selectedDate === today ? "Today" : selectedDate}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Check-In Form */}
          {showCheckInForm && (
            <form
              onSubmit={handleCheckIn}
              className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                <div className="flex-1 relative">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Student ID
                  </label>
                  <input
                    type="text"
                    value={newStudentId}
                    onChange={(e) => handleStudentIdChange(e.target.value)}
                    onFocus={() => setActiveLookupField("id")}
                    placeholder="e.g. GPL-2026-0033"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0d7a55]"
                  />
                  {idSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-48 overflow-y-auto divide-y divide-slate-100">
                      {idSuggestions.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => selectSuggestedMember(m)}
                          className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <span className="font-mono font-semibold text-slate-900">
                            {m.memberNo}
                          </span>
                          <span className="text-slate-600 truncate">{m.fullName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex-1 relative">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Student Name
                  </label>
                  <input
                    type="text"
                    value={newStudentName}
                    onChange={(e) => handleStudentNameChange(e.target.value)}
                    onFocus={() => setActiveLookupField("name")}
                    placeholder="Type ID or Name to auto-fill..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#0d7a55]"
                  />
                  {nameSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-48 overflow-y-auto divide-y divide-slate-100">
                      {nameSuggestions.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => selectSuggestedMember(m)}
                          className="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <span className="font-medium text-slate-900 truncate">
                            {m.fullName}
                            {m.fatherName ? (
                              <span className="text-slate-400 font-normal">
                                {" "}
                                ({m.fatherName})
                              </span>
                            ) : null}
                          </span>
                          <span className="font-mono text-[11px] text-[#0d7a55] shrink-0">
                            {m.memberNo}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg bg-[#0d7a55] hover:bg-[#0a6344] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? "Saving..." : "Check In"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCheckInForm(false);
                      setActiveLookupField(null);
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {matchedMember && (
                <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-lg px-3 py-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>
                    <strong>Member:</strong> {matchedMember.fullName} ({matchedMember.memberNo})
                  </span>
                  {matchedMember.fatherName && (
                    <span>
                      <strong>Father:</strong> {matchedMember.fatherName}
                    </span>
                  )}
                  {matchedMember.phone && (
                    <span>
                      <strong>Phone:</strong> {matchedMember.phone}
                    </span>
                  )}
                </div>
              )}
            </form>
          )}

          {/* Live Attendance Table Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-widest uppercase font-bold text-[#0d7a55]">
                  DAILY TRACKING
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  Live Attendance Table
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-[#0d7a55]"
                  />
                  {selectedDate !== today && (
                    <button
                      onClick={() => setSelectedDate(today)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Today
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={attendanceSearch}
                    onChange={(e) => setAttendanceSearch(e.target.value)}
                    placeholder="Search ID or name..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#0d7a55]"
                  />
                </div>

                <div className="flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
                  {(["ALL", "IN", "OUT"] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setAttendanceFilter(status)}
                      className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                        attendanceFilter === status
                          ? "bg-white text-[#0d7a55] shadow-xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {status === "ALL" ? "All" : status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#f2f7f4] border-b border-slate-200/80 text-[11px] font-bold text-[#536b60] uppercase tracking-wider">
                    <th className="py-3 px-5">Student ID</th>
                    <th className="py-3 px-5">Student Name</th>
                    <th className="py-3 px-5">Entry Time</th>
                    <th className="py-3 px-5">Exit Time</th>
                    <th className="py-3 px-5">Duration</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dailyRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-5 font-mono font-semibold text-slate-900">
                        {rec.studentId}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-800">
                        {rec.studentName}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">{rec.entryTime}</td>
                      <td className="py-3.5 px-5 text-slate-600">{rec.exitTime}</td>
                      <td className="py-3.5 px-5 font-medium text-slate-700">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {rec.duration}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        {rec.status === "IN" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            IN
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                            OUT
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {rec.status === "IN" ? (
                            <button
                              onClick={() => handleMarkExit(rec.id)}
                              className="px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs cursor-pointer"
                            >
                              Mark Exit
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Completed</span>
                          )}
                          <button
                            onClick={() => handleDeleteRecord(rec.id)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loadingDaily && dailyRecords.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                        No attendance records for {selectedDate}.
                      </td>
                    </tr>
                  )}
                  {loadingDaily && dailyRecords.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                        Loading attendance records...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: MONTHLY REPORT */}
      {activeTab === "monthly" && (
        <>
          {/* Monthly KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {monthlyStats.totalVisits}
                </div>
                <div className="text-xs text-slate-500">Total Monthly Visits</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {monthlyStats.uniqueStudents}
                </div>
                <div className="text-xs text-slate-500">Unique Students</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {monthlyStats.avgDaily}
                </div>
                <div className="text-xs text-slate-500">
                  Avg. Visits / Day ({monthlyStats.activeDays} days)
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {monthlyStats.totalHours}
                </div>
                <div className="text-xs text-slate-500">Total Study Hours</div>
              </div>
            </div>
          </div>

          {/* Monthly Report Table Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-widest uppercase font-bold text-[#0d7a55]">
                  MONTHLY ANALYTICS
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  Monthly Attendance Report ({selectedMonth})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-[#0d7a55]"
                />
                <div className="flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
                  <button
                    onClick={() => setReportView("students")}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      reportView === "students"
                        ? "bg-white text-[#0d7a55] shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Student-wise
                  </button>
                  <button
                    onClick={() => setReportView("days")}
                    className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                      reportView === "days"
                        ? "bg-white text-[#0d7a55] shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Day-wise
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              {reportView === "students" ? (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#f2f7f4] border-b border-slate-200/80 text-[11px] font-bold text-[#536b60] uppercase tracking-wider">
                      <th className="py-3 px-5">Student ID</th>
                      <th className="py-3 px-5">Student Name</th>
                      <th className="py-3 px-5">Days Present</th>
                      <th className="py-3 px-5">Total Visits</th>
                      <th className="py-3 px-5">Total Hours</th>
                      <th className="py-3 px-5">Avg. Duration</th>
                      <th className="py-3 px-5">Last Visit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {studentMonthlySummary.map((s) => (
                      <tr key={s.studentId} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-5 font-mono font-semibold text-slate-900">
                          {s.studentId}
                        </td>
                        <td className="py-3.5 px-5 font-medium text-slate-800">
                          {s.studentName}
                        </td>
                        <td className="py-3.5 px-5 text-slate-700 font-semibold">
                          {s.daysPresent} {s.daysPresent === 1 ? "day" : "days"}
                        </td>
                        <td className="py-3.5 px-5 text-slate-600">{s.visits}</td>
                        <td className="py-3.5 px-5 font-semibold text-[#0d7a55]">
                          {s.totalHours}
                        </td>
                        <td className="py-3.5 px-5 text-slate-600">{s.avgHours}</td>
                        <td className="py-3.5 px-5 text-slate-500">{s.lastVisit}</td>
                      </tr>
                    ))}
                    {!loadingMonthly && studentMonthlySummary.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                          No attendance records found for {selectedMonth}.
                        </td>
                      </tr>
                    )}
                    {loadingMonthly && studentMonthlySummary.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                          Loading monthly report...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#f2f7f4] border-b border-slate-200/80 text-[11px] font-bold text-[#536b60] uppercase tracking-wider">
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-5">Total Visits</th>
                      <th className="py-3 px-5">Currently IN</th>
                      <th className="py-3 px-5">Checked OUT</th>
                      <th className="py-3 px-5">Total Study Hours</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dayMonthlySummary.map((d) => (
                      <tr key={d.date} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-5 font-mono font-semibold text-slate-900">
                          {d.date}
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-slate-800">
                          {d.total}
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                            {d.inCount} IN
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                            {d.outCount} OUT
                          </span>
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-[#0d7a55]">
                          {d.totalHours}
                        </td>
                      </tr>
                    ))}
                    {!loadingMonthly && dayMonthlySummary.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                          No attendance records found for {selectedMonth}.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
