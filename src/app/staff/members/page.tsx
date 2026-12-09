"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import {
  Users,
  UserPlus,
  Download,
  SlidersHorizontal,
  Search,
  MoreHorizontal,
  CheckCircle2,
  X,
  CreditCard,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Printer,
  ShieldAlert,
  User,
  HelpCircle,
  AlertCircle,
  Ban,
  Check,
  RefreshCw,
  Sparkles,
  Copy,
  Eye,
  EyeOff,
  Key,
} from "lucide-react";
import { useStaff } from "@/context/StaffContext";
import QRCodeSVG from "@/components/QRCodeSVG";
import BarcodeSVG from "@/components/BarcodeSVG";

interface MemberRecord {
  id: string;
  name: string;
  fatherName?: string;
  subtitle: string;
  memberNo: string;
  category: "Adult" | "Student" | "Senior" | "Researcher" | "Govt Staff";
  nextDueDate: string;
  status: "Active" | "Expired" | "Suspended" | "Closed";
  email?: string;
  phone?: string;
  address?: string;
  expiryDate?: string;
  outstandingDues?: number;
}

const sampleMembers: MemberRecord[] = [
  {
    id: "m-1",
    name: "Aranya Sharma",
    subtitle: "+91 98110 23451",
    memberNo: "GPL-2026-0185",
    category: "Adult",
    nextDueDate: "24 Nov 2026",
    status: "Active",
    email: "aranya.sharma@example.com",
    phone: "9811023451",
    address: "Block C, Dantewada",
  },
  {
    id: "m-2",
    name: "Rahul Verma",
    subtitle: "+91 98711 54321",
    memberNo: "STU-2026-0984",
    category: "Student",
    nextDueDate: "21 Nov 2026",
    status: "Active",
    email: "rahul.verma@example.com",
    phone: "9871154321",
    address: "Govt PG College, Dantewada",
  },
  {
    id: "m-3",
    name: "Meera Nair",
    subtitle: "+91 99100 88214",
    memberNo: "GPL-2026-0271",
    category: "Adult",
    nextDueDate: "—",
    status: "Active",
    email: "meera.nair@example.com",
    phone: "9910088214",
    address: "Main Market, Geedam",
  },
  {
    id: "m-4",
    name: "Kabir Singh",
    subtitle: "+91 98101 77332",
    memberNo: "GPL-2026-0455",
    category: "Senior",
    nextDueDate: "18 Nov 2026",
    status: "Active",
    email: "kabir.singh@example.com",
    phone: "9810177332",
    address: "Station Road, Dantewada",
  },
  {
    id: "m-5",
    name: "Ananya Iyer",
    subtitle: "+91 98188 99112",
    memberNo: "STU-2026-0312",
    category: "Student",
    nextDueDate: "28 Nov 2026",
    status: "Active",
    email: "ananya.iyer@example.com",
    phone: "9818899112",
    address: "Polytechnic Campus, Dantewada",
  },
];

export default function StaffMembersPage() {
  const { previewData } = useStaff();
  const [membersList, setMembersList] = useState<MemberRecord[]>(sampleMembers);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Per-member password visibility and custom state
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [memberPasswords, setMemberPasswords] = useState<Record<string, string>>({});
  const [resetPasswordMember, setResetPasswordMember] = useState<MemberRecord | null>(null);
  const [newResetPassword, setNewResetPassword] = useState("");
  const [submittingReset, setSubmittingReset] = useState(false);

  // Modals state
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [selectedCardMember, setSelectedCardMember] = useState<MemberRecord | null>(null);
  const [activeActionDropdown, setActiveActionDropdown] = useState<string | null>(null);
  const [notificationToast, setNotificationToast] = useState<{ msg: string; isError?: boolean } | null>(null);

  // Registration Form State
  const [newName, setNewName] = useState("");
  const [newFatherName, setNewFatherName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newCategory, setNewCategory] = useState<"Adult" | "Student" | "Senior" | "Researcher" | "Govt Staff">("Adult");
  const [newAddress, setNewAddress] = useState("");
  const [newUserId, setNewUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [registeredCredentials, setRegisteredCredentials] = useState<{
    fullName: string;
    memberNo: string;
    email: string;
    password?: string;
    category: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const generateCredentials = useCallback((cat: string = "Adult") => {
    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const prefix = cat === "Student" ? "STU" : "GPL";
    const generatedId = `${prefix}-${year}-${randomSuffix}`;
    const num = Math.floor(100 + Math.random() * 900);
    const spec = ["@", "#", "$", "!"][Math.floor(Math.random() * 4)];
    const passPrefix = cat === "Student" ? "Stu" : "Lib";
    const generatedPass = `${passPrefix}@${year}${spec}${num}`;

    setNewUserId(generatedId);
    setNewPassword(generatedPass);
  }, []);

  useEffect(() => {
    if (registerModalOpen && !newUserId) {
      generateCredentials(newCategory);
    }
  }, [registerModalOpen, newCategory, newUserId, generateCredentials]);

  const filterRef = useRef<HTMLDivElement>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string, isError = false) => {
    setNotificationToast({ msg, isError });
    setTimeout(() => setNotificationToast(null), 10500);
  }, []);

  const mapBackendMember = (m: any): MemberRecord => {
    let cat: "Adult" | "Student" | "Senior" | "Researcher" | "Govt Staff" = "Adult";
    if (m.category === "STUDENT") cat = "Student";
    else if (m.category === "SENIOR_CITIZEN") cat = "Senior";
    else if (m.category === "RESEARCHER") cat = "Researcher";
    else if (m.category === "GOVT_STAFF") cat = "Govt Staff";

    let stat: "Active" | "Expired" | "Suspended" | "Closed" = "Active";
    if (m.status === "EXPIRED") stat = "Expired";
    else if (m.status === "SUSPENDED") stat = "Suspended";
    else if (m.status === "CLOSED") stat = "Closed";

    const nextDue = m.loans && m.loans[0]
      ? new Date(m.loans[0].dueDate).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—";

    const totalDues = Array.isArray(m.feeCharges)
      ? m.feeCharges.reduce((acc: number, c: any) => acc + (c.balance || 0), 0)
      : 0;

    return {
      id: m.id,
      name: m.fullName,
      fatherName: m.fatherName || undefined,
      subtitle: m.phone || (m.address ? m.address.slice(0, 30) : "Patron Record"),
      memberNo: m.memberNo,
      category: cat,
      nextDueDate: nextDue,
      status: stat,
      email: m.email,
      phone: m.phone,
      address: m.address,
      expiryDate: m.expiryDate,
      outstandingDues: Number(totalDues.toFixed(2)),
    };
  };

  const copyFullCredentials = (member: MemberRecord, pass?: string) => {
    const finalPass = pass || memberPasswords[member.id] || (member.category === "Student" ? "Stu@2026#123" : "Member@123");
    const text =
      `🏛️ District Public Library - Patron Access Credentials\n` +
      `Member Name: ${member.name}\n` +
      `User ID / Member No: ${member.memberNo}\n` +
      `Login Password: ${finalPass}\n` +
      `Category: ${member.category}\n` +
      `Portal Login: ${typeof window !== "undefined" ? window.location.origin : ""}/login`;
    navigator.clipboard.writeText(text);
    showToast(`Credentials for ${member.name} copied to clipboard!`);
  };

  const loadMembers = useCallback(async () => {
    if (previewData) {
      setMembersList(sampleMembers);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/members");
      if (res.ok) {
        const data = await res.json();
        if (data.members && data.members.length > 0) {
          setMembersList(data.members.map(mapBackendMember));
        } else {
          setMembersList(sampleMembers);
        }
      } else {
        setMembersList(sampleMembers);
      }
    } catch {
      setMembersList(sampleMembers);
    } finally {
      setLoading(false);
    }
  }, [previewData]);

  const handleResetMemberPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordMember) return;
    setSubmittingReset(true);
    try {
      const res = await fetch(`/api/members/${resetPasswordMember.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_password",
          password: newResetPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password");

      setMemberPasswords((prev) => ({
        ...prev,
        [resetPasswordMember.id]: newResetPassword.trim(),
      }));

      showToast(`Password for ${resetPasswordMember.name} reset to "${newResetPassword.trim()}"!`);
      setResetPasswordMember(null);
    } catch (err: any) {
      showToast(err.message || "Failed to reset password", true);
    } finally {
      setSubmittingReset(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFiltersOpen(false);
      }
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setActiveActionDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredMembers = useMemo(() => {
    return membersList.filter((m) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.memberNo.toLowerCase().includes(q) ||
        (m.email && m.email.toLowerCase().includes(q)) ||
        (m.phone && m.phone.toLowerCase().includes(q));
      const matchCategory = categoryFilter === "All" || m.category === categoryFilter;
      const matchStatus = statusFilter === "All" || m.status === statusFilter;
      return matchSearch && matchCategory && matchStatus;
    });
  }, [membersList, searchQuery, categoryFilter, statusFilter]);

  // Compute live KPIs
  const activeCount = useMemo(() => membersList.filter((m) => m.status === "Active").length, [membersList]);
  const expiredCount = useMemo(() => membersList.filter((m) => m.status === "Expired").length, [membersList]);
  const suspendedCount = useMemo(() => membersList.filter((m) => m.status === "Suspended").length, [membersList]);
  const totalCount = membersList.length;

  const handleExportCSV = () => {
    const headers = ["Member No", "Name", "Category", "Next Due Date", "Status", "Email", "Phone", "Address"];
    const rows = filteredMembers.map((m) => [
      m.memberNo,
      `"${m.name}"`,
      m.category,
      m.nextDueDate,
      m.status,
      m.email || "",
      m.phone || "",
      `"${m.address || ""}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Janata_Library_Members_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("Member register exported as CSV successfully.");
  };

  const handleRegisterMember = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPhone.trim() && newPhone.trim().length !== 10) {
      showToast("कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें (Must be 10 digits)", true);
      return;
    }

    setSubmitting(true);

    const categoryEnumMap: Record<string, string> = {
      Adult: "GENERAL_CITIZEN",
      Student: "STUDENT",
      Senior: "SENIOR_CITIZEN",
      Researcher: "RESEARCHER",
      "Govt Staff": "GOVT_STAFF",
    };

    const finalPassword = newPassword.trim() || (newCategory === "Student" ? `Stu@${new Date().getFullYear()}#123` : "Member@123");
    const finalUserId = newUserId.trim() || undefined;

    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newName.trim(),
          fatherName: newFatherName.trim() || undefined,
          email: `member-${Date.now()}@janatalibrary.local`,
          phone: newPhone.trim() || undefined,
          address: newAddress.trim() || undefined,
          category: categoryEnumMap[newCategory] || "GENERAL_CITIZEN",
          password: finalPassword,
          memberNo: finalUserId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to register member");
      }

      showToast(`Registered member ${data.member.fullName} (${data.member.memberNo}) successfully.`);
      setRegisterModalOpen(false);

      setRegisteredCredentials({
        fullName: data.member.fullName,
        memberNo: data.member.memberNo,
        email: data.member.email,
        password: finalPassword,
        category: newCategory,
      });

      setNewName("");
      setNewFatherName("");
      setNewPhone("");
      setNewAddress("");
      setNewUserId("");
      setNewPassword("");
      loadMembers();
    } catch (err: any) {
      showToast(err.message || "Registration failed", true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenewMember = async (id: string) => {
    setActiveActionDropdown(null);
    try {
      const res = await fetch(`/api/members/${id}/renew`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Renewal failed");
      }
      showToast(`Membership renewed successfully until ${new Date(data.newExpiryDate).toLocaleDateString("en-GB")}.`);
      loadMembers();
    } catch (err: any) {
      showToast(err.message || "Renewal failed", true);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    setActiveActionDropdown(null);
    const newStatus = currentStatus === "Active" ? "SUSPENDED" : "ACTIVE";
    try {
      const res = await fetch(`/api/members/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Status update failed");
      }
      showToast(`Member marked as ${newStatus}.`);
      loadMembers();
    } catch (err: any) {
      showToast(err.message || "Failed to update member status", true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notificationToast && (
        <div
          className={`fixed bottom-6 right-6 z-50 text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs flex items-center gap-2 border ${
            notificationToast.isError
              ? "bg-rose-700 border-rose-500"
              : "bg-[#0d7a55] border-emerald-400"
          }`}
        >
          {notificationToast.isError ? (
            <AlertCircle className="w-4 h-4 text-rose-200" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          )}
          <span>{notificationToast.msg}</span>
        </div>
      )}

      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#e2f6ee] text-[#0d7a55] flex items-center justify-center shrink-0 shadow-xs">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Members Directory
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Review membership status, enrolment records, and digital credentials.
            </p>
          </div>
        </div>

        {/* Action Buttons Top Right */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => loadMembers()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold shadow-xs transition cursor-pointer"
            title="Refresh Directory"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Export Register</span>
          </button>

          <button
            onClick={() => setRegisterModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0d7a55] hover:bg-[#0a6344] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Member</span>
          </button>
        </div>
      </div>

      {/* 2. Top 4 Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Members */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#e6f7f0] text-[#0d7a55] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums leading-tight">
              {activeCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Active Members</div>
          </div>
        </div>

        {/* Total Registered */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#e8f2fe] text-[#2563eb] flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums leading-tight">
              {totalCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Total Enrolled</div>
          </div>
        </div>

        {/* Expired Memberships */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#fdeeed] text-[#dc2626] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-[#dc2626] tabular-nums leading-tight">
              {expiredCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Expired Memberships</div>
          </div>
        </div>

        {/* Suspended Members */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[#f0edfb] text-[#7c3aed] flex items-center justify-center shrink-0">
            <Ban className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums leading-tight">
              {suspendedCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Suspended Accounts</div>
          </div>
        </div>
      </div>

      {/* 3. Search and Filters Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search member name, ID, phone, or email..."
            className="w-full pl-10 pr-3.5 py-2 bg-slate-50/80 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-[#0d7a55] focus:bg-white transition"
          />
        </div>

        {/* Filters Popover */}
        <div className="relative w-full sm:w-auto" ref={filterRef}>
          <button
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>Filters</span>
            {(categoryFilter !== "All" || statusFilter !== "All") && (
              <span className="w-2 h-2 rounded-full bg-[#0d7a55]" />
            )}
          </button>

          {/* Filters Dropdown Popover */}
          {filtersOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-40 text-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="font-bold text-slate-800">Filter Members</span>
                <button
                  onClick={() => {
                    setCategoryFilter("All");
                    setStatusFilter("All");
                  }}
                  className="text-slate-400 hover:text-slate-700 text-[11px] cursor-pointer"
                >
                  Reset
                </button>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Category</label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 focus:outline-[#0d7a55]"
                >
                  <option value="All">All Categories</option>
                  <option value="Adult">Adult Citizen</option>
                  <option value="Student">Student</option>
                  <option value="Senior">Senior Citizen</option>
                  <option value="Researcher">Researcher</option>
                  <option value="Govt Staff">Govt Staff</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-800 focus:outline-[#0d7a55]"
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Expired">Expired</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>

              <button
                onClick={() => setFiltersOpen(false)}
                className="w-full py-2 rounded-xl bg-[#0d7a55] text-white font-medium hover:bg-[#0a6344] cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4. Members Table Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-widest uppercase font-bold text-[#0d7a55]">
              PATRON REGISTRY
            </p>
            <h3 className="text-lg font-bold text-slate-900 mt-0.5">
              Enrolled Library Members
            </h3>
          </div>
          <span className="text-xs font-mono bg-slate-100 text-slate-600 px-3 py-1 rounded-full self-start sm:self-auto">
            {filteredMembers.length} records matching
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f2f7f4] border-b border-slate-200/80 text-[11px] font-bold text-[#536b60] uppercase tracking-wider">
                <th className="py-3 px-4">MEMBER</th>
                <th className="py-3 px-4">PHONE &amp; ADDRESS</th>
                <th className="py-3 px-4">LOGIN CREDENTIALS (USER ID & PASSWORD)</th>
                <th className="py-3 px-4">CATEGORY</th>
                <th className="py-3 px-4">NEXT DUE DATE</th>
                <th className="py-3 px-4">STATUS</th>
                <th className="py-3 px-4 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No members match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const currentPass = memberPasswords[member.id] || (member.category === "Student" ? "Stu@2026#123" : "Member@123");
                  const isVisible = visiblePasswords[member.id] || false;

                  return (
                    <tr key={member.id} className="hover:bg-slate-50/80 transition group">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#e2f6ee] text-[#0d7a55] flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 leading-tight">
                              {member.name}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {member.fatherName
                                ? `Father: ${member.fatherName}`
                                : member.email && !member.email.endsWith("@janatalibrary.local")
                                ? member.email
                                : member.subtitle}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 max-w-[230px]">
                        <div className="font-mono text-[11px] font-semibold text-slate-800">
                          {member.phone || "—"}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug break-words">
                          {member.address || "—"}
                        </div>
                      </td>

                      {/* Official Credentials Box for Librarian */}
                      <td className="py-3.5 px-4">
                        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 w-60">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="text-slate-500 font-sans font-medium text-[10px]">User ID:</span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 tracking-tight">{member.memberNo}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(member.memberNo);
                                  showToast(`User ID ${member.memberNo} copied!`);
                                }}
                                className="p-1 hover:bg-slate-200/80 rounded text-slate-400 hover:text-slate-700 transition cursor-pointer"
                                title="Copy User ID"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="text-slate-500 font-sans font-medium text-[10px]">Password:</span>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-emerald-800 tracking-wider">
                                {isVisible ? currentPass : "••••••••••"}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setVisiblePasswords((prev) => ({ ...prev, [member.id]: !prev[member.id] }));
                                }}
                                className="p-1 hover:bg-slate-200/80 rounded text-slate-400 hover:text-slate-700 transition cursor-pointer"
                                title={isVisible ? "Hide Password" : "Show Password"}
                              >
                                {isVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(currentPass);
                                  showToast(`Password copied for ${member.name}!`);
                                }}
                                className="p-1 hover:bg-slate-200/80 rounded text-slate-400 hover:text-emerald-700 transition cursor-pointer"
                                title="Copy Password"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => copyFullCredentials(member, currentPass)}
                            className="w-full mt-1 py-1 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[10px] font-semibold text-slate-700 flex items-center justify-center gap-1 transition cursor-pointer shadow-2xs"
                          >
                            <Key className="w-3 h-3 text-amber-600" />
                            <span>Copy Credentials</span>
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {member.category}
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 text-xs">
                        {member.nextDueDate}
                      </td>

                      <td className="py-3.5 px-4">
                        {member.status === "Active" ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-medium bg-[#e2f6ee] text-[#0d7a55] border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0d7a55]" />
                            <span>Active</span>
                          </span>
                        ) : member.status === "Suspended" ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-medium bg-[#fef3c7] text-[#92400e] border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#d97706]" />
                            <span>Suspended</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-medium bg-[#fee2e2] text-[#b91c1c] border border-rose-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#b91c1c]" />
                            <span>{member.status}</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveActionDropdown(
                              activeActionDropdown === member.id ? null : member.id
                            );
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                          title="Actions"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {activeActionDropdown === member.id && (
                          <div
                            ref={actionMenuRef}
                            className="absolute right-5 mt-1 w-52 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-30 text-left text-xs"
                          >
                            <button
                              onClick={() => {
                                setSelectedCardMember(member);
                                setActiveActionDropdown(null);
                              }}
                              className="w-full px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              <CreditCard className="w-3.5 h-3.5 text-[#0d7a55]" />
                              <span>View Digital Card</span>
                            </button>
                            <button
                              onClick={() => {
                                setRegisteredCredentials({
                                  fullName: member.name,
                                  memberNo: member.memberNo,
                                  email: member.email || "",
                                  password: currentPass,
                                  category: member.category,
                                });
                                setActiveActionDropdown(null);
                              }}
                              className="w-full px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              <Key className="w-3.5 h-3.5 text-amber-600" />
                              <span>View Credentials Slip</span>
                            </button>
                            <button
                              onClick={() => {
                                setResetPasswordMember(member);
                                setNewResetPassword(currentPass);
                                setActiveActionDropdown(null);
                              }}
                              className="w-full px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Reset Password</span>
                            </button>
                            <button
                              onClick={() => handleRenewMember(member.id)}
                              className="w-full px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              <Calendar className="w-3.5 h-3.5 text-blue-600" />
                              <span>Renew Membership</span>
                            </button>
                            <button
                              onClick={() => handleToggleStatus(member.id, member.status)}
                              className="w-full px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              {member.status === "Active" ? (
                                <>
                                  <Ban className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Suspend Member</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Activate Member</span>
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                showToast(`Due reminder notice dispatched to ${member.name}.`);
                                setActiveActionDropdown(null);
                              }}
                              className="w-full px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium"
                            >
                              <Mail className="w-3.5 h-3.5 text-slate-500" />
                              <span>Send Notice</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="py-3 px-5 bg-slate-50/70 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
            <span>Digital patron registry synchronized with district records & DPDP privacy standards.</span>
          </div>
          <button
            onClick={() => setPrivacyModalOpen(true)}
            className="hover:text-[#0d7a55] underline underline-offset-2 transition cursor-pointer font-medium"
          >
            Privacy details
          </button>
        </div>
      </div>

      {/* REGISTER MEMBER MODAL */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#e2f6ee] text-[#0d7a55] flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Register New Citizen Member
                  </h3>
                  <p className="text-xs text-slate-500">Enrolment & borrow quota issuance</p>
                </div>
              </div>
              <button
                onClick={() => setRegisterModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterMember} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Full Legal Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Smt. Gayatri Devi"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-[#0d7a55]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Father&apos;s Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Kumar / पिता का नाम"
                    value={newFatherName}
                    onChange={(e) => setNewFatherName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-[#0d7a55]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-medium">
                      Phone / Mobile
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {newPhone ? `${newPhone.length}/10` : "10 Digits"}
                    </span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="उदा. 9876543210 (10 अंक)"
                    value={newPhone}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setNewPhone(digits);
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-[#0d7a55]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Membership Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => {
                    const cat = e.target.value as any;
                    setNewCategory(cat);
                    generateCredentials(cat);
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-[#0d7a55] bg-white"
                >
                  <option value="Adult">Adult Citizen</option>
                  <option value="Student">Student</option>
                  <option value="Senior">Senior Citizen</option>
                  <option value="Researcher">Researcher</option>
                  <option value="Govt Staff">Government Staff</option>
                </select>
              </div>

              {/* AUTO-GENERATED CREDENTIALS FOR ALL MEMBERS */}
              <div className="p-3 bg-emerald-50/70 border border-emerald-300 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-emerald-900 font-semibold text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Auto-Generated Login Credentials (लॉगिन विवरण)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => generateCredentials(newCategory)}
                    className="text-[11px] text-emerald-800 hover:text-emerald-950 font-medium flex items-center gap-1 bg-white px-2 py-0.5 rounded-lg border border-emerald-200 shadow-xs cursor-pointer hover:bg-emerald-50 transition"
                    title="नया आईडी व पासवर्ड जनरेट करें"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Regenerate</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 font-medium mb-1">
                      User ID / Member No.
                    </label>
                    <input
                      type="text"
                      value={newUserId}
                      onChange={(e) => setNewUserId(e.target.value.toUpperCase())}
                      placeholder={newCategory === "Student" ? "STU-2026-XXXX" : "GPL-2026-XXXX"}
                      className="w-full px-2.5 py-1.5 font-mono text-xs font-bold text-emerald-950 bg-white border border-emerald-300 rounded-lg focus:outline-[#0d7a55]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 font-medium mb-1">
                      Login Password
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Password"
                        className="w-full px-2.5 py-1.5 font-mono text-xs font-bold text-emerald-950 bg-white border border-emerald-300 rounded-lg focus:outline-[#0d7a55] pr-14"
                      />
                      <div className="absolute right-1 flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title={showPassword ? "Hide" : "Show"}
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`User ID: ${newUserId}\nPassword: ${newPassword}`);
                            showToast("लॉगिन क्रेडेंशियल्स कॉपी हो गए!");
                          }}
                          className="p-1 text-slate-400 hover:text-emerald-700 cursor-pointer"
                          title="Copy credentials"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-emerald-800 leading-tight">
                  💡 सदस्य इस User ID और पासवर्ड का उपयोग करके सीधे लॉगिन कर सकेंगे।
                </p>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  Residential Address
                </label>
                <textarea
                  rows={2}
                  placeholder="Street, City, Postal Code"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-[#0d7a55]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRegisterModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#0d7a55] hover:bg-[#0a6344] text-white font-medium shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Registering..." : "Confirm & Issue Member No."}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OFFICIAL CREDENTIALS SLIP POPUP */}
      {registeredCredentials && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-emerald-300 max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#0d7a55] flex items-center justify-center font-bold">
                  <Key className="w-4 h-4 text-[#0d7a55]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Member Login Credentials
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    आधिकारिक सदस्य लॉगिन क्रेडेंशियल्स
                  </p>
                </div>
              </div>
              <button
                onClick={() => setRegisteredCredentials(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5 text-xs">
              <div className="flex justify-between items-center border-b border-emerald-200/60 pb-1.5">
                <span className="text-slate-500">Full Name:</span>
                <span className="font-bold text-slate-900">{registeredCredentials.fullName}</span>
              </div>
              <div className="flex justify-between items-center border-b border-emerald-200/60 pb-1.5">
                <span className="text-slate-500">Category:</span>
                <span className="font-semibold text-emerald-800">{registeredCredentials.category}</span>
              </div>
              <div className="flex justify-between items-center border-b border-emerald-200/60 pb-1.5 font-mono">
                <span className="text-slate-500 font-sans">User ID / Member No:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#0d7a55] text-sm">{registeredCredentials.memberNo}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(registeredCredentials.memberNo);
                      showToast("User ID copied!");
                    }}
                    className="p-1 hover:bg-emerald-100 rounded text-emerald-700 cursor-pointer"
                    title="Copy User ID"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-slate-500 font-sans">Login Password:</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#0d7a55] text-sm">{registeredCredentials.password}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (registeredCredentials.password) {
                        navigator.clipboard.writeText(registeredCredentials.password);
                        showToast("Password copied!");
                      }
                    }}
                    className="p-1 hover:bg-emerald-100 rounded text-emerald-700 cursor-pointer"
                    title="Copy Password"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-tight">
              💡 यह क्रेडेंशियल पर्ची सदस्य को सीधे दी जा सकती है या WhatsApp/SMS पर भेजी जा सकती है।
            </p>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `🏛️ District Public Library - Member Login Credentials\n` +
                    `Member Name: ${registeredCredentials.fullName}\n` +
                    `Category: ${registeredCredentials.category}\n` +
                    `User ID / Member No: ${registeredCredentials.memberNo}\n` +
                    `Login Password: ${registeredCredentials.password}\n` +
                    `Portal URL: ${window.location.origin}/login`
                  );
                  showToast("क्रेडेंशियल्स क्लिपबोर्ड पर कॉपी हो गए!");
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-[#0d7a55] hover:bg-[#0a6344] text-white font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy All</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                title="Print Slip"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => setRegisteredCredentials(null)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-medium cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetPasswordMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Reset Member Password
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    नया पासवर्ड सेट करें ({resetPasswordMember.name})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setResetPasswordMember(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetMemberPassword} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Member:</span>
                  <span className="font-bold text-slate-800 font-sans">{resetPasswordMember.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">User ID:</span>
                  <span className="font-bold text-emerald-800">{resetPasswordMember.memberNo}</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 font-medium">New Password *</label>
                  <button
                    type="button"
                    onClick={() => setNewResetPassword("Member@123")}
                    className="text-[10px] text-indigo-600 hover:underline font-medium cursor-pointer"
                  >
                    Set Member@123
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={newResetPassword}
                  onChange={(e) => setNewResetPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-indigo-600 font-mono font-bold text-slate-800"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetPasswordMember(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReset || !newResetPassword.trim()}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {submittingReset ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIGITAL MEMBER CARD MODAL */}
      {selectedCardMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Digital Citizen Credential
              </span>
              <button
                onClick={() => setSelectedCardMember(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Smart Library Card Visual in Forest Theme */}
            <div className="rounded-2xl p-5 bg-gradient-to-br from-[#012f24] via-[#053d2f] to-[#01231a] text-white shadow-xl space-y-4 relative overflow-hidden border border-emerald-800/50">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-sm tracking-wide">Janata Library</h4>
                  <p className="text-[9px] uppercase tracking-widest text-[#7cdcb5]">
                    GPLMS Member Card
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#0d7a55] text-white flex items-center justify-center font-bold text-xs shadow-md">
                  JL
                </div>
              </div>

              <div className="pt-2 space-y-1">
                <div className="text-base font-bold tracking-tight text-white">
                  {selectedCardMember.name}
                </div>
                <div className="text-xs font-mono text-[#7cdcb5]">
                  {selectedCardMember.memberNo}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-emerald-900/80 text-[10px]">
                <div>
                  <span className="text-emerald-300/70 block">Category</span>
                  <span className="font-semibold text-white">{selectedCardMember.category}</span>
                </div>
                <div>
                  <span className="text-emerald-300/70 block">Status</span>
                  <span className="font-semibold text-[#7cdcb5]">{selectedCardMember.status}</span>
                </div>
                <div className="w-12 h-12 bg-white p-1 rounded-lg shadow-sm flex items-center justify-center">
                  <QRCodeSVG value={`MEMBER-${selectedCardMember.memberNo}`} size={42} />
                </div>
              </div>

              <div className="pt-2 flex justify-center">
                <BarcodeSVG value={selectedCardMember.memberNo} width={220} height={34} showText={false} className="rounded" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Member Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRIVACY DETAILS MODAL */}
      {privacyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <ShieldAlert className="w-4 h-4 text-[#0d7a55]" />
                <span>Privacy & Data Protection Notice</span>
              </div>
              <button
                onClick={() => setPrivacyModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Personal member data in Janata Library Public Library System is managed in
              accordance with the Digital Personal Data Protection (DPDP) Act and Public Records
              standards.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Borrowing history is strictly confidential and is never shared with third parties or
              used for commercial profiling.
            </p>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setPrivacyModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#0d7a55] text-white font-medium hover:bg-[#0a6344] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
