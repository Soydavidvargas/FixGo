import { Droplet, House, Pause, Play, Wrench, Zap } from 'lucide-react';
import '@/styles/landing-motion.css';

const marks = [
  { name: 'home', Icon: House },
  { name: 'power', Icon: Zap },
  { name: 'water', Icon: Droplet },
  { name: 'repair', Icon: Wrench },
] as const;

export function LandingPageBackdrop({ paused }: { paused: boolean }) {
  return <div className="landing-page-backdrop" data-paused={paused} aria-hidden="true" />;
}

export function LandingBackdrop({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <>
      <div className="landing-backdrop" data-paused={paused} aria-hidden="true">
        <svg className="landing-diagram" viewBox="0 0 1200 500" preserveAspectRatio="none">
          <path d="M-25 118h155q22 0 22-22V63q0-22 22-22h294q49 0 49 49v72q0 32 32 32h106" />
          <path d="M-25 445h390q26 0 26-26v-17q0-26 26-26h125q36 0 36-36v-58q0-35 35-35h112" />
          <path d="M355 523v-37q0-19 19-19h542q22 0 22-22v-13q0-20 20-20h245" />
          <circle cx="152" cy="97" r="5" />
          <circle cx="517" cy="157" r="6" />
          <circle cx="391" cy="419" r="5" />
          <circle cx="578" cy="285" r="6" />
        </svg>
        {marks.map(({ name, Icon }) => (
          <span key={name} className={'landing-mark landing-mark-' + name}>
            <Icon size={22} strokeWidth={1.7} />
          </span>
        ))}
      </div>
      <button
        type="button"
        className="landing-pause"
        aria-label="Pausar animación del fondo"
        aria-pressed={paused}
        onClick={onToggle}
      >
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </>
  );
}
