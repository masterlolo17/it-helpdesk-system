import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const RouterContext = createContext(null);

let globalNavigate = null;

export const navigate = (to, options) => {
  if (globalNavigate) {
    globalNavigate(to, options);
  } else {
    if (options?.replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
};

export const RouterProvider = ({ children }) => {
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname || '/');

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const internalNavigate = useCallback((to, { replace = false } = {}) => {
    if (window.location.pathname !== to) {
      if (replace) {
        window.history.replaceState({}, '', to);
      } else {
        window.history.pushState({}, '', to);
      }
    }
    setCurrentPath(to);
  }, []);

  useEffect(() => {
    globalNavigate = internalNavigate;
    return () => {
      if (globalNavigate === internalNavigate) {
        globalNavigate = null;
      }
    };
  }, [internalNavigate]);

  return (
    <RouterContext.Provider value={{ currentPath, navigate: internalNavigate }}>
      {children}
    </RouterContext.Provider>
  );
};

export const useRouter = () => {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error('useRouter must be used within a RouterProvider');
  }
  return context;
};

export const useNavigate = () => {
  const { navigate } = useRouter();
  return navigate;
};
