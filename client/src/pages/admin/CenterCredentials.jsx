import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Key,
  Shield,
  Users,
  DollarSign,
  Copy,
  Check,
  Plus,
  Edit,
  Eye,
  EyeOff,
  X,
  MapPin,
  Building2,
} from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";
import Loading from "../../components/common/Loading";
import CustomDataTable from "../../components/common/DataTable";

const CenterCredentials = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [center, setCenter] = useState(null);
  const [centerUsers, setCenterUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Popup Modal Dialog State
  const [showModal, setShowModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "center",
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [centerRes, loginsRes] = await Promise.all([
        api.get(`/centers/${id}`).catch(async () => {
          const all = await api.get("/centers");
          return { data: all.data.find((c) => c._id === id) };
        }),
        api.get(`/centers/${id}/login`).catch(() => ({ data: [] })),
      ]);

      setCenter(centerRes.data || null);
      setCenterUsers(loginsRes.data || []);
    } catch (error) {
      console.error("Error loading center credentials:", error);
      toast.error("Failed to load center credentials");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  const copyToClipboard = (text, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    toast.success(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const copyAllLogins = () => {
    if (!center) return;
    let text = `=====================================\n`;
    text += `DR. ACADEMY - CENTER CREDENTIALS\n`;
    text += `Center: ${center.name} (${center.centerId || "ID: N/A"})\n`;
    text += `Location: ${center.location || "N/A"}\n`;
    text += `=====================================\n\n`;

    const roles = [
      { key: "center", name: "Center Admin" },
      { key: "center-hr", name: "Center HR" },
      { key: "center-finance", name: "Center Finance" },
    ];

    roles.forEach(({ key, name }) => {
      const u = centerUsers.find((acc) => acc.role === key);
      text += `[${name}]\n`;
      if (u) {
        text += `  • Name: ${u.name}\n`;
        text += `  • Email (Username): ${u.email}\n\n`;
      } else {
        text += `  • Status: Not yet configured\n\n`;
      }
    });

    text += `Login URL: ${window.location.origin}/login\n`;

    navigator.clipboard.writeText(text);
    toast.success("All center login details copied to clipboard!");
  };

  // Open Popup Dialog for Add or Edit
  const handleOpenModal = (roleKey = "center", existingUser = null) => {
    setShowPassword(false);
    if (existingUser) {
      setFormData({
        name: existingUser.name || center?.name || "",
        email: existingUser.email || "",
        password: "",
        role: roleKey,
      });
    } else {
      setFormData({
        name: center?.name || "",
        email: "",
        password: "",
        role: roleKey,
      });
    }
    setShowModal(true);
  };

  const handleRoleChangeInModal = (roleKey) => {
    setShowPassword(false);
    const existing = centerUsers.find((u) => u.role === roleKey);
    if (existing) {
      setFormData({
        name: existing.name || center?.name || "",
        email: existing.email || "",
        password: "",
        role: roleKey,
      });
    } else {
      setFormData({
        name: center?.name || "",
        email: "",
        password: "",
        role: roleKey,
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      await api.post(`/centers/${id}/login`, formData);
      toast.success("Center login credentials saved successfully");
      const { data } = await api.get(`/centers/${id}/login`);
      setCenterUsers(data);
      setShowModal(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "Error saving credentials");
    } finally {
      setIsSaving(false);
    }
  };

  const ROLES_LIST = [
    {
      role: "center",
      title: "Center Admin",
      badgeColor: "bg-red-50 text-red-700 border-red-200",
      icon: <Shield size={16} className="text-brand-600" />,
      desc: "Main center administration portal & academic dashboard",
    },
    {
      role: "center-hr",
      title: "Center HR",
      badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
      icon: <Users size={16} className="text-purple-600" />,
      desc: "Employee management, staff attendance & leave tracking",
    },
    {
      role: "center-finance",
      title: "Center Finance",
      badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
      icon: <DollarSign size={16} className="text-emerald-600" />,
      desc: "Fee collections, student payments, expenses & receipts",
    },
  ];

  // Map defined roles to table items
  const tableData = ROLES_LIST.map((cfg) => {
    const user = centerUsers.find((u) => u.role === cfg.role);
    return {
      _id: user?._id || cfg.role,
      roleKey: cfg.role,
      roleTitle: cfg.title,
      roleDesc: cfg.desc,
      icon: cfg.icon,
      name: user?.name || "—",
      email: user?.email || "—",
      isActive: !!user,
      status: user ? "Active" : "Not Created",
      user: user || null,
    };
  });

  const filteredData = tableData.filter((item) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      item.roleTitle?.toLowerCase().includes(q) ||
      item.name?.toLowerCase().includes(q) ||
      item.email?.toLowerCase().includes(q) ||
      item.status?.toLowerCase().includes(q)
    );
  });

  // DataTable columns (with S.No, sortable, and password removed)
  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "80px",
      center: true,
      cell: (row, index) => (
        <span className="font-semibold text-slate-800">{index + 1}</span>
      ),
    },
    {
      name: "Role / Access",
      selector: (row) => row.roleTitle,
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-3 py-2">
          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
            {row.icon}
          </div>
          <div>
            <div className="font-bold text-slate-900">{row.roleTitle}</div>
            <div className="text-xs text-slate-400">{row.roleDesc}</div>
          </div>
        </div>
      ),
    },
    {
      name: "Display Name",
      selector: (row) => row.name,
      sortable: true,
      cell: (row) =>
        row.isActive ? (
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center">
              {row.name?.charAt(0) || "C"}
            </span>
            <span className="font-medium text-slate-800">{row.name}</span>
          </div>
        ) : (
          <span className="text-slate-400 italic">—</span>
        ),
    },
    {
      name: "Email Address (Username)",
      selector: (row) => row.email,
      sortable: true,
      cell: (row) =>
        row.isActive ? (
          <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            <span className="font-mono text-slate-800 select-all font-medium text-xs">
              {row.email}
            </span>
            <button
              type="button"
              onClick={() => copyToClipboard(row.email, `${row.roleTitle} Email`)}
              className="text-slate-400 hover:text-brand-600 p-0.5 rounded transition-colors cursor-pointer"
              title="Copy Email"
            >
              {copiedKey === `${row.roleTitle} Email` ? (
                <Check size={14} className="text-emerald-600" />
              ) : (
                <Copy size={14} />
              )}
            </button>
          </div>
        ) : (
          <span className="text-slate-400 italic text-xs">Not configured</span>
        ),
    },
    {
      name: "Status",
      selector: (row) => row.status,
      sortable: true,
      center: true,
      width: "140px",
      cell: (row) =>
        row.isActive ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Not Created
          </span>
        ),
    },
    {
      name: "Actions",
      center: true,
      width: "160px",
      cell: (row) => (
        <button
          type="button"
          onClick={() => handleOpenModal(row.roleKey, row.user)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            row.isActive
              ? "bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200"
              : "bg-slate-900 hover:bg-slate-800 text-white shadow-xs"
          }`}
        >
          {row.isActive ? (
            <>
              <Edit size={13} />
              <span>Edit</span>
            </>
          ) : (
            <>
              <Plus size={13} />
              <span>Setup Account</span>
            </>
          )}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Back Button */}
      <div>
        <button
          onClick={() => navigate("/dashboard/admin/centers")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-brand-600 transition-colors group cursor-pointer"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to Center Management</span>
        </button>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 bg-brand-50 border border-brand-100 rounded-2xl flex items-center justify-center text-brand-600 shadow-sm shrink-0">
            <Key size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-900">Center Credentials & Logins</h1>
              {center?.centerId && (
                <span className="font-mono text-xs font-bold text-brand-600 bg-brand-50 border border-brand-200 px-2.5 py-1 rounded-md">
                  {center.centerId}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage system access and accounts for{" "}
              <strong className="text-slate-700 font-semibold">{center?.name || "Center"}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={copyAllLogins}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-all shadow-xs flex items-center gap-2 cursor-pointer"
            title="Copy all configured login emails"
          >
            <Copy size={14} />
            <span>Copy All Logins</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenModal("center", centerUsers.find((u) => u.role === "center"))}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-brand-600 hover:bg-brand-700 text-white transition-all shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <Plus size={15} />
            <span>Add / Edit Account</span>
          </button>
        </div>
      </div>

      {/* Center Overview Pill Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2 text-slate-600">
            <Building2 size={16} className="text-slate-400" />
            <span>Center:</span>
            <strong className="text-slate-900 font-semibold">{center?.name || "N/A"}</strong>
          </div>
          <div className="flex items-center gap-2 text-slate-600">
            <MapPin size={16} className="text-slate-400" />
            <span>Location:</span>
            <strong className="text-slate-900 font-semibold">{center?.location || "N/A"}</strong>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-500 text-xs font-medium">Configured Logins:</span>
          <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg text-xs border border-slate-200">
            {centerUsers.length} of 3 Roles Active
          </span>
        </div>
      </div>

      {/* CustomDataTable Container (Sortable, Searchable, 10 per page with Prev/Next) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden pb-4">
        <CustomDataTable
          columns={columns}
          data={filteredData}
          search={search}
          setSearch={setSearch}
          searchPlaceholder="Search credentials by role, name, email..."
          pagination
          paginationPerPage={10}
          paginationRowsPerPageOptions={[10, 25, 50]}
          progressPending={loading}
        />
      </div>

      {/* =========================================================================
          POPUP MODAL DIALOG (Opens as modal on screen, not below the form)
         ========================================================================= */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 scale-in-center animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-50 text-brand-600 rounded-xl flex items-center justify-center border border-brand-100">
                  <Key size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {centerUsers.some((u) => u.role === formData.role)
                      ? "Edit Account Credentials"
                      : "Create Account Credentials"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    For <span className="font-semibold text-slate-700">{center?.name}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Role
                </label>
                <select
                  required
                  className="w-full rounded-xl border border-gray-200 p-2.5 bg-white text-sm focus:outline-none focus:border-brand-500"
                  value={formData.role}
                  onChange={(e) => handleRoleChangeInModal(e.target.value)}
                >
                  <option value="center">Center Admin</option>
                  <option value="center-hr">Center HR</option>
                  <option value="center-finance">Center Finance</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  * Selecting an existing role updates its login details.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-sm bg-white focus:outline-none focus:border-brand-500"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Center Manager Name"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Email Address (Username)
                </label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  name="center_account_email"
                  className="w-full rounded-xl border border-gray-200 p-2.5 text-sm bg-white focus:outline-none focus:border-brand-500"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. centeradmin@academy.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    name="center_account_password"
                    className="w-full rounded-xl border border-gray-200 p-2.5 pr-10 text-sm bg-white focus:outline-none focus:border-brand-500"
                    placeholder={
                      centerUsers.some((u) => u.role === formData.role)
                        ? "Enter new password (or leave blank to keep)"
                        : "Enter password..."
                    }
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition-colors p-1 cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Leave blank to retain current password, or enter a new password to update.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? "Saving..." : "Save Account Credentials"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CenterCredentials;
