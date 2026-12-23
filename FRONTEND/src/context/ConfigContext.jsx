import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { publicService } from '../services/publicService';

const ConfigContext = createContext(null);

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [cfg, depts, faqList] = await Promise.all([
        publicService.getConfig(),
        publicService.getDepartments(),
        publicService.getFaqs(),
      ]);
      setConfig(cfg);
      setDepartments(depts);
      setFaqs(faqList);
    } catch (err) {
      setError(err.message || 'Could not load recruitment information right now.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <ConfigContext.Provider
      value={{
        config,
        departments,
        faqs,
        loading,
        error,
        refresh,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used inside ConfigProvider');
  return ctx;
}
