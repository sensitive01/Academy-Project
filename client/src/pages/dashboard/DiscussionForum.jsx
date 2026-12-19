import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import api from "../../services/api";
import {
  MessageSquare,
  Send,
  ThumbsUp,
  Trash2,
  Edit,
  Pin,
  X,
  Image as ImageIcon,
  Users,
  Flame,
  MessageCircle,
  Eye,
  Clock,
  CornerDownRight,
  LayoutGrid,
  Table as TableIcon,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import Loading from "../../components/common/Loading";
import ConfirmationModal from "../../components/modals/ConfirmationModal";
import CustomDataTable from "../../components/common/DataTable";

const DiscussionForum = () => {
  const { user } = useAuth();

  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [search, setSearch] = useState("");
  const [replyContent, setReplyContent] = useState({});
  const [editingPost, setEditingPost] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [viewMode, setViewMode] = useState("cards");
  const [expandedReplies, setExpandedReplies] = useState({});
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    type: "",
    postId: null,
    replyId: null,
    message: "",
  });

  const isPrivileged = ["admin", "sub-admin"].includes(user?.role?.toLowerCase());
  const canToggleTableView = ["admin", "sub-admin", "hr", "center", "center-hr"].includes(user?.role?.toLowerCase());

  // FETCH POSTS
  const fetchPosts = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/forum?page=1&limit=100&search=${encodeURIComponent(search)}`);
      const fetched = data?.posts || [];
      setPosts(fetched);
      if (selectedPost) {
        const updated = fetched.find((p) => p._id === selectedPost._id);
        setSelectedPost(updated || null);
      }
    } catch (error) {
      console.error("Fetch error:", error);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [search]);

  // CREATE / UPDATE
  const handleSubmitPost = async () => {
    if (isSubmitting || !content.trim()) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("content", content);

      if (image) {
        formData.append("forumImage", image);
      }

      if (editingPost) {
        await api.put(`/forum/${editingPost}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setEditingPost(null);
      } else {
        await api.post("/forum", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      setContent("");
      setImage(null);
      setPreview(null);
      setShowForm(false);
      fetchPosts();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const likePost = async (id) => {
    await api.post(`/forum/${id}/like`);
    fetchPosts();
  };

  const deletePost = (id) => {
    setConfirmConfig({
      isOpen: true,
      type: "post",
      postId: id,
      message: "Are you sure you want to delete this discussion topic?",
    });
  };

  const confirmDelete = async () => {
    const { type, postId, replyId } = confirmConfig;
    if (type === "post") {
      await api.delete(`/forum/${postId}`);
      if (selectedPost?._id === postId) setSelectedPost(null);
    } else if (type === "reply") {
      await api.delete(`/forum/${postId}/reply/${replyId}`);
    }
    setConfirmConfig({ isOpen: false, type: "", postId: null, replyId: null, message: "" });
    fetchPosts();
  };

  const pinPost = async (id) => {
    await api.put(`/forum/${id}/pin`);
    fetchPosts();
  };

  const addReply = async (postId) => {
    if (!replyContent[postId]?.trim()) return;
    await api.post(`/forum/${postId}/reply`, {
      content: replyContent[postId],
    });
    setReplyContent((prev) => ({ ...prev, [postId]: "" }));
    fetchPosts();
  };

  const deleteReply = (postId, replyId) => {
    setConfirmConfig({
      isOpen: true,
      type: "reply",
      postId,
      replyId,
      message: "Are you sure you want to delete this reply?",
    });
  };

  // Stats
  const pinnedCount = posts.filter((p) => p.isPinned).length;
  const popularCount = posts.filter((p) => (p.likes?.length || 0) > 5).length;

  const columns = [
    {
      name: "S.No",
      width: "70px",
      center: true,
      cell: (row, index) => index + 1,
    },
    {
      name: "Author",
      selector: (row) => row.name,
      sortable: true,
      width: "210px",
      cell: (row) => (
        <div className="flex items-center gap-3 py-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 font-bold flex items-center justify-center shrink-0 border border-brand-100 text-sm">
            {row.name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 text-sm truncate">{row.name}</div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {row.role}
            </span>
          </div>
        </div>
      ),
    },
    {
      name: "Discussion",
      selector: (row) => row.content,
      sortable: true,
      grow: 2,
      minWidth: "260px",
      cell: (row) => (
        <div className="py-2 pr-4">
          <p className="text-sm font-medium text-slate-800 line-clamp-2">{row.content}</p>
          <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
            <Clock size={11} /> {new Date(row.createdAt).toLocaleDateString()}
          </span>
        </div>
      ),
    },
    {
      name: "Engagement",
      width: "150px",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600">
            <ThumbsUp size={12} className="text-brand-600" /> {row.likes?.length || 0}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-600">
            <MessageCircle size={12} className="text-slate-500" /> {row.replies?.length || 0}
          </span>
        </div>
      ),
    },
    {
      name: "Status",
      width: "110px",
      cell: (row) =>
        row.isPinned ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[10px] font-bold uppercase tracking-wider text-amber-700">
            <Pin size={11} fill="currentColor" /> Pinned
          </span>
        ) : (
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-100 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Active
          </span>
        ),
    },
    {
      name: "Actions",
      width: "160px",
      center: true,
      cell: (row) => {
        const canModify = user?._id === row.user || isPrivileged;
        return (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSelectedPost(row)}
              className="p-2 text-brand-600 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors border border-brand-100"
              title="View & Reply"
            >
              <Eye size={15} />
            </button>
            {isPrivileged && (
              <button
                onClick={() => pinPost(row._id)}
                className={`p-2 rounded-lg transition-colors border ${
                  row.isPinned
                    ? "bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200"
                    : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                }`}
                title={row.isPinned ? "Unpin" : "Pin"}
              >
                <Pin size={15} fill={row.isPinned ? "currentColor" : "none"} />
              </button>
            )}
            {canModify && (
              <>
                <button
                  onClick={() => {
                    setEditingPost(row._id);
                    setContent(row.content);
                    setPreview(row.image || null);
                    setImage(null);
                    setShowForm(true);
                  }}
                  className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-100"
                  title="Edit"
                >
                  <Edit size={15} />
                </button>
                <button
                  onClick={() => deletePost(row._id)}
                  className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors border border-rose-100"
                  title="Delete"
                >
                  <Trash2 size={15} />
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-in fade-in duration-500 max-w-full">
      {/* HEADER */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-50 text-brand-700 rounded-full text-[11px] font-bold uppercase tracking-wider border border-brand-100 mb-2">
            <Users size={13} /> Community Hub
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Discussion Forum</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">
            Engage with peers, share insights, ask questions, and collaborate with the academy community.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 w-full lg:w-auto">
          <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl px-4 py-3 flex items-center gap-3 min-w-[130px]">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <MessageCircle size={17} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Active</p>
              <p className="text-xl font-black text-slate-900 leading-tight">{posts.length}</p>
            </div>
          </div>

          <div className="bg-orange-50/70 border border-orange-100 rounded-2xl px-4 py-3 flex items-center gap-3 min-w-[130px]">
            <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0">
              <Flame size={17} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-orange-700">Hot</p>
              <p className="text-xl font-black text-slate-900 leading-tight">{popularCount}</p>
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

      {/* CONTROLS & VIEW SWITCHER */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        {!(canToggleTableView && viewMode === "table") ? (
          <div className="relative w-full sm:w-80">
            <input
              type="text"
              placeholder="Search discussions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:border-brand-500 shadow-sm"
            />
          </div>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          {canToggleTableView && (
            <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
              <button
                onClick={() => setViewMode("cards")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  viewMode === "cards" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <LayoutGrid size={14} /> Cards
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  viewMode === "table" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <TableIcon size={14} /> Table
              </button>
            </div>
          )}

          <button
            onClick={() => {
              setShowForm(true);
              setEditingPost(null);
              setContent("");
              setImage(null);
              setPreview(null);
            }}
            className="flex items-center gap-2 bg-brand-600 text-white px-5 py-2.5 rounded-2xl font-bold text-sm hover:bg-brand-700 transition-all shadow-lg shadow-brand-600/20 active:scale-95 whitespace-nowrap"
          >
            <MessageSquare size={17} /> Start a Discussion
          </button>
        </div>
      </div>

      {/* CONTENT */}
      {loading && posts.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-16 flex justify-center">
          <Loading message="Syncing with the community network..." />
        </div>
      ) : canToggleTableView && viewMode === "table" ? (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <CustomDataTable
            columns={columns}
            data={posts}
            search={search}
            setSearch={setSearch}
            searchPlaceholder="Search discussions..."
            pagination
            responsive
          />
        </div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200 shadow-sm">
          <MessageSquare size={32} className="text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-800">Quiet in here...</h3>
          <p className="text-sm text-slate-500 mt-1">No discussions found. Be the first to spark a conversation!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const canModify = user?._id === post.user || isPrivileged;
            const isExpanded = !!expandedReplies[post._id];
            return (
              <div
                key={post._id}
                className={`bg-white rounded-3xl p-6 transition-all ${
                  post.isPinned ? "border-2 border-amber-300 shadow-sm" : "border border-slate-100 shadow-sm"
                }`}
              >
                <div className="flex justify-between items-start gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 font-bold flex items-center justify-center border border-brand-100">
                      {post.name?.[0]?.toUpperCase() || "U"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{post.name}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {post.role}
                        </span>
                        {post.isPinned && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                            <Pin size={10} fill="currentColor" /> Pinned
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">{new Date(post.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isPrivileged && (
                      <button
                        onClick={() => pinPost(post._id)}
                        className={`p-2 rounded-lg border transition-colors ${
                          post.isPinned
                            ? "bg-amber-100 text-amber-700 border-amber-200"
                            : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                        }`}
                        title={post.isPinned ? "Unpin" : "Pin"}
                      >
                        <Pin size={15} fill={post.isPinned ? "currentColor" : "none"} />
                      </button>
                    )}
                    {canModify && (
                      <>
                        <button
                          onClick={() => {
                            setEditingPost(post._id);
                            setContent(post.content);
                            setPreview(post.image || null);
                            setImage(null);
                            setShowForm(true);
                          }}
                          className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-100 transition-colors"
                          title="Edit"
                        >
                          <Edit size={15} />
                        </button>
                        <button
                          onClick={() => deletePost(post._id)}
                          className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-100 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap mb-3">{post.content}</p>

                {post.image && (
                  <div
                    className="mb-4 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 inline-block cursor-zoom-in"
                    onClick={() => window.open(post.image, "_blank")}
                  >
                    <img src={post.image} alt="discussion" className="max-h-64 object-contain" />
                  </div>
                )}

                <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => likePost(post._id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      post.likes?.includes(user?._id)
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <ThumbsUp size={13} /> {post.likes?.length || 0}
                  </button>
                  <button
                    onClick={() => setExpandedReplies((prev) => ({ ...prev, [post._id]: !prev[post._id] }))}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors"
                  >
                    <MessageCircle size={13} /> {post.replies?.length || 0} Replies
                    {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                    {post.replies?.map((reply) => (
                      <div key={reply._id} className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex justify-between items-start gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CornerDownRight size={13} className="text-slate-400" />
                            <span className="font-bold text-slate-800 text-xs">{reply.name}</span>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{reply.role}</span>
                          </div>
                          <p className="text-xs text-slate-700 pl-5">{reply.content}</p>
                        </div>
                        {(user?._id === reply.user || isPrivileged) && (
                          <button
                            onClick={() => deleteReply(post._id, reply._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Write a reply..."
                        value={replyContent[post._id] || ""}
                        onChange={(e) => setReplyContent((prev) => ({ ...prev, [post._id]: e.target.value }))}
                        onKeyDown={(e) => e.key === "Enter" && addReply(post._id)}
                        className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
                      />
                      <button
                        onClick={() => addReply(post._id)}
                        className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold hover:bg-brand-700 transition-colors flex items-center gap-1.5"
                      >
                        Reply <Send size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW & REPLY MODAL */}
      {selectedPost &&
        ReactDOM.createPortal(
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-2xl max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-200">
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-brand-600 text-white font-bold flex items-center justify-center shrink-0">
                    {selectedPost.name?.[0]?.toUpperCase() || "U"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-900 text-base truncate">{selectedPost.name}</h3>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200/70 text-slate-600">
                        {selectedPost.role}
                      </span>
                      {selectedPost.isPinned && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">
                          <Pin size={10} fill="currentColor" /> Pinned
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Clock size={12} /> {new Date(selectedPost.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedPost(null)}
                  className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors text-slate-500"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-white">
                <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-4">
                  <p className="whitespace-pre-wrap text-slate-800 text-sm leading-relaxed">
                    {selectedPost.content}
                  </p>
                </div>

                {selectedPost.image && (
                  <div
                    className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex justify-center cursor-zoom-in"
                    onClick={() => window.open(selectedPost.image, "_blank")}
                  >
                    <img src={selectedPost.image} alt="discussion" className="max-h-64 object-contain p-1" />
                  </div>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={() => likePost(selectedPost._id)}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      selectedPost.likes?.includes(user?._id)
                        ? "bg-brand-600 text-white border-brand-600"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <ThumbsUp size={13} /> Like ({selectedPost.likes?.length || 0})
                  </button>
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                    <MessageCircle size={14} /> {selectedPost.replies?.length || 0} Replies
                  </span>
                </div>

                {/* Replies */}
                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Replies</h4>
                  {(!selectedPost.replies || selectedPost.replies.length === 0) ? (
                    <p className="text-xs text-slate-400 italic">No replies yet. Be the first to reply.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedPost.replies.map((reply) => (
                        <div
                          key={reply._id}
                          className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex justify-between items-start gap-3 group"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <CornerDownRight size={13} className="text-slate-400 shrink-0" />
                              <span className="font-bold text-slate-800 text-xs">{reply.name}</span>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {reply.role}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 pl-5">{reply.content}</p>
                          </div>
                          {(user?._id === reply.user || isPrivileged) && (
                            <button
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              onClick={() => deleteReply(selectedPost._id, reply._id)}
                              title="Delete reply"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Reply */}
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyContent[selectedPost._id] || ""}
                      onChange={(e) =>
                        setReplyContent((prev) => ({ ...prev, [selectedPost._id]: e.target.value }))
                      }
                      onKeyDown={(e) => e.key === "Enter" && addReply(selectedPost._id)}
                      className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-500"
                    />
                    <button
                      onClick={() => addReply(selectedPost._id)}
                      className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold hover:bg-brand-700 transition-colors flex items-center gap-1.5"
                    >
                      Reply <Send size={13} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => setSelectedPost(null)}
                  className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* CREATE / EDIT MODAL */}
      {showForm &&
        ReactDOM.createPortal(
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-lg max-h-[85vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-200">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {editingPost ? "Edit Discussion" : "Start a Discussion"}
                    </h2>
                    <p className="text-xs text-slate-500">Contribute to the academy knowledge base</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setImage(null);
                    setPreview(null);
                  }}
                  className="p-1.5 bg-white hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors text-slate-500"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Share Your Thoughts
                  </label>
                  <textarea
                    rows="4"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-500 transition-all text-sm text-slate-800 placeholder:text-slate-400 resize-none"
                    placeholder="What's on your mind? Ask a question or share insights..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Attach Image (Optional)
                  </label>
                  {!preview ? (
                    <label className="flex items-center justify-center w-full p-4 border-2 border-dashed border-slate-200 rounded-xl hover:border-brand-400 hover:bg-brand-50/40 transition-colors cursor-pointer group">
                      <div className="flex flex-col items-center gap-1.5 text-slate-400 group-hover:text-brand-600">
                        <ImageIcon size={22} />
                        <span className="text-xs font-bold">Click to upload image</span>
                      </div>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            setImage(file);
                            setPreview(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </label>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-sm inline-block">
                      <img src={preview} alt="preview" className="max-h-44 object-contain" />
                      <button
                        onClick={() => {
                          setImage(null);
                          setPreview(null);
                        }}
                        className="absolute top-2 right-2 bg-slate-900/70 hover:bg-rose-600 text-white p-1.5 rounded-full transition-colors"
                        title="Remove Image"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowForm(false);
                    setImage(null);
                    setPreview(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitPost}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-brand-600 text-white font-bold text-xs rounded-xl hover:bg-brand-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingPost ? "Update Post" : "Post to Forum"} <Send size={14} />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmationModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.type === "post" ? "Delete Discussion" : "Delete Reply"}
        message={confirmConfig.message}
        confirmText="Confirm Delete"
        onConfirm={confirmDelete}
        onClose={() => setConfirmConfig({ isOpen: false, type: "", postId: null, replyId: null, message: "" })}
        type="danger"
      />
    </div>
  );
};

export default DiscussionForum;
