import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import Galaxy from '../reactbits/Galaxy';

export default function PublicLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="isolate flex flex-col min-h-screen bg-transparent text-zinc-100 relative overflow-x-hidden">
      {/* Dark Cosmic Backdrop + Home Screen Galaxy */}
      <div
        className="fixed inset-0 -z-10 bg-[#030305] pointer-events-none"
        aria-hidden="true"
      >
        {isHome && (
          <Galaxy
            style={{ position: 'absolute', inset: 0 }}
            starColors={['#ffffff']}
            density={1.15}
            glowIntensity={0.45}
            starSize={1.2}
            flareIntensity={1.2}
            starSpeed={0.5}
            twinkleIntensity={0.35}
            rotationSpeed={0.08}
            opacity={0.4}
            mouseRepulsion
            clickWarp
            transparent
          />
        )}
      </div>

      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
