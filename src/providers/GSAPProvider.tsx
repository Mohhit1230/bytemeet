'use client';

import React, { createContext, useContext, useEffect, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from '@/lib/gsap';
import { markVisitedOtherRoute } from '@/lib/navigationState';

const GSAPContext = createContext<typeof gsap | null>(null);

export const useGSAPClient = () => {
  const context = useContext(GSAPContext);
  if (!context) {
    throw new Error('useGSAPClient must be used within a GSAPProvider');
  }
  return context;
};

export const GSAPProvider = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();

  useLayoutEffect(() => {
    gsap.config({
      nullTargetWarn: false,
    });
  }, []);

  useEffect(() => {
    if (pathname && pathname !== '/') {
      markVisitedOtherRoute();
    }
  }, [pathname]);

  return <GSAPContext.Provider value={gsap}>{children}</GSAPContext.Provider>;
};
