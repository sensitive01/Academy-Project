import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import {
  Megaphone,
  Plus,
  Edit3,
  Trash2,
  Pin,
  CheckCheck,
  Search,
  BellRing,
  Calendar,
  AlertCircle,
  X,
  Clock,
  Send,
  Users,
  Paperclip,
  LayoutGrid,
  ChevronRight,
  Maximize2,
  Filter,
  ChevronDown,
  Eye
} from "lucide-react";
import toast from "react-hot-toast";
import Loading from "../../components/common/Loading";
import ConfirmationModal from "../../components/modals/ConfirmationModal";
import CustomDataTable from "../../components/common/DataTable";

const Announcement = () => {
  const { user } = useAuth();

  const [announcements, setAnnouncements] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showMonthGrid, setShowMonthGrid] = useState(false);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [targetUserId, setTargetUserId] = useState("");
  const [usersList, setUsersList] = useState([]);
  const [images, setImages] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [editAnnouncementId, setEditAnnouncementId] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [existingImages, setExistingImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, id: null });

  // Fetch users when a specific role (like HR) is selected
  useEffect(() => {
    if (targetRole && targetRole !== "all") {
      api.get(`/announcements/users-by-role/${targetRole}`)
        .then(res => setUsersList(res.data.data || []))
        .catch(console.error);
    } else {
      setUsersList([]);
      setTargetUserId("");
    }
  }, [targetRole]);

  /* ================= FETCH ================= */
  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const role = user?.role?.toLowerCase();
      const isAdmin = role === "admin" || role === "sub-admin";
      const { data } = await api.get(`/announcements?limit=1000&search=${search}&month=${selectedMonth}&year=${selectedYear}${isAdmin ? '&all=true' : ''}`);
      setAnnouncements(data.data || []);
      setTotalPages(data.pages || 1);

      if (data.data?.length > 0) {
        setSelectedAnnouncement(prev => {
          if (!prev) return data.data[0];
          const updated = data.data.find(a => a._id === prev._id);
          return updated || data.data[0];
        });
      } else {
        setSelectedAnnouncement(null);
      }
    } catch (error) {
      toast.error("Failed to load announcements");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [search, user, selectedMonth, selectedYear]);

  /* ================= CREATE ================= */
  const resetForm = () => {
    setTitle("");
    setMessage("");
    setTargetRole("");
    setTargetUserId("");
    setImages([]);
    setUsersList([]);
    setStartDate("");
    setEndDate("");
    setEditAnnouncementId(null);
    setIsEditMode(false);
    setExistingImages([]);
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (announcement) => {
    setEditAnnouncementId(announcement._id);
    setIsEditMode(true);
    setTitle(announcement.title || "");
    setMessage(announcement.message || "");
    setTargetRole(announcement.targetRoles?.[0] || "");
    setTargetUserId(announcement.targetUserId || "");
    setExistingImages(announcement.images || []);
    setImages([]);
    setStartDate(announcement.startDate ? announcement.startDate.slice(0, 10) : "");
    setEndDate(announcement.endDate ? announcement.endDate.slice(0, 10) : "");
    setShowModal(true);
  };

  const handleCreate = async () => {
    if (isSubmitting) return;
    if (!title || !message || !targetRole)
      return toast.error("Please fill all required fields");

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("message", message);
      formData.append("targetRoles", targetRole);
      if (startDate) formData.append("startDate", startDate);
      if (endDate) formData.append("endDate", endDate);
      
      if (targetUserId) {
        formData.append("targetUserId", targetUserId);
        const u = usersList.find((x) => x._id === targetUserId);
        if (u) formData.append("targetUserName", u.name || u.email);
      }

      images.forEach((img) => formData.append("images", img));

      await api.post("/announcements", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Broadcast successfully dispatched");
      setShowModal(false);
      resetForm();
      fetchAnnouncements();
    } catch {
      toast.error("Dispatch failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (isSubmitting) return;
    if (!title || !message || !targetRole)
      return toast.error("Please fill all required fields");
    if (!editAnnouncementId)
      return toast.error("No announcement selected for update");
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("message", message);
      formData.append("targetRoles", targetRole);
      if (startDate) formData.append("startDate", startDate);
      if (endDate) formData.append("endDate", endDate);

      if (targetUserId) {
        formData.append("targetUserId", targetUserId);
        const u = usersList.find((x) => x._id === targetUserId);
        if (u) formData.append("targetUserName", u.name || u.email);
      }

      images.forEach((img) => formData.append("images", img));

      await api.patch(`/announcements/${editAnnouncementId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Broadcast updated successfully");
      setShowModal(false);
      resetForm();
      fetchAnnouncements();
      setShowDetailModal(false);
    } catch {
      toast.error("Update failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ================= DELETE ================= */
  const handleDelete = (id) => {
    setConfirmConfig({ isOpen: true, id });
  };

  const confirmAnnouncementDelete = async () => {
    const id = confirmConfig.id;
    if (!id) return;

    try {
      await api.delete(`/announcements/${id}`);
      toast.success("Broadcast deleted");
      fetchAnnouncements();
    } catch {
      toast.error("Delete failed");
    } finally {
      setConfirmConfig({ isOpen: false, id: null });
    }
  };

  /* ================= PIN ================= */
  const handlePin = async (id) => {
    try {
      await api.patch(`/announcements/${id}/pin`);
      fetchAnnouncements();
    } catch {
      toast.error("Pin failed");
    }
  };

  /* ================= READ ================= */
  const markAsRead = async (id) => {
    try {
      await api.patch(`/announcements/${id}/read`);
      fetchAnnouncements();
    } catch {
      toast.error("Error confirming read receipt");
    }
  };


  /* ================= STATS ================= */
  const unreadCount = announcements.filter(
    (a) => !a.readBy?.some((r) => r.userId?.toString() === user?._id)
  ).length;

  const pinnedCount = announcements.filter((a) => a.isPinned).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-700 min-h-screen">
      
      {/* HEADER */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-50 text-brand-700 rounded-full text-[11px] font-bold uppercase tracking-wider border border-brand-100 mb-2">
            <Megaphone size={13} /> Official Communication
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Academy Broadcasts</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">
            Stay informed with official announcements, institutional updates, and system alerts.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 w-full lg:w-auto">
          <div className="bg-brand-50/60 border border-brand-100 rounded-2xl px-4 py-3 flex items-center gap-3 min-w-[130px]">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
              <BellRing size={17} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-600">Pending</p>
              <p className="text-xl font-black text-slate-900 leading-tight">{unreadCount}</p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3 flex items-center gap-3 min-w-[130px]">
            <div className="w-9 h-9 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
              <Calendar size={17} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recent</p>
              <p className="text-xl font-black text-slate-900 leading-tight">{announcements.length}</p>
            </div>
          </div>

          <div className="bg-amber-50/70 border border-amber-100 rounded-2xl px-4 py-3 flex items-center gap-3 min-w-[130px]">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Pin size={17} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Pinned</p>
              <p className="text-xl font-black text-slate-900 leading-tight">{pinnedCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* CONTROLS */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl shadow-sm border border-slate-100">
           {/* Month Selector */}
           <div className="relative">
             <button
               onClick={() => setShowMonthGrid(!showMonthGrid)}
               className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm hover:border-brand-200 transition"
             >
               <Calendar size={18} className="text-gray-500" />
               <span className="font-semibold text-gray-700 text-sm">
                 {new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'long' })}
               </span>
               <ChevronDown size={16} className={`text-gray-400 transition-transform ${showMonthGrid ? "rotate-180" : ""}`} />
             </button>

             {showMonthGrid && (
               <div className="absolute top-full mt-2 left-0 bg-white border border-gray-100 rounded-xl shadow-xl p-4 z-50 w-72">
                 <div className="grid grid-cols-3 gap-2">
                   {Array.from({length: 12}, (_, i) => i + 1).map((m) => (
                     <button
                       key={m}
                       onClick={() => {
                         setSelectedMonth(m);
                         setShowMonthGrid(false);
                       }}
                       className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                         selectedMonth === m
                           ? "bg-brand-600 text-white shadow-md shadow-brand-200"
                           : "bg-gray-50 text-gray-700 hover:bg-brand-50 hover:text-brand-600"
                       }`}
                     >
                       {new Date(0, m - 1).toLocaleString('default', { month: 'short' })}
                     </button>
                   ))}
                 </div>
               </div>
             )}
           </div>

           <select 
              value={selectedYear} 
              onChange={e => setSelectedYear(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-700 text-sm focus:outline-none cursor-pointer px-3 pr-4 border-l border-slate-100"
           >
              {Array.from({length: 5}, (_, i) => new Date().getFullYear() - i).map(y => (
                 <option key={y} value={y}>{y}</option>
              ))}
           </select>
        </div>

        <div className="flex gap-3 w-full md:w-auto">

          {(user?.role === "admin" || user?.role === "sub-admin") && (
            <button
              onClick={openCreateModal}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-brand-600 text-white px-6 py-3.5 rounded-2xl font-bold hover:bg-brand-700 transition-all shadow-lg shadow-brand-600/20 active:scale-95"
            >
              <Plus size={18} strokeWidth={3} /> New Broadcast
            </button>
          )}
        </div>
      </div>

      {/* ANNOUNCEMENTS TABLE */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <Loading message="Fetching institutional broadcasts..." />
          </div>
        ) : (
          <CustomDataTable 
            columns={[
               {
                name: "S.No",
                width: "70px",
                center: true,
                cell: (row, index) => index + 1,
              },
              {
                name: "Broadcast Details",
                selector: row => row.title,
                sortable: true,
                grow: 2,
                minWidth: '250px',
                cell: row => (
                  <div className="py-3 pr-4">
                    <div className="font-bold text-slate-900 line-clamp-1">{row.title}</div>
                    <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{row.message}</div>
                  </div>
                )
              },
              {
                name: "Target Audience",
                selector: row => row.targetRoles?.join(', '),
                width: '200px',
                cell: row => (
                  <div className="flex flex-wrap gap-1.5 py-2">
                    {row.targetRoles?.map(role => (
                      <span key={role} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-widest rounded border border-indigo-100">
                        {role}
                      </span>
                    ))}
                    {row.targetUserId && (
                      <span className="px-2 py-0.5 bg-slate-50 text-slate-600 text-[10px] font-black uppercase tracking-widest rounded border border-slate-200">
                        Specific User
                      </span>
                    )}
                  </div>
                )
              },
              {
                name: "Timeline",
                selector: row => row.startDate,
                sortable: true,
                width: '180px',
                cell: row => (
                  <div className="flex flex-col py-2 gap-1 text-xs">
                    <div className="flex items-center gap-1">
                       <span className="text-slate-400 font-bold w-9">Start:</span>
                       <span className="font-bold text-slate-900">{new Date(row.startDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                       <span className="text-slate-400 font-bold w-9">End:</span>
                       <span className="font-bold text-slate-900">{row.endDate ? new Date(row.endDate).toLocaleDateString() : 'Forever'}</span>
                    </div>
                  </div>
                )
              },
              {
                name: "Status",
                selector: row => row.isPinned,
                width: '140px',
                cell: row => {
                  const isUnread = !row.readBy?.some(r => r.userId?.toString() === user?._id);
                  return (
                    <div className="flex gap-2 items-center py-2">
                      {row.isPinned && (
                        <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg border border-amber-100" title="Pinned Priority">
                          <Pin size={14} fill="currentColor" />
                        </div>
                      )}
                      {isUnread && (
                        <span className="px-2.5 py-1 bg-indigo-500 text-white text-[9px] font-black uppercase tracking-widest rounded-lg shadow-sm shadow-indigo-500/20 animate-pulse">
                          New
                        </span>
                      )}
                      {!row.isPinned && !isUnread && (
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-500 text-[9px] font-black uppercase tracking-widest rounded-lg">
                          Read
                        </span>
                      )}
                    </div>
                  )
                }
              },
              {
                name: "Actions",
                width: '140px',
                center: true,
                cell: row => (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedAnnouncement(row);
                        setShowDetailModal(true);
                        if (!row.readBy?.some(r => r.userId?.toString() === user?._id)) {
                          markAsRead(row._id);
                        }
                      }}
                      className="p-2 text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors border border-brand-100"
                      title="View"
                    >
                      <Eye size={16} />
                    </button>
                    {["admin", "sub-admin"].includes(user?.role?.toLowerCase()) && (
                      <>
                        <button
                          onClick={() => openEditModal(row)}
                          className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-100"
                          title="Edit"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(row._id)}
                          className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors border border-rose-100"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                )
              }
            ]} 
            data={announcements} 
            search={search}
            setSearch={setSearch}
            searchPlaceholder="Search broadcasts..."
          />
        )}
      </div>

      {/* DETAILED VIEW MODAL */}
      {showDetailModal && selectedAnnouncement && ReactDOM.createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-200">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  {selectedAnnouncement.isPinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-1 rounded-md border border-amber-200">
                      <Pin size={12} fill="currentColor" /> Pinned
                    </span>
                  )}
                  {selectedAnnouncement.targetRoles?.map(role => (
                    <span key={role} className="inline-flex items-center text-[11px] font-bold uppercase tracking-wider text-brand-700 bg-brand-50 border border-brand-100 px-2.5 py-1 rounded-md">
                      {role}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {(user?.role === "admin" || user?.role === "sub-admin") && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handlePin(selectedAnnouncement._id); }}
                      className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 font-bold text-xs ${selectedAnnouncement.isPinned ? "bg-amber-100 text-amber-700 hover:bg-amber-200 border border-amber-200" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"}`}
                    >
                      <Pin size={13} fill={selectedAnnouncement.isPinned ? "currentColor" : "none"} />
                      {selectedAnnouncement.isPinned ? "Pinned" : "Pin"}
                    </button>
                  )}
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors text-slate-500"
                    title="Close"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <h2 className="text-xl font-bold text-slate-900 leading-snug">{selectedAnnouncement.title}</h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1.5">
                  <Clock size={14} className="text-slate-400" />
                  {new Date(selectedAnnouncement.createdAt).toLocaleString()}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users size={14} className="text-slate-400" />
                  Published by <strong className="text-slate-700">{selectedAnnouncement.createdBy?.name || 'Academic Board'}</strong>
                </span>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-white">
              <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-4">
                <p className="whitespace-pre-wrap text-slate-700 leading-relaxed text-sm">
                  {selectedAnnouncement.message}
                </p>
              </div>

              {selectedAnnouncement.images?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Paperclip size={13} className="text-brand-600" /> Attachments ({selectedAnnouncement.images.length})
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {selectedAnnouncement.images.map((img, i) => (
                      <div
                        key={i}
                        className="group relative h-32 rounded-xl overflow-hidden border border-slate-200 cursor-zoom-in bg-slate-50 flex items-center justify-center"
                        onClick={() => window.open(img, '_blank')}
                      >
                        <img
                          src={img}
                          alt="attachment"
                          className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/20 transition-all flex items-center justify-center">
                          <Maximize2 className="text-white opacity-0 group-hover:opacity-100 transition-opacity" size={22} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ================= MODAL ================= */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-xl max-h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col">
            
            <div className="bg-slate-900 p-8 text-white relative">
               <button 
                 onClick={() => setShowModal(false)}
                 className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors z-10"
               >
                 <X size={20} />
               </button>
               
               <div className="relative z-10">
                 <div className="w-12 h-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center mb-4 backdrop-blur-md border border-indigo-500/30">
                   <Megaphone size={24} className="text-indigo-400" />
                 </div>
                 <h2 className="text-3xl font-black tracking-tight mb-2">
                   {isEditMode ? "Edit " : "Dispatch " }<span className="text-indigo-400">Broadcast</span>
                 </h2>
                 <p className="text-slate-400 text-sm font-medium">
                   {isEditMode ? "Update the announcement and target audience." : "Create and send official institutional updates to your community."}
                 </p>
               </div>
            </div>

            <div className="p-8 space-y-6 overflow-y-auto">
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2 pl-1 flex items-center gap-2">
                  <Users size={14} /> User Type (Role)
                </label>

                <select
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl 
                  focus:outline-none focus:border-brand-500 transition-all font-semibold text-slate-800"
                  value={targetRole}
                  onChange={(e) => {
                    setTargetRole(e.target.value);
                    setTargetUserId(""); // reset selected user
                  }}
                >
                  <option value="">-- Select Role --</option>
                  <option value="student">Student</option>
                  <option value="parent">Parent</option>
                  <option value="employee">Employee</option>
                  <option value="hr">HR</option>
                  <option value="coach">Coach</option>
                  <option value="finance">Finance</option>
                  <option value="sub-admin">Sub-Admin</option>
                  <option value="all">All Users</option>
                </select>
              </div>

              {targetRole && targetRole !== "all" && usersList.length > 0 && (
                <div className="animate-in fade-in duration-300 slide-in-from-top-2">
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2 pl-1">
                    Select Specific User (Optional)
                  </label>
                  <select
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:outline-none focus:border-brand-500 transition-all font-medium text-slate-800"
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                  >
                    <option value="">-- All {targetRole.toUpperCase()}s --</option>
                    {usersList.map((u) => (
                      <option key={u._id} value={u._id}>{u.name || u.email}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2 pl-1">
                  Title
                </label>
                <input
                  type="text"
                  placeholder="E.g., System Maintenance Schedule"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:outline-none focus:border-brand-500 transition-all font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-medium"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2 pl-1">
                  Description
                </label>
                <textarea
                  rows="4"
                  placeholder="Detail your announcement here..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:outline-none focus:border-brand-500 transition-all font-medium text-slate-800 placeholder:text-slate-400 resize-none"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2 pl-1">
                    Start Date
                  </label>
                  <div className="relative group">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600" size={18} />
                    <input
                      type="date"
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:outline-none focus:border-brand-500 transition-all font-semibold text-slate-700"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2 pl-1">
                    End Date (Optional)
                  </label>
                  <div className="relative group">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600" size={18} />
                    <input
                      type="date"
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:outline-none focus:border-brand-500 transition-all font-semibold text-slate-700"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2 pl-1">
                  Attach Images (Max 5)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    const files = Array.from(e.target.files);
                    if (files.length > 5) {
                       toast.error("You can only upload up to 5 images");
                       return;
                    }
                    setImages(files);
                  }}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:outline-none focus:border-brand-500 transition-all text-sm font-medium text-slate-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-black file:uppercase file:tracking-wider file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {isEditMode && existingImages.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500">Existing attachments: {existingImages.length}. Upload new images to replace them.</p>
                )}
              </div>

            </div>
            
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end sticky bottom-0">
              <button
                onClick={() => {
                  setShowModal(false);
                  setTitle("");
                  setMessage("");
                  setTargetRole("");
                  setTargetUserId("");
                  setStartDate("");
                  setEndDate("");
                  setImages([]);
                }}
                className="px-6 py-3 font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
              >
                Cancel
              </button>

              <button
                onClick={isEditMode ? handleUpdate : handleCreate}
                disabled={isSubmitting}
                className="px-8 py-3 bg-brand-600 text-white font-black rounded-xl hover:bg-brand-700 active:scale-95 transition-all shadow-lg shadow-brand-600/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Submitting..." : (isEditMode ? "Update" : "Submit")} <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={confirmConfig.isOpen}
        title="Delete Broadcast"
        message="Are you sure you want to delete this official announcement? This will remove it for all targets."
        confirmText="Confirm Delete"
        onConfirm={confirmAnnouncementDelete}
        onClose={() => setConfirmConfig({ isOpen: false, id: null })}
        type="danger"
      />
    </div>
  );
};

// Extracted Component for Header Stats
const StatCard = ({ icon, label, value, type }) => {
  const styles = {
    primary: "bg-indigo-600 text-white border-indigo-500 shadow-xl shadow-indigo-600/20",
    secondary: "bg-white/10 text-white border-white/20 backdrop-blur-md",
    warning: "bg-amber-500/10 text-amber-400 border-amber-500/20 backdrop-blur-md"
  };

  return (
    <div className={`p-5 rounded-[1.5rem] border flex flex-col justify-center gap-1.5 transition-all hover:scale-105 duration-300 ${styles[type]}`}>
      <div className="flex items-center gap-2.5">
        <div className={type === 'primary' ? 'text-white/80' : 'text-current opacity-70'}>{icon}</div>
        <span className="text-[10px] font-black uppercase tracking-[0.15em] opacity-80">{label}</span>
      </div>
      <span className="text-3xl font-black tracking-tight">{value}</span>
    </div>
  );
};

export default Announcement;