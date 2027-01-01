import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from '@/lib/router';
import './EmployeeDashboard.css';
import { useApp } from '../context/AppContext';
import usePageLoading from '../hooks/usePageLoading';
import Skeleton from '../components/common/Skeleton';

// Subwidgets
import DashboardHeader from '../components/employeeDashboard/DashboardHeader';
import TopSummaryCards from '../components/employeeDashboard/TopSummaryCards';
import MyAttendanceWidget from '../components/employeeDashboard/MyAttendanceWidget';
import TodayTasksWidget from '../components/employeeDashboard/TodayTasksWidget';
import ActiveProjectsWidget from '../components/employeeDashboard/ActiveProjectsWidget';
import DailyWorkReportWidget from '../components/employeeDashboard/DailyWorkReportWidget';
import LeaveBalanceWidget from '../components/employeeDashboard/LeaveBalanceWidget';
import PerformanceSummaryWidget from '../components/employeeDashboard/PerformanceSummaryWidget';
import UpcomingSchedule from '../components/employeeDashboard/UpcomingSchedule';
import CompanyUpdates from '../components/employeeDashboard/CompanyUpdates';
import QuickAccessPanel from '../components/employeeDashboard/QuickAccessPanel';
import DashboardFooter from '../components/employeeDashboard/DashboardFooter';
import GlobalSearch from '../components/employeeDashboard/GlobalSearch';

// Modals
import MarkAttendanceModal from '../components/employeeDashboard/modals/MarkAttendanceModal';
import ApplyLeaveModal from '../components/employeeDashboard/modals/ApplyLeaveModal';
import UpdateTaskStatusModal from '../components/employeeDashboard/modals/UpdateTaskStatusModal';
import UploadFileModal from '../components/employeeDashboard/modals/UploadFileModal';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const isLoading = usePageLoading(600);
  const {
    currentUser,
    currentUserRole,
    attendance,
    tasks,
    leaveRequests,
    dailyReports,
    notifications,
    activityLogs,
    updateTaskStatus,
    updateTaskProgress,
    projectsList,
    documentsList,
    addToast,
    leavePolicyConfigs = [],
    hasPermission,
    fetchMonthlyPayrollSummary,
    fetchPayrollData
  } = useApp();

  useEffect(() => {
    fetchPayrollData();
    const monthStr = String(new Date().getMonth() + 1).padStart(2, '0');
    const yearStr = String(new Date().getFullYear());
    fetchMonthlyPayrollSummary(`${yearStr}-${monthStr}`);
  }, []);

  useEffect(() => {
    const hasSelf = hasPermission('dashboard', 'read', 'self');
    if (currentUserRole && currentUserRole !== 'employee' && !hasSelf) {
      navigate('/', { replace: true });
    }
  }, [currentUserRole, navigate, hasPermission]);

  // Filters State
  const [timePeriod, setTimePeriodState] = useState('today'); // today, week, month
  const [projectFilter, setProjectFilterState] = useState('all'); // all, active, completed

  const setTimePeriod = (val) => {
    setTimePeriodState(val);
  };

  const setProjectFilter = (val) => {
    setProjectFilterState(val);
  };

  // Modals Open State
  const [punchOpen, setPunchOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [updateTaskOpen, setUpdateTaskOpen] = useState(false);
  const [uploadFileOpen, setUploadFileOpen] = useState(false);

  // Search state
  const [searchOpen, setSearchOpen] = useState(false);

  // Selected item for modal
  const [selectedTask, setSelectedTask] = useState(null);

  // Keyboard shortcut listener for Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!currentUser) {
    return (
      <div className="flex-center w-full h-full text-text-muted" style={{ height: '100vh' }}>
        <span>Initializing your personalized workspace...</span>
      </div>
    );
  }

  // ─── Personal Data Isolation (Filtered strictly by currentUser) ───
  const myAttendance = attendance.filter(a => a.employeeId === currentUser.id);
  const myTasks = tasks.filter(t => t.assigneeId === currentUser.id);

  // Projects: Dynamically map projects where user is manager, leader, member, or has tasks
  const myProjects = (projectsList || []).filter(p => {
    const isManager = p.manager?.toLowerCase() === currentUser.name?.toLowerCase();
    const isLeader = p.leader?.toLowerCase() === currentUser.name?.toLowerCase();
    const isMember = p.members?.some(m => m?.toLowerCase() === currentUser.name?.toLowerCase());
    const hasTask = p.tasks?.some(t => 
      (t.assigneeId && t.assigneeId === currentUser.id) || 
      (t.assigneeName && t.assigneeName.toLowerCase() === currentUser.name?.toLowerCase())
    );
    return isManager || isLeader || isMember || hasTask;
  });

  const filteredProjects = myProjects.filter(p => {
    if (projectFilter === 'all') return true;
    const isCompleted = p.status === 'Completed' || p.status === 'completed';
    if (projectFilter === 'completed') return isCompleted;
    if (projectFilter === 'active') return !isCompleted;
    return true;
  });

  const myActiveProjects = myProjects.filter(p => p.status === 'In Progress' || p.status === 'in_progress' || p.status === 'Active' || p.status === 'active');
  const activeProjectsCount = myActiveProjects.length;

  const myReports = dailyReports.filter(r => r.employeeId === currentUser.id);
  const myLeaves = leaveRequests.filter(l => l.employeeId === currentUser.id);
  const myActivities = activityLogs.filter(a => a.employeeName === currentUser.name);

  // Today's attendance record
  const getLocalDateString = (date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const todayStr = getLocalDateString();
  const todayAttendance = myAttendance.find(a => a.date === todayStr) || {};

  // Today's report status
  const todayReport = myReports.find(r => r.date === todayStr) || {};

  // Dynamic leave balance sum calculated dynamically from database fields and approved requests
  const activePolicies = useMemo(() => {
    return (leavePolicyConfigs || []).filter(policy => {
      if (!policy.isActive) return false;
      if (policy.genderRestriction && policy.genderRestriction !== 'All') {
        const userGender = currentUser.gender || 'Male';
        if (policy.genderRestriction.toLowerCase() !== userGender.toLowerCase()) {
          return false;
        }
      }
      return true;
    });
  }, [leavePolicyConfigs, currentUser]);

  const leaveBalance = useMemo(() => {
    return activePolicies.reduce((sum, policy) => {
      const code = policy.leaveCode;
      // Use the employee-specific override if defined, otherwise fall back to the policy's configured defaultDays
      const fieldName = code === 'ML' ? 'maternityBalance' : `${code.toLowerCase()}Balance`;
      let available = typeof currentUser?.[fieldName] === 'number' ? currentUser[fieldName] : (policy.defaultDays || 0);

      const used = myLeaves
        .filter(l => 
          l.status === 'Approved' && 
          (l.type === policy.leaveName || l.type === code || (code === 'PL' && l.type === 'Earned Leave'))
        )
        .reduce((s, l) => s + (Number(l.days) || 0), 0);

      return sum + Math.max(0, available - used);
    }, 0);
  }, [activePolicies, currentUser, myLeaves]);

  // Today's tasks (due today or overdue)
  const todayTasks = myTasks.filter(t => t.dueDate === todayStr || (t.dueDate < todayStr && t.status !== 'Done'));

  // Filter tasks dynamically based on timePeriod
  const getFilteredTasks = () => {
    if (timePeriod === 'today') {
      return todayTasks;
    }
    
    const getWeekRange = () => {
      const today = new Date();
      const currentDay = today.getDay();
      const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const monday = new Date(today);
      monday.setDate(today.getDate() + distanceToMonday);
      
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      
      return {
        start: monday.toISOString().split('T')[0],
        end: sunday.toISOString().split('T')[0]
      };
    };
    
    if (timePeriod === 'week') {
      const range = getWeekRange();
      return myTasks.filter(t => t.dueDate >= range.start && t.dueDate <= range.end);
    }
    
    if (timePeriod === 'month') {
      const currentYear = new Date().getFullYear();
      const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');
      const prefix = `${currentYear}-${currentMonth}`;
      return myTasks.filter(t => (t.dueDate || '').startsWith(prefix));
    }
    
    return myTasks;
  };
  
  const displayTasks = getFilteredTasks();

  // Handler to open task status update modal
  const handleOpenTaskUpdate = (task) => {
    setSelectedTask(task);
    setUpdateTaskOpen(true);
  };

  // Loading skeleton layout
  if (isLoading) {
    return (
      <div className="emp-dashboard-container padding-4">
        <div style={{ height: '70px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
          <Skeleton variant="rect" height="100%" />
        </div>
        <div className="summary-cards-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="summary-card" style={{ height: 110 }}>
              <Skeleton variant="rect" height="100%" />
            </div>
          ))}
        </div>
        <div className="columns-grid">
          <div className="left-column" style={{ minHeight: '300px' }}>
            <Skeleton variant="rect" height="100%" />
          </div>
          <div className="right-column" style={{ minHeight: '300px' }}>
            <Skeleton variant="rect" height="100%" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="emp-dashboard-container padding-4 animate-fade-in">
      {/* SECTION: Page Header */}
      <DashboardHeader currentUser={currentUser} />



      {/* SECTION 1: Top Summary Cards (6 personal stats cards) */}
      <TopSummaryCards
        currentUser={currentUser}
        attendanceData={todayAttendance}
        todayTasks={todayTasks}
        activeProjectsCount={activeProjectsCount}
        dwrStatus={todayReport.status}
        performance={currentUser.performanceScore}
      />

      {/* SECTION 2 & 3: Two-Column Widget Layout (Left 60% / Right 40%) */}
      <div className="columns-grid mt-2">
        {/* Left Column (60% width on Desktop) */}
        <div className="left-column">
          {/* My Attendance Widget */}
          <MyAttendanceWidget
            currentUser={currentUser}
            attendanceRecord={todayAttendance}
            attendanceHistory={myAttendance}
            onOpenPunchModal={() => setPunchOpen(true)}
          />

          {/* Today's Tasks Widget */}
          <TodayTasksWidget
            tasks={displayTasks}
            onUpdateStatus={updateTaskProgress}
            onOpenUpdateModal={handleOpenTaskUpdate}
            timePeriod={timePeriod}
            addToast={addToast}
          />

          {/* Active Projects Widget */}
          <ActiveProjectsWidget
            projects={filteredProjects}
            allTasks={tasks}
            myTasks={myTasks}
            onOpenUploadModal={() => setUploadFileOpen(true)}
          />

          {/* DailyWorkReportWidget is moved to Right Column to balance column heights */}
        </div>

        {/* Right Column (40% width on Desktop) */}
        <div className="right-column">
          {/* Leave Balance Widget */}
          <LeaveBalanceWidget
            myLeaves={myLeaves}
            currentUser={currentUser}
            onOpenLeaveModal={() => setLeaveOpen(true)}
          />

          {/* Performance Summary Widget */}
          <PerformanceSummaryWidget
            currentUser={currentUser}
            myTasks={myTasks}
            myAttendance={myAttendance}
          />

          {/* Work Report Status Widget (Moved here to balance column heights) */}
          <DailyWorkReportWidget
            myReports={myReports}
          />
        </div>
      </div>

      {/* SECTION 4: Full Width Analytics & Schedule Row */}
      <div className="flex-column gap-5 mt-2">
        <div className="columns-grid">
          {/* Today's Schedule List */}
          <UpcomingSchedule myTasks={myTasks} />

          {/* Company Announcements bulletin */}
          <CompanyUpdates />
        </div>
      </div>

      {/* SECTION 5: Quick Access Floating Panel */}
      <QuickAccessPanel
        onPunchClick={() => setPunchOpen(true)}
        onLeaveClick={() => setLeaveOpen(true)}
      />

      {/* SECTION: Page Footer Summary */}
      <DashboardFooter
        myTasks={myTasks}
        myAttendance={myAttendance}
        currentUser={currentUser}
        activeProjectsCount={activeProjectsCount}
        leaveBalance={leaveBalance}
      />

      {/* ─── MODALS ─── */}
      {punchOpen && (
        <MarkAttendanceModal
          isOpen={punchOpen}
          onClose={() => setPunchOpen(false)}
          todayRecord={todayAttendance}
          currentUser={currentUser}
        />
      )}



      {leaveOpen && (
        <ApplyLeaveModal
          isOpen={leaveOpen}
          onClose={() => setLeaveOpen(false)}
          currentUser={currentUser}
        />
      )}

      {updateTaskOpen && selectedTask && (
        <UpdateTaskStatusModal
          isOpen={updateTaskOpen}
          onClose={() => {
            setUpdateTaskOpen(false);
            setSelectedTask(null);
          }}
          task={selectedTask}
        />
      )}

      {uploadFileOpen && (
        <UploadFileModal
          isOpen={uploadFileOpen}
          onClose={() => setUploadFileOpen(false)}
          project={filteredProjects[0] || myProjects[0]}
        />
      )}

      {/* Global search overlay (Ctrl+K) */}
      {searchOpen && (
        <GlobalSearch
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          tasks={myTasks}
          projects={myProjects}
          reports={myReports}
          notifications={notifications}
          documents={documentsList}
          currentUser={currentUser}
        />
      )}

    </div>
  );
};

export default EmployeeDashboard;
