import React, { useEffect } from 'react';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';
import theme from './theme/theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import LoginPage from './pages/LoginPage';
import EndUserDashboardPage from './pages/EndUserDashboardPage';
import TechnicianDashboardPage from './pages/TechnicianDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import LoadingState from './components/common/LoadingState';

const getDashboardRouteForRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'technician') return '/technician';
  return '/dashboard';
};

const MainContent = () => {
  const { user, loading } = useAuth();
  const { currentPath, navigate } = useRouter();

  // Normalize path (lowercase, remove trailing slashes except for root '/')
  const normalizedPath = currentPath.toLowerCase().replace(/\/+$/, '') || '/';

  const isRoot = normalizedPath === '/';
  const isEmployeeLogin = normalizedPath === '/login';
  const isStaffLogin = normalizedPath === '/staff/login' || normalizedPath === '/login/staff/login';

  useEffect(() => {
    if (isStaffLogin) navigate('/login', { replace: true });
  }, [isStaffLogin, navigate]);

  const isStaffRoute =
    normalizedPath === '/staff' ||
    (normalizedPath.startsWith('/staff/') && !isStaffLogin) ||
    normalizedPath === '/tech' ||
    normalizedPath.startsWith('/tech/') ||
    normalizedPath === '/technician' ||
    normalizedPath.startsWith('/technician/') ||
    normalizedPath === '/admin' ||
    normalizedPath.startsWith('/admin/');

  const isEndUserRoute =
    normalizedPath === '/dashboard' ||
    normalizedPath.startsWith('/dashboard/') ||
    normalizedPath === '/tickets' ||
    normalizedPath.startsWith('/tickets/') ||
    normalizedPath === '/user' ||
    normalizedPath.startsWith('/user/') ||
    normalizedPath === '/employee' ||
    normalizedPath.startsWith('/employee/');

  // Route redirects and guards
  useEffect(() => {
    if (loading) return;

    // 1. Unauthenticated users
    if (!user) {
      if (isRoot) {
        navigate('/login', { replace: true });
      } else if (isStaffLogin) {
        navigate('/login', { replace: true });
      } else if (isEmployeeLogin) {
        // Shared login page
      } else if (isStaffRoute) {
        navigate('/login', { replace: true });
      } else {
        // Any end user route (or unknown route) goes to /login
        navigate('/login', { replace: true });
      }
      return;
    }

    // 2. Authenticated user requiring forced password change
    const mustChangePassword = Boolean(user.mustChangePassword || user.must_change_password);
    if (mustChangePassword) {
      if (normalizedPath !== '/login') {
        navigate('/login', { replace: true });
      }
      return;
    }

    // 3. Authenticated user opening root or either login page
    const userDashboard = getDashboardRouteForRole(user.role);
    if (isRoot || isEmployeeLogin || isStaffLogin) {
      navigate(userDashboard, { replace: true });
      return;
    }

    // 4. Role-based route access guards
    if (user.role === 'admin') {
      if (!normalizedPath.startsWith('/admin')) {
        navigate('/admin', { replace: true });
      }
    } else if (user.role === 'technician') {
      if (
        !normalizedPath.startsWith('/technician') &&
        !normalizedPath.startsWith('/tech') &&
        normalizedPath !== '/staff' &&
        normalizedPath !== '/staff/dashboard'
      ) {
        navigate('/technician', { replace: true });
      }
    } else {
      // role === 'end_user'
      if (!isEndUserRoute) {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [
    loading,
    user,
    normalizedPath,
    navigate,
    isRoot,
    isEmployeeLogin,
    isStaffLogin,
    isStaffRoute,
    isEndUserRoute
  ]);

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#F8FAFC' }}>
        <LoadingState message="Initializing Help Desk System..." />
      </Box>
    );
  }

  // Force Change Password View
  const mustChangePassword = Boolean(user && (user.mustChangePassword || user.must_change_password));
  if (mustChangePassword) {
    return <LoginPage />;
  }

  // Unauthenticated View
  if (!user) {
    return <LoginPage />;
  }

  // Role-based Dashboard Views
  if (user.role === 'admin') {
    return <AdminDashboardPage />;
  }

  if (user.role === 'technician') {
    return <TechnicianDashboardPage />;
  }

  return <EndUserDashboardPage />;
};

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <RouterProvider>
        <AuthProvider>
          <MainContent />
        </AuthProvider>
      </RouterProvider>
    </ThemeProvider>
  );
}
