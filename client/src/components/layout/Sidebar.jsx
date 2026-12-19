import React, { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  DollarSign,
  Settings,
  GraduationCap,
  ShieldCheck,
  Building2,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarCheck,
  CreditCard,
  Clock,
  MonitorPlay,
  Megaphone,
  Receipt,
  MessageSquare,
  Briefcase,
  Key,
  ShieldAlert,
  FileText,
  Newspaper,
  ListTodo
} from "lucide-react";
import logo from "../../assets/logo-2.jpeg";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const NavItem = ({ item, isCollapsed, closeMobile }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hoverRect, setHoverRect] = useState(null);
  const location = useLocation();

  // If the current path matches any subItem path, we should keep the dropdown open
  React.useEffect(() => {
    if (item.subItems && item.subItems.some((sub) => location.pathname.includes(sub.path))) {
      setIsOpen(true);
    }
  }, [location.pathname, item.subItems]);

  const handleMouseEnter = (e) => {
    if (isCollapsed) {
      setHoverRect(e.currentTarget.getBoundingClientRect());
    }
  };

  const handleMouseLeave = () => {
    setHoverRect(null);
  };

  if (item.subItems) {
    return (
      <li 
        className="relative group"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center justify-between w-full p-3 my-1 rounded-xl transition-all duration-200 overflow-hidden whitespace-nowrap text-slate-400 hover:bg-slate-800 hover:text-white`}
        >
          <div className="flex items-center">
            <div className="flex-shrink-0">{item.icon}</div>
            <span
              className={`ml-3 text-sm font-medium transition-opacity duration-300 ${isCollapsed ? "lg:opacity-0 lg:w-0" : "opacity-100"
                }`}
            >
              {item.label}
            </span>
          </div>
          {!isCollapsed && (
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
            />
          )}
        </button>

        {/* Hover Popover for Collapsed State with Submenu (Portaled) */}
        {isCollapsed && hoverRect && createPortal(
          <div 
            className="fixed z-[100] pl-2 animate-in fade-in zoom-in-95 duration-200"
            style={{ top: hoverRect.top, left: hoverRect.right }}
            onMouseEnter={() => setHoverRect(hoverRect)}
            onMouseLeave={handleMouseLeave}
          >
            <div className="bg-slate-800 text-white rounded-lg shadow-2xl p-2 min-w-[180px] border border-slate-700 before:content-[''] before:absolute before:top-4 before:left-[2px] before:border-[6px] before:border-transparent before:border-r-slate-800">
              <div className="text-[10px] font-black px-3 py-1.5 mb-1 text-brand-400 border-b border-slate-700/50 uppercase tracking-widest">{item.label}</div>
              <ul className="space-y-1">
                {item.subItems.map((subItem) => (
                  <li key={subItem.path}>
                    <NavLink
                      to={subItem.path}
                      onClick={closeMobile}
                      className={({ isActive }) =>
                        `block px-3 py-2 rounded-lg text-xs font-bold transition-all duration-200 ${
                          isActive
                            ? "bg-brand-600 text-white shadow-md shadow-brand-900/20"
                            : "text-slate-300 hover:bg-slate-700 hover:text-white"
                        }`
                      }
                    >
                      {subItem.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body
        )}

        <div
          className={`grid transition-all duration-300 ease-in-out ${isOpen && !isCollapsed ? "grid-rows-[1fr] opacity-100 mt-1 mb-2" : "grid-rows-[0fr] opacity-0 mt-0 mb-0"
            }`}
        >
          <div className="overflow-hidden">
            <ul className="pl-10 space-y-1">
              {item.subItems.map((subItem) => (
                <li key={subItem.path}>
                  <NavLink
                    to={subItem.path}
                    end
                    onClick={closeMobile}
                    className={({ isActive }) =>
                      `flex items-center p-2 rounded-lg transition-all duration-200 text-sm ${isActive
                        ? "text-brand-400 font-semibold"
                        : "text-slate-500 hover:text-white hover:bg-slate-800/50"
                      }`
                    }
                  >
                    {subItem.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li 
      className="relative group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <NavLink
        to={item.path}
        end
        onClick={closeMobile}
        className={({ isActive }) =>
          `flex items-center p-3 my-1 rounded-xl transition-all duration-200 overflow-hidden whitespace-nowrap ${isActive
            ? "bg-brand-600 text-white shadow-lg shadow-brand-900/30"
            : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`
        }
      >
        <div className="flex-shrink-0">{item.icon}</div>
        <span
          className={`ml-3 text-sm font-medium transition-opacity duration-300 ${isCollapsed ? "lg:opacity-0 lg:w-0" : "opacity-100"
            }`}
        >
          {item.label}
        </span>
      </NavLink>

      {/* Tooltip for Collapsed State (Portaled) */}
      {isCollapsed && hoverRect && createPortal(
        <div 
          className="fixed z-[100] pl-3 pointer-events-none animate-in fade-in zoom-in-95 duration-200"
          style={{ top: hoverRect.top + hoverRect.height / 2, left: hoverRect.right, transform: 'translateY(-50%)' }}
        >
          <div className="bg-slate-800 text-white text-[10px] uppercase tracking-widest font-black py-2 px-3 rounded-lg shadow-xl whitespace-nowrap border border-slate-700 before:content-[''] before:absolute before:top-1/2 before:-translate-y-1/2 before:left-[6px] before:border-[5px] before:border-transparent before:border-r-slate-800">
            {item.label}
          </div>
        </div>,
        document.body
      )}
    </li>
  );
};

const Sidebar = ({ isCollapsed, toggleSidebar, mobileOpen, closeMobile }) => {
  const { user } = useAuth();
  const role = user?.role?.toLowerCase();
  const [resolvedCenter, setResolvedCenter] = useState(user?.center || null);

  React.useEffect(() => {
    if (user?.center) {
      setResolvedCenter(user.center);
      return;
    }
    if (role === "student") {
      api.get("/auth/me")
        .then(res => {
          if (res.data?.center) {
            setResolvedCenter(res.data.center);
          }
        })
        .catch(() => {});
    }
  }, [role, user?.center]);

  // ================= STUDENT MENU =================
  const studentItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <MonitorPlay size={22} />, label: "Enroll Class", path: "/dashboard/enroll" },
    { icon: <GraduationCap size={22} />, label: "My Learning", path: "/dashboard/lms" },
    { icon: <CalendarCheck size={22} />, label: "Attendance", path: "/dashboard/attendance" },
    { icon: <UserCheck size={22} />, label: "Leave Request", path: "/dashboard/leave-request" },
    { icon: <CreditCard size={22} />, label: "Subscription", path: "/dashboard/subscription" },
    { icon: <Clock size={22} />, label: "Time Table", path: "/dashboard/timetable" },
    { icon: <FileText size={22} />, label: "Exam Management", path: "/dashboard/exams" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  // ================= ADMIN MENU=================
  const adminItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <ShieldCheck size={22} />, label: "Course Mgmt", path: "/dashboard/admin/courses" },
     { icon: <FileText size={22} />, label: "Admission Mgmt", path: "/dashboard/admissions" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <Receipt size={22} />, label: "Fees Collection", path: "/dashboard/fees-collection" },
    {
      icon: <CreditCard size={22} />,
      label: "Payments",
      subItems: [
        { label: "Inward", path: "/dashboard/payments/inward" },
        { label: "Outward", path: "/dashboard/payments/outward" }
      ]
    },
    { icon: <FileText size={22} />, label: "Examination", path: "/dashboard/exams" },
    { icon: <Users size={22} />, label: "Employee Management", path: "/dashboard/hr" },
    { icon: <Briefcase size={22} />, label: "Vendor Mgmt", path: "/dashboard/admin/vendors" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <MessageSquare size={22} />, label: "Enquiries", path: "/dashboard/admin/enquiries" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

    const subAdminItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <ShieldCheck size={22} />, label: "Course Mgmt", path: "/dashboard/admin/courses" },
    { icon: <FileText size={22} />, label: "Admission Mgmt", path: "/dashboard/admissions" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <Receipt size={22} />, label: "Fees Collection", path: "/dashboard/fees-collection" },
    {
      icon: <CreditCard size={22} />,
      label: "Payments",
      subItems: [
        { label: "Inward", path: "/dashboard/payments/inward" },
        { label: "Outward", path: "/dashboard/payments/outward" }
      ]
    },
    { icon: <FileText size={22} />, label: "Examination", path: "/dashboard/exams" },
    { icon: <Users size={22} />, label: "Employee Management", path: "/dashboard/hr" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <MessageSquare size={22} />, label: "Enquiries", path: "/dashboard/admin/enquiries" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  // ================= COACH MENU =================
  const coachItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <MonitorPlay size={22} />, label: "My Courses", path: "/dashboard/coach/my-courses" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <FileText size={22} />, label: "Exam Management", path: "/dashboard/exams" },
    { icon: <CalendarCheck size={22} />, label: "Attendance", path: "/dashboard/attendance" },
    { icon: <UserCheck size={22} />, label: "Leave Request", path: "/dashboard/leave-request" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  // ================= PARENT MENU =================
  const parentItems = [
    { icon: <Users size={22} />, label: "Dashboard", path: "/dashboard/parent-dashboard" },
    { icon: <MonitorPlay size={22} />, label: "Enroll Class", path: "/dashboard/enroll" },
    { icon: <CalendarCheck size={22} />, label: "Attendance", path: "/dashboard/parent/child-attendance" },
    { icon: <UserCheck size={22} />, label: "Leave Request", path: "/dashboard/parent/child-leave" },
    { icon: <FileText size={22} />, label: "Exam Management", path: "/dashboard/exams" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  const employeeItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <CalendarCheck size={22} />, label: "Attendance", path: "/dashboard/attendance" },
    { icon: <UserCheck size={22} />, label: "Leave Request", path: "/dashboard/leave-request" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  const financeItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <FileText size={22} />, label: "Admission Mgmt", path: "/dashboard/admissions" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <Receipt size={22} />, label: "Fees Collection", path: "/dashboard/fees-collection" },
    {
      icon: <CreditCard size={22} />,
      label: "Payments",
      subItems: [
        { label: "Inward", path: "/dashboard/payments/inward" },
        { label: "Outward", path: "/dashboard/payments/outward" }
      ]
    },
    { icon: <Users size={22} />, label: "Employee Management", path: "/dashboard/hr" },
    { icon: <UserCheck size={22} />, label: "Leave Request", path: "/dashboard/leave-request" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  const centerItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <FileText size={22} />, label: "Admission Mgmt", path: "/dashboard/admissions" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <Receipt size={22} />, label: "Fees Collection", path: "/dashboard/fees-collection" },
    {
      icon: <CreditCard size={22} />,
      label: "Payments",
      subItems: [
        { label: "Inward", path: "/dashboard/payments/inward" },
        { label: "Outward", path: "/dashboard/payments/outward" }
      ]
    },
    { icon: <FileText size={22} />, label: "Examination", path: "/dashboard/exams" },
    { icon: <Users size={22} />, label: "Employee Management", path: "/dashboard/hr" },
    { icon: <CalendarCheck size={22} />, label: "Attendance", path: "/dashboard/attendance" },
    { icon: <UserCheck size={22} />, label: "Leave Requests", path: "/dashboard/leave-request" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  const centerHrItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <Users size={22} />, label: "Employee Management", path: "/dashboard/hr" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <FileText size={22} />, label: "Admission Mgmt", path: "/dashboard/admissions" },
    { icon: <UserCheck size={22} />, label: "Leave Requests", path: "/dashboard/leave-request" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  const centerFinanceItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <FileText size={22} />, label: "Admission Mgmt", path: "/dashboard/admissions" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <Receipt size={22} />, label: "Fees Collection", path: "/dashboard/fees-collection" },
    {
      icon: <CreditCard size={22} />,
      label: "Payments",
      subItems: [
        { label: "Inward", path: "/dashboard/payments/inward" },
        { label: "Outward", path: "/dashboard/payments/outward" }
      ]
    },
    { icon: <DollarSign size={22} />, label: "Salary & Payroll", path: "/dashboard/payments/outward" },
    { icon: <Receipt size={22} />, label: "Expenses", path: "/dashboard/expenses" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  const vendorItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard/vendor" },
    { icon: <CalendarCheck size={22} />, label: "Attendance", path: "/dashboard/vendor/attendance" },
    { icon: <UserCheck size={22} />, label: "Leave Requests", path: "/dashboard/vendor/leaves" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];

  const hrItems = [
    { icon: <LayoutDashboard size={22} />, label: "Dashboard", path: "/dashboard" },
    { icon: <FileText size={22} />, label: "Admission Mgmt", path: "/dashboard/admissions" },
    { icon: <GraduationCap size={22} />, label: "Students", path: "/dashboard/students" },
    { icon: <Users size={22} />, label: "Employee Management", path: "/dashboard/hr" },
  //  { icon: <CalendarCheck size={22} />, label: "Attendance", path: "/dashboard/attendance" },
    { icon: <UserCheck size={22} />, label: "Leave Requests", path: "/dashboard/leave-request" },
   // { icon: <DollarSign size={22} />, label: "Payroll", path: "/dashboard/payroll" },
    { icon: <Megaphone size={22} />, label: "Announcements", path: "/dashboard/announcements" },
    { icon: <MessageSquare size={22} />, label: "Discussion Forum", path: "/dashboard/forum" },
    { icon: <ListTodo size={22} />, label: "Reminders", path: "/dashboard/reminders" },
  ];



  // ================= ROLE BASED NAVIGATION =================
  let currentNavItems = [];

  if (role === "student") {
    const isCenterStudent = Boolean(user?.center || resolvedCenter);
    currentNavItems = isCenterStudent
      ? studentItems.filter(item => !["Enroll Class", "My Learning", "Subscription"].includes(item.label))
      : studentItems;
  } else if (role === "parent") {
    currentNavItems = parentItems;
  } else if (role === "admin") {
    currentNavItems = adminItems;
  } else if (role === "hr") {
    currentNavItems = hrItems;
  } else if (role === "sub-admin") {
    currentNavItems = subAdminItems;
  } else if (role === "coach") {
    currentNavItems = coachItems;
  } else if (role === "employee") {
    currentNavItems = employeeItems;
  } else if (role === "finance") {
    currentNavItems = financeItems;
  } else if (role === "center") {
    currentNavItems = centerItems;
  } else if (role === "center-hr") {
    currentNavItems = centerHrItems;
  } else if (role === "center-finance") {
    currentNavItems = centerFinanceItems;
  } else if (role === "vendor") {
    currentNavItems = vendorItems;
  }

  const sidebarClasses =
    "fixed left-0 top-0 z-50 h-screen bg-slate-900 text-white transition-all duration-300 ease-in-out shadow-xl flex flex-col";

  const responsiveClasses = `${mobileOpen ? "translate-x-0" : "-translate-x-[110%]"
    } lg:translate-x-0 lg:static lg:h-screen lg:m-0 lg:shadow-none`;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={closeMobile}
        ></div>
      )}

      <aside
        className={`${sidebarClasses} ${responsiveClasses} ${isCollapsed ? "lg:w-20" : "lg:w-72"
          }`}
      >
        {/* HEADER */}
        <div className="h-20 flex items-center px-6 border-b border-white/10 relative">
          {!isCollapsed ? (
            <div className="flex items-center gap-3">
              <div className="p-1 rounded bg-white">
                <img src={logo} alt="DRRG Academy Logo" className="h-10 w-auto object-contain" />
              </div>
            </div>
          ) : (
            <div className="mx-auto bg-brand-600 p-2 rounded-lg">
              <BookOpen size={24} />
            </div>
          )}

          <button
            onClick={toggleSidebar}
            className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-brand-600 rounded-full items-center justify-center text-white shadow-lg border border-slate-900 hover:scale-110 transition-transform"
          >
            {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {/* NAVIGATION */}
        <div className="flex-1 overflow-y-auto px-4 py-6 no-scrollbar">
          <ul className="space-y-1 mb-8">
            {currentNavItems.map((item) => (
              <NavItem
                key={item.path || item.label}
                item={item}
                isCollapsed={isCollapsed}
                closeMobile={closeMobile}
              />
            ))}
          </ul>
        </div>

        {/* USER FOOTER */}
        <div className="p-4 border-t border-white/10 bg-slate-800/50">
          <div
            className={`flex items-center gap-3 ${isCollapsed ? "justify-center" : ""
              }`}
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-brand-500 to-brand-700 flex items-center justify-center text-sm font-bold border border-white/10">
              {user?.name?.charAt(0)}
            </div>

            {!isCollapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-bold truncate text-white">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-400 truncate capitalize">
                  {user?.role}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;