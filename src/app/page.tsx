'use client';

import { useCallback, useEffect, useLayoutEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import Preloader from '@/components/preloader/preloader';
import { WorkspaceLoader } from '@/components/ui/WorkspaceLoader';
import { useAuth } from '@/hooks/useAuth';
import { hasVisitedOtherRoute } from '@/lib/navigationState';
import { getSessionUserCache } from '@/lib/roomSessionCache';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export default function LandingPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const heroRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const [preloaderState, setPreloaderState] = useState<'pending' | 'show' | 'hide'>('pending');
  const [hasTokenHint, setHasTokenHint] = useState(false);
  const hasCheckedPreloaderRef = useRef(false);

  useIsomorphicLayoutEffect(() => {
    if (hasCheckedPreloaderRef.current) return;
    hasCheckedPreloaderRef.current = true;

    const storedToken = Boolean(localStorage.getItem('authToken'));
    setHasTokenHint(storedToken);
    setPreloaderState(storedToken || hasVisitedOtherRoute() ? 'hide' : 'show');
  }, []);

  const isVerifiedAuthenticated = Boolean(
    !authLoading && user && getSessionUserCache()
  );

  useEffect(() => {
    if (isVerifiedAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isVerifiedAuthenticated, router]);

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderState('hide');
  }, []);

  useEffect(() => {
    if (authLoading || isVerifiedAuthenticated) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.from(titleRef.current, {
        y: 100,
        opacity: 0,
        duration: 1,
        ease: 'power4.out',
      })
        .from(
          textRef.current,
          {
            y: 50,
            opacity: 0,
            duration: 1,
            ease: 'power3.out',
          },
          '-=0.6'
        )
        .from(
          buttonsRef.current,
          {
            y: 30,
            opacity: 0,
            duration: 0.8,
            ease: 'back.out(1.7)',
          },
          '-=0.6'
        );
    }, heroRef);

    return () => ctx.revert();
  }, [authLoading, isVerifiedAuthenticated]);

  if ((authLoading && hasTokenHint) || isVerifiedAuthenticated) {
    return (
      <WorkspaceLoader
        title={isVerifiedAuthenticated ? 'Opening dashboard' : 'Checking session'}
        subtitle={
          isVerifiedAuthenticated
            ? 'Redirecting to your workspace...'
            : 'Verifying your authentication...'
        }
      />
    );
  }

  return (
    <>
      {(preloaderState === 'pending' || authLoading) && (
        <div className="fixed inset-0 z-[100] bg-black" aria-hidden="true" />
      )}
      {!authLoading && preloaderState === 'show' && (
        <Preloader onComplete={handlePreloaderComplete} />
      )}
      <div className="selection:bg-accent min-h-screen bg-black text-white selection:text-white">
        {/* Navigation */}
        <nav className="fixed top-0 right-0 left-0 z-50 flex items-center justify-between px-6 py-5 md:px-12">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            aria-label="ByteMeet logotype"
            role="img"
            viewBox="455 200 155 35"
            width="154.194"
            height="37.4"
          >
            <path
              d="M477.407 204.873q2.88 0 3.953 1.35 1.074 1.35.415 3.99-.351 1.41-1.307 2.475-.955 1.065-2.451 1.65t-3.476.585l.457-1.35q.93 0 2.066.255 1.137.255 2.101.9t1.411 1.8-.002 2.955q-.493 1.98-1.453 3.24-.959 1.26-2.181 1.95t-2.485.945-2.374.255h-7.47q-.78 0-1.174-.525t-.2-1.305l4.324-17.34q.194-.78.85-1.305t1.436-.525Zm-1.423 3.54h-5.34l.51-.48-1.354 5.43-.293-.27h5.4q.87 0 1.703-.57.832-.57 1.101-1.65.322-1.29-.178-1.875-.499-.585-1.549-.585m-1.809 8.22h-5.46l.33-.24-1.579 6.33-.225-.3h5.7q1.38 0 2.373-.735t1.36-2.205q.337-1.35-.054-1.95-.39-.6-1.103-.75-.712-.15-1.342-.15m23.86-6.81q.78 0 1.159.525t.185 1.305l-3.179 12.75q-.688 2.76-2.131 4.395t-3.362 2.355-4.079.72q-.96 0-2.003-.15t-1.658-.45q-.803-.39-1.002-.975t.176-1.245q.487-.87 1.165-1.185.679-.315 1.279-.075.442.15 1.144.465.701.315 1.721.315 1.38 0 2.389-.375t1.694-1.26 1.067-2.415l.501-2.01.451.72q-.757.99-1.683 1.635t-2.058.975-2.482.33q-1.59 0-2.592-.735t-1.336-2.04.084-2.985l2.184-8.76q.194-.78.835-1.305t1.421-.525 1.159.525.185 1.305l-1.915 7.68q-.486 1.95.171 2.745t2.187.795q1.05 0 1.871-.405.82-.405 1.409-1.2.588-.795.872-1.935l1.915-7.68q.194-.78.835-1.305t1.421-.525m5.801.3h7.11q.72 0 1.08.48t.181 1.2q-.172.69-.768 1.155t-1.316.465h-7.11q-.72 0-1.08-.48t-.181-1.2q.172-.69.768-1.155t1.316-.465m4.145-3.75q.78 0 1.144.525t.17 1.305l-3.329 13.35q-.104.42-.007.69.098.27.353.39t.585.12q.36 0 .694-.135t.723-.135q.42 0 .668.39t.076 1.08q-.21.84-1.259 1.38-1.05.54-2.1.54-.63 0-1.369-.105-.738-.105-1.312-.51t-.815-1.245.126-2.31l3.366-13.5q.194-.78.85-1.305t1.436-.525m11.353 19.8q-2.55 0-4.16-1.065-1.609-1.065-2.158-2.895t.027-4.14q.673-2.7 2.243-4.605t3.595-2.925 4.004-1.02q1.53 0 2.738.63t1.985 1.725 1.033 2.535-.148 3.06q-.21.72-.862 1.17t-1.372.45h-11.46l-.152-3h11.01l-.81.6.202-.81q.157-.87-.226-1.56t-1.107-1.095-1.654-.405q-.9 0-1.74.24t-1.552.81-1.281 1.53-.936 2.43q-.404 1.62-.009 2.745.394 1.125 1.313 1.71t2.119.585q1.11 0 1.815-.18t1.174-.435.843-.435q.608-.27 1.088-.27.66 0 .982.45.323.45.174 1.05-.202.81-1.207 1.47-.945.66-2.478 1.155t-3.033.495"
              fill="#fff"
            />
            <path
              d="M536.99 204.843q.42 0 .829.225t.559.585l4.492 11.22-1.485-.06 10.253-11.16q.772-.81 1.672-.81.72 0 1.163.51.442.51.24 1.32l-4.33 17.37q-.195.78-.836 1.305t-1.481.525-1.234-.525-.199-1.305l3.523-14.13 1.102.27-8.446 9.33q-.352.33-.817.57t-.877.21q-.398.03-.743-.21t-.533-.57l-3.471-9.06 1.176-1.59-3.784 15.18q-.195.78-.806 1.305t-1.391.525q-.75 0-1.099-.525t-.154-1.305l4.33-17.37q.187-.75.877-1.29t1.47-.54m24.618 21.33q-2.55 0-4.16-1.065-1.609-1.065-2.158-2.895t.027-4.14q.673-2.7 2.243-4.605t3.595-2.925 4.004-1.02q1.53 0 2.738.63t1.985 1.725 1.033 2.535-.148 3.06q-.21.72-.862 1.17t-1.372.45h-11.46l-.152-3h11.01l-.81.6.202-.81q.157-.87-.226-1.56t-1.107-1.095-1.654-.405q-.9 0-1.74.24t-1.552.81-1.281 1.53-.936 2.43q-.404 1.62-.009 2.745.394 1.125 1.313 1.71t2.119.585q1.11 0 1.815-.18t1.174-.435.843-.435q.608-.27 1.088-.27.66 0 .982.45.323.45.174 1.05-.202.81-1.207 1.47-.945.66-2.478 1.155t-3.033.495m17.697 0q-2.55 0-4.159-1.065-1.61-1.065-2.158-2.895-.549-1.83.027-4.14.673-2.7 2.243-4.605t3.594-2.925 4.005-1.02q1.53 0 2.738.63t1.985 1.725 1.032 2.535-.147 3.06q-.21.72-.862 1.17t-1.372.45h-11.46l-.152-3h11.01l-.81.6.202-.81q.157-.87-.226-1.56t-1.107-1.095-1.654-.405q-.9 0-1.74.24t-1.552.81-1.281 1.53q-.57.96-.936 2.43-.404 1.62-.01 2.745.395 1.125 1.314 1.71t2.119.585q1.11 0 1.815-.18t1.173-.435q.469-.255.844-.435.607-.27 1.087-.27.66 0 .983.45t.173 1.05q-.202.81-1.206 1.47-.945.66-2.478 1.155t-3.034.495m14.32-16.05h7.11q.72 0 1.08.48t.181 1.2q-.172.69-.768 1.155t-1.316.465h-7.11q-.72 0-1.08-.48t-.181-1.2q.172-.69.768-1.155t1.316-.465m4.145-3.75q.78 0 1.144.525t.17 1.305l-3.329 13.35q-.105.42-.007.69t.353.39.585.12q.36 0 .693-.135.334-.135.724-.135.42 0 .668.39t.076 1.08q-.21.84-1.259 1.38-1.05.54-2.1.54-.63 0-1.369-.105t-1.313-.51-.814-1.245.126-2.31l3.366-13.5q.194-.78.85-1.305t1.436-.525"
              fill="#e94d37"
            />
          </svg>

          <div className="flex gap-4">
            <Link
              href="/login"
              className="rounded-full border border-white/20 bg-white/5 px-5 py-2 text-sm font-medium backdrop-blur-sm transition-colors hover:bg-white/10"
            >
              Sign In
            </Link>
          </div>
        </nav>

        {/* Hero Section */}
        <div
          ref={heroRef}
          className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4"
        >
          {/* Background effects */}
          <div className="bg-accent/20 absolute top-[-20%] left-[-10%] h-[500px] w-[500px] rounded-full blur-[120px]" />
          <div className="bg-accent-secondary/15 absolute right-[-10%] bottom-[-20%] h-[600px] w-[600px] rounded-full blur-[140px]" />

          <h1 ref={titleRef} className="text-center text-6xl tracking-tight md:text-8xl lg:text-9xl">
            Byte<span className="text-accent">Meet</span>.
          </h1>
          <p ref={textRef} className="mt-6 max-w-2xl text-center text-xl text-gray-400 md:text-2xl">
            The future of collaborative learning. Connect with peers, share knowledge, and grow
            together in real-time immersive rooms.
          </p>

          <div ref={buttonsRef} className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/register"
              className="bg-accent hover:bg-accent-dark hover:shadow-accent/25 rounded-full px-8 py-4 text-lg font-bold text-white transition-transform hover:scale-105 hover:shadow-lg"
            >
              Get Started Free
            </Link>
            <Link
              href="/about"
              className="rounded-full border border-white/20 bg-white/5 px-8 py-4 text-lg font-medium text-white backdrop-blur-sm transition-transform hover:scale-105 hover:bg-white/10"
            >
              Learn More
            </Link>
          </div>
        </div>
      </div>

    </>
  );
}
