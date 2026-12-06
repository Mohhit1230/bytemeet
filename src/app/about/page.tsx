import type { Metadata } from 'next';
import Link from 'next/link';
import { AboutMotion, ExploreFeaturesLink } from './AboutMotion';
import {
  ArrowDown, ArrowLeft, ArrowRight, BookOpen, BrainCircuit, Check,
  Code2, FileText, Layers3, MessageCircle, Plus, Sparkles, Users, Video,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'About | ByteMeet',
  description: 'Discover how ByteMeet brings study rooms, AI tutoring, live calls and shared learning materials together.',
};

const features = [
  { icon: Users, title: 'Your own study spaces', description: 'Create a room for each subject, invite your peers and manage who joins.', color: 'text-accent-light', background: 'bg-accent/10' },
  { icon: BrainCircuit, title: 'An AI tutor in the room', description: 'Ask questions, explore difficult concepts and learn with contextual explanations and code examples.', color: 'text-accent-secondary-light', background: 'bg-accent-secondary/10' },
  { icon: Video, title: 'Meet face to face', description: 'Talk through a problem with audio, video and screen sharing, without leaving your study space.', color: 'text-accent-light', background: 'bg-accent/10' },
  { icon: MessageCircle, title: 'Keep the conversation going', description: 'Exchange ideas and discuss questions in a shared, real-time group chat.', color: 'text-accent-secondary-light', background: 'bg-accent-secondary/10' },
  { icon: Layers3, title: 'A canvas for your resources', description: 'Keep PDFs, images and code in a shared workspace so useful material is easier to find.', color: 'text-accent-light', background: 'bg-accent/10' },
  { icon: BookOpen, title: 'Focus on one subject at a time', description: 'Keep conversations and resources organized by subject instead of scattered across different apps.', color: 'text-accent-secondary-light', background: 'bg-accent-secondary/10' },
];

const steps = [
  { number: '01', icon: Plus, title: 'Create a room', description: 'Choose a subject and give your group a dedicated place to learn.' },
  { number: '02', icon: Users, title: 'Bring your people', description: 'Share your invite code and approve requests from your study partners.' },
  { number: '03', icon: Sparkles, title: 'Learn together', description: 'Discuss, ask the AI tutor, share resources and jump into a call.' },
];

const focusClass = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-light';

function Brand() {
  return (
    <Link href="/" aria-label="ByteMeet home" className={`inline-flex shrink-0 items-center rounded-md text-2xl font-bold tracking-tight italic sm:text-3xl ${focusClass}`}>
      Byte<span className="text-accent">Meet.</span>
    </Link>
  );
}

function WorkspacePreview() {
  return (
    <div className="relative mx-auto w-full max-w-lg" aria-label="Illustrative preview of a ByteMeet study room">
      <div aria-hidden="true" className="absolute -inset-8 -z-10 rounded-full bg-accent/10 blur-[85px]" />
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-bg-500 shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-bg-400 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10 text-accent-light"><BookOpen size={16} /></span>
            <div>
              <p className="text-xs font-semibold text-white sm:text-sm">Data Structures</p>
              <p className="mt-0.5 text-[10px] text-gray-400">Example study room</p>
            </div>
          </div>
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-gray-300">3 members</span>
        </div>
        <div className="grid gap-3 p-3 sm:grid-cols-[1.15fr_1fr] sm:p-4">
          <div className="rounded-xl border border-white/10 bg-bg-400 p-3">
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold"><Sparkles size={15} className="text-accent-light" aria-hidden="true" /> AI Tutor</div>
            <div className="ml-3 rounded-xl rounded-tr-sm bg-accent/15 p-3 text-xs leading-relaxed text-gray-200">How does binary search work?</div>
            <div className="mt-3 rounded-xl rounded-tl-sm border border-white/5 bg-bg-300 p-3 text-xs leading-relaxed text-gray-300">
              Start with a sorted list. Compare the middle element, then search only the relevant half.
              <div className="mt-3 flex flex-wrap gap-1" aria-hidden="true">
                {[2, 5, 8, 12, 16].map((number) => (
                  <span key={number} className={`flex h-7 min-w-6 flex-1 items-center justify-center rounded border px-1 text-[10px] font-semibold ${number === 8 ? 'border-accent/60 bg-accent/20 text-accent-light' : 'border-white/10 bg-bg-500 text-gray-400'}`}>{number}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-white/10 bg-bg-400 p-3">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold"><Layers3 size={15} className="text-accent-secondary-light" aria-hidden="true" /> Canvas</div>
              <div className="flex items-center gap-2 rounded-lg bg-bg-300 p-2.5"><FileText size={16} className="shrink-0 text-accent-light" aria-hidden="true" /><span className="min-w-0 truncate text-[11px] text-gray-200">DSA notes.pdf</span></div>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-bg-300 p-2.5"><Code2 size={16} className="shrink-0 text-accent-secondary-light" aria-hidden="true" /><span className="min-w-0 truncate text-[11px] text-gray-200">binary_search.cpp</span></div>
            </div>
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-accent-secondary/20 bg-accent-secondary/5 p-3">
              <Video size={18} className="shrink-0 text-accent-secondary-light" aria-hidden="true" />
              <div><p className="text-xs font-semibold">Study call</p><p className="mt-0.5 text-[10px] text-gray-400">Connect with your group</p></div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 px-4 py-3 text-[10px] text-gray-400 sm:px-5">
          <span className="flex items-center gap-1.5"><MessageCircle size={13} aria-hidden="true" /> Group chat</span>
          <span className="flex items-center gap-1.5"><Users size={13} aria-hidden="true" /> Study partners</span>
          <span className="ml-auto text-accent-light">One workspace.</span>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-gray-400">A glimpse of learning with ByteMeet</p>
    </div>
  );
}

export default function AboutPage() {
  return (
    <div id="bytemeet-about" className="min-h-screen overflow-x-clip bg-black text-white selection:bg-accent selection:text-white">
      <AboutMotion />
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:bg-bg-400 focus:px-4 focus:py-3">Skip to content</a>
      <header className="fixed inset-x-0 top-0 z-50 bg-black">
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
      </header>

      <main id="main-content" className="pt-[68px] sm:pt-[76px]">
        <section className="relative isolate mx-auto grid max-w-7xl items-center gap-14 px-5 pt-20 pb-16 sm:px-8 md:px-12 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:pt-28 lg:pb-24">
          <div aria-hidden="true" className="pointer-events-none absolute -top-20 -left-48 -z-10 h-96 w-96 rounded-full bg-accent/20 blur-[125px]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-28 bottom-0 -z-10 h-96 w-96 rounded-full bg-accent-secondary/15 blur-[125px]" />
          <div className="motion-safe:animate-slide-up">
            <Link href="/" className={`mb-6 inline-flex items-center gap-2 rounded text-xs text-gray-400 hover:text-white sm:hidden ${focusClass}`}><ArrowLeft size={14} aria-hidden="true" /> Back to home</Link>
            <p className="mb-5 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-accent-light uppercase"><span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" /> About ByteMeet</p>
            <h1 className="text-5xl leading-[1.08] tracking-tight sm:text-6xl xl:text-7xl">Learning is better <span className="text-accent">together.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-gray-300 sm:text-lg">ByteMeet brings your study group, AI tutor, live conversations and learning resources into one shared space. Less switching between apps. More time understanding what matters.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register" className={`inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-accent-dark ${focusClass}`}>Get Started Free <ArrowRight size={17} aria-hidden="true" /></Link>
              <ExploreFeaturesLink className={`inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-semibold transition-colors hover:bg-white/10 ${focusClass}`}>Explore features <ArrowDown size={16} aria-hidden="true" /></ExploreFeaturesLink>
            </div>
          </div>
          <div data-about-reveal data-about-delay="120"><WorkspacePreview /></div>
        </section>

        <section aria-labelledby="mission-heading" className="border-y border-white/10 bg-bg-500/60">
          <div className="mx-auto grid max-w-7xl gap-9 px-5 py-16 sm:px-8 md:px-12 lg:grid-cols-[0.85fr_1.15fr] lg:py-20">
            <div data-about-reveal>
              <p className="mb-4 text-xs font-semibold tracking-[0.2em] text-accent-light uppercase">Our purpose</p>
              <h2 id="mission-heading" className="text-3xl leading-tight tracking-tight sm:text-4xl md:text-5xl">Less fragmentation.<br /> <span className="text-accent">More connection.</span></h2>
            </div>
            <div data-about-reveal data-about-delay="100" className="space-y-4 text-base leading-8 text-gray-300">
              <p>Studying with friends often means jumping between messaging apps, video calls, scattered notes and a separate AI assistant. Every switch interrupts the discussion.</p>
              <p>ByteMeet is built around a simple idea: a subject should have its own place to learn. We bring the tools for collaboration and independent exploration into that place, so a question can become a conversation, an explanation or a shared resource.</p>
              <div className="flex flex-wrap gap-x-6 gap-y-3 pt-2 text-sm font-medium text-gray-200">
                {['Subject-first', 'Collaborative by design', 'AI-assisted learning'].map((item) => <span key={item} className="inline-flex items-center gap-2"><Check size={16} className="text-accent-light" aria-hidden="true" />{item}</span>)}
              </div>
            </div>
          </div>
        </section>

        <section id="features" tabIndex={-1} aria-labelledby="features-heading" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20 focus:outline-none sm:px-8 md:px-12 lg:py-24">
          <div data-about-reveal className="mx-auto mb-12 max-w-2xl text-center">
            <p className="mb-4 text-xs font-semibold tracking-[0.2em] text-accent-light uppercase">Everything in one place</p>
            <h2 id="features-heading" className="text-3xl tracking-tight sm:text-5xl">A workspace for the way <span className="text-accent">you learn.</span></h2>
            <p className="mt-4 leading-7 text-gray-400">From your first question to your next group discussion, your tools stay connected.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, description, color, background }, index) => (
              <article key={title} data-about-reveal data-about-delay={(index % 3) * 90} className="group rounded-2xl border border-white/10 bg-bg-500 p-6 transition-colors hover:border-accent/40 hover:bg-bg-400 sm:p-7">
                <div className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl ${color} ${background}`}><Icon size={24} strokeWidth={1.7} aria-hidden="true" /></div>
                <h3 className="text-xl tracking-tight">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-gray-400">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="steps-heading" className="border-y border-white/10 bg-bg-500/60">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:px-12 lg:py-20">
            <div data-about-reveal>
              <p className="mb-4 text-xs font-semibold tracking-[0.2em] text-accent-secondary-light uppercase">How it works</p>
              <h2 id="steps-heading" className="text-3xl tracking-tight sm:text-5xl">Your next study session,<br className="hidden sm:block" /> in three simple steps.</h2>
            </div>
            <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
              {steps.map(({ number, icon: Icon, title, description }, index) => (
                <li key={number} data-about-reveal data-about-delay={index * 90} className="relative border-t border-white/15 pt-6">
                  <div className="mb-4 flex items-center justify-between"><span className="text-3xl font-bold tracking-tight text-accent-light">{number}</span><Icon size={26} className="text-gray-400" aria-hidden="true" /></div>
                  <h3 className="text-xl">{title}</h3>
                  <p className="mt-3 max-w-sm text-sm leading-7 text-gray-400">{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="cta-heading" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 md:px-12 lg:py-24">
          <div data-about-reveal className="relative isolate overflow-hidden rounded-3xl border border-accent/25 bg-bg-500 px-6 py-14 text-center sm:px-12 sm:py-20">
            <div aria-hidden="true" className="absolute -top-32 left-1/2 -z-10 h-72 w-96 -translate-x-1/2 rounded-full bg-accent/20 blur-[95px]" />
            <div aria-hidden="true" className="absolute -right-20 -bottom-28 -z-10 h-64 w-64 rounded-full bg-accent-secondary/15 blur-[95px]" />
            <p className="mb-4 text-xs font-semibold tracking-[0.2em] text-accent-light uppercase">Make your next study session count</p>
            <h2 id="cta-heading" className="text-3xl tracking-tight sm:text-5xl">Good questions.<br /> <span className="text-accent">Better together.</span></h2>
            <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-gray-300 sm:text-base">Create your first study room, invite your friends and turn learning into something you do together.</p>
            <Link href="/register" className={`mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-sm font-bold transition-colors hover:bg-accent-dark ${focusClass}`}>Get Started Free <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 md:px-12">
          <div><Brand /><p className="mt-2 text-xs text-gray-400">Collaborative learning with friends.</p></div>
          <div className="flex flex-wrap gap-5 text-sm text-gray-400">
            <Link href="/" className={`rounded hover:text-white ${focusClass}`}>Home</Link>
            <Link href="/about" aria-current="page" className={`rounded text-accent-light ${focusClass}`}>About</Link>
            <Link href="/login" className={`rounded hover:text-white ${focusClass}`}>Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
