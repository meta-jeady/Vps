import React, { useEffect, useState } from 'react';
import { Power, Zap } from 'lucide-react';
import shinobiNormalPng from '../assets/images/shinobi_full_normal.png';
import shinobiLegendPng from '../assets/images/shinobi_full_legend.png';
import roninNormalPng from '../assets/images/ronin_full_normal.png';
import roninLegendPng from '../assets/images/ronin_full_legend.png';

export type MangaCharacterId = 'shinobi' | 'ronin';

export interface MangaCharacterPreset {
  id: MangaCharacterId;
  label: string;
  normalImg: string;
  legendImg: string;
  powerTitle: string;
}

export const MANGA_CHARACTERS: MangaCharacterPreset[] = [
  {
    id: 'shinobi',
    label: 'Shinobi',
    normalImg: shinobiNormalPng,
    legendImg: shinobiLegendPng,
    powerTitle: 'Éveil Ultra Légendaire',
  },
  {
    id: 'ronin',
    label: 'Ronin',
    normalImg: roninNormalPng,
    legendImg: roninLegendPng,
    powerTitle: 'Aura Flamme Céleste',
  },
];

interface ElectricConnectButtonProps {
  isConnected: boolean;
  isConnecting: boolean;
  isSuspended?: boolean;
  onClick: () => void;
  isBlue: boolean;
  characterId: MangaCharacterId;
  onCharacterChange: (id: MangaCharacterId) => void;
}

const RISING_SPARKS = [
  { left: '16%', bottom: '18%', delay: '0s', dur: '1.7s', size: 4 },
  { left: '26%', bottom: '12%', delay: '0.45s', dur: '2.0s', size: 5 },
  { left: '38%', bottom: '16%', delay: '0.9s', dur: '1.6s', size: 3.5 },
  { left: '62%', bottom: '14%', delay: '0.2s', dur: '1.9s', size: 4.5 },
  { left: '74%', bottom: '20%', delay: '0.65s', dur: '1.55s', size: 5 },
  { left: '84%', bottom: '12%', delay: '1.05s', dur: '2.1s', size: 4 },
  { left: '22%', bottom: '34%', delay: '0.35s', dur: '1.8s', size: 3.5 },
  { left: '78%', bottom: '36%', delay: '0.8s', dur: '1.75s', size: 3.5 },
];

/**
 * Bouton de connexion VPN non circulaire : personnage manga corps entier.
 * - Déconnecté : calme, état normal.
 * - Connexion : montée de charge électrique le long du corps.
 * - Connecté : transformation ultra légendaire (cheveux argentés lumineux,
 *   yeux bleus électriques, corps enveloppé de flammes bleu-argent,
 *   éclairs haute tension et braises d'énergie montantes).
 */
export const ElectricConnectButton: React.FC<ElectricConnectButtonProps> = ({
  isConnected,
  isConnecting,
  isSuspended = false,
  onClick,
  isBlue,
  characterId,
  onCharacterChange,
}) => {
  const [burstKey, setBurstKey] = useState(0);
  const [prevConnected, setPrevConnected] = useState(isConnected);

  // Déclenche une onde lumineuse d'explosion à l'instant exact de la transformation
  useEffect(() => {
    if (isConnected && !prevConnected) {
      setBurstKey((k) => k + 1);
    }
    setPrevConnected(isConnected);
  }, [isConnected, prevConnected]);

  const activeChar =
    MANGA_CHARACTERS.find((c) => c.id === characterId) || MANGA_CHARACTERS[0];

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {/* Full-body non-circular legendary character stage */}
      <button
        type="button"
        onClick={onClick}
        aria-label={
          isConnected
            ? `Déconnecter le VPN (${activeChar.label} — ${activeChar.powerTitle})`
            : `Connecter le VPN (${activeChar.label})`
        }
        className="group relative flex flex-col items-center justify-end w-[268px] sm:w-[308px] h-[330px] sm:h-[364px] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 rounded-3xl transition-transform duration-200 active:scale-[0.97]"
      >
        {/* Brief Explosive Transformation Shockwave Flash when Connecting Completes */}
        {isConnected && burstKey > 0 && (
          <div
            key={burstKey}
            className="absolute inset-0 pointer-events-none z-30 animate-transform-burst"
            style={{
              background:
                'radial-gradient(ellipse 58% 68% at 50% 50%, rgba(224,242,254,0.92) 0%, rgba(56,189,248,0.52) 38%, rgba(14,165,233,0.0) 72%)',
            }}
          />
        )}

        {/* Ambient Towering Flame Aura Backdrop (NOT a circle) */}
        <div
          className={`absolute inset-x-2 top-0 bottom-4 pointer-events-none transition-opacity duration-500 ${
            isConnected
              ? 'opacity-100 animate-electric-corona'
              : isConnecting
              ? 'opacity-85'
              : 'opacity-40 group-hover:opacity-65'
          }`}
          style={{
            background: isSuspended
              ? 'radial-gradient(ellipse 54% 72% at 50% 56%, rgba(239,68,68,0.28) 0%, rgba(239,68,68,0.06) 52%, transparent 78%)'
              : isConnected
              ? isBlue
                ? 'radial-gradient(ellipse 68% 82% at 50% 50%, rgba(56,189,248,0.58) 0%, rgba(14,165,233,0.34) 36%, rgba(37,99,235,0.12) 60%, transparent 80%)'
                : 'radial-gradient(ellipse 64% 80% at 50% 50%, rgba(14,165,233,0.40) 0%, rgba(56,189,248,0.20) 42%, transparent 78%)'
              : isConnecting
              ? 'radial-gradient(ellipse 56% 72% at 50% 54%, rgba(56,189,248,0.32) 0%, rgba(255,121,0,0.14) 48%, transparent 76%)'
              : isBlue
              ? 'radial-gradient(ellipse 46% 60% at 50% 58%, rgba(96,165,250,0.14) 0%, transparent 72%)'
              : 'radial-gradient(ellipse 44% 58% at 50% 60%, rgba(15,23,42,0.06) 0%, transparent 70%)',
          }}
        />

        {/* Animated Rising Blue-White Cosmic Aura Flames (Connected State) */}
        {isConnected && (
          <svg
            viewBox="0 0 300 360"
            className="absolute inset-0 w-full h-full pointer-events-none z-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="legendFlameOuter" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#0284C7" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="legendFlameInner" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.58" />
                <stop offset="60%" stopColor="#BAE6FD" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
              </linearGradient>
              <filter id="flameSoftBlur" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
            </defs>

            {/* Outer Towering Aura Fire Plume */}
            <path
              className="animate-aura-flame"
              filter="url(#flameSoftBlur)"
              fill="url(#legendFlameOuter)"
              d="M 150 18 C 176 62, 208 68, 202 114 C 228 98, 248 136, 232 184 C 260 176, 258 242, 234 294 C 220 326, 80 326, 66 294 C 42 242, 40 176, 68 184 C 52 136, 72 98, 98 114 C 92 68, 124 62, 150 18 Z"
            />
            {/* Inner Incandescent Silver-Blue Core Flame */}
            <path
              className="animate-aura-flame-alt"
              filter="url(#flameSoftBlur)"
              fill="url(#legendFlameInner)"
              d="M 150 48 C 168 92, 190 96, 186 138 C 206 132, 220 176, 208 222 C 226 232, 220 282, 198 308 L 102 308 C 80 282, 74 232, 92 222 C 80 176, 94 132, 114 138 C 110 96, 132 92, 150 48 Z"
            />
          </svg>
        )}

        {/* Rising Cosmic Energy Embers & Sparks (Connected State) */}
        {isConnected && (
          <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden rounded-3xl" aria-hidden="true">
            {RISING_SPARKS.map((s, idx) => (
              <span
                key={idx}
                className="absolute rounded-full bg-sky-200 animate-aura-spark"
                style={{
                  left: s.left,
                  bottom: s.bottom,
                  width: s.size,
                  height: s.size,
                  animationDelay: s.delay,
                  animationDuration: s.dur,
                  boxShadow: '0 0 10px 2px rgba(56,189,248,0.85)',
                }}
              />
            ))}
          </div>
        )}

        {/* Foreground Crackling Electric Blue Lightning Bolts (Connected State) */}
        {isConnected && (
          <svg
            viewBox="0 0 300 360"
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            aria-hidden="true"
          >
            <defs>
              <filter id="legendBoltGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g className="animate-electric-flicker" filter="url(#legendBoltGlow)">
              <path
                d="M 48 300 L 66 258 L 44 238 L 74 196 L 44 164 L 78 118 L 62 76 L 94 34"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 48 300 L 66 258 L 44 238 L 74 196 L 44 164 L 78 118 L 62 76 L 94 34"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 248 298 L 228 256 L 252 232 L 222 188 L 254 152 L 220 104 L 238 68"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 248 298 L 228 256 L 252 232 L 222 188 L 254 152 L 220 104 L 238 68"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            <g className="animate-electric-flicker-alt" filter="url(#legendBoltGlow)">
              <path
                d="M 96 312 L 128 296 L 146 306 L 178 292 L 210 310"
                fill="none"
                stroke="#7DD3FC"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 196 34 L 218 62 L 204 78 L 232 114"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 44 238 L 20 220 L 28 202"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M 254 152 L 278 134 L 268 114"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          </svg>
        )}

        {/* Connecting State: Rising Electric Charge Arcs */}
        {isConnecting && !isConnected && (
          <svg
            viewBox="0 0 300 360"
            className="absolute inset-0 w-full h-full pointer-events-none z-20 animate-electric-flicker"
            aria-hidden="true"
          >
            <path
              d="M 70 308 L 82 254 L 62 222 L 88 164 L 74 114"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 230 308 L 218 258 L 238 220 L 212 162 L 226 112"
              fill="none"
              stroke="#FF7900"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}

        {/* Ground Contact Shadow / Expanding Shockwave Under Boots */}
        <div
          className={`absolute bottom-4 w-48 sm:w-56 h-5 rounded-[100%] pointer-events-none transition-all duration-500 ${
            isConnected
              ? 'bg-sky-400/55 blur-[7px] scale-115'
              : isConnecting
              ? 'bg-orange-500/35 blur-[6px]'
              : isBlue
              ? 'bg-black/55 blur-[7px]'
              : 'bg-slate-900/20 blur-[6px]'
          }`}
        />
        {isConnected && (
          <>
            <div className="absolute bottom-3 w-52 sm:w-60 h-8 rounded-[100%] border border-sky-300/80 pointer-events-none animate-electric-wave" />
            <div className="absolute bottom-3 w-52 sm:w-60 h-8 rounded-[100%] border border-cyan-100/60 pointer-events-none animate-electric-wave-delay" />
          </>
        )}

        {/* Full-Body Character Layers (Normal <-> Ultra Legendary Flaming Form) */}
        <div className="relative z-10 w-full h-full flex items-end justify-center pb-5">
          {/* State 1: Normal Calm Warrior */}
          <img
            src={activeChar.normalImg}
            alt={`${activeChar.label} — état normal`}
            referrerPolicy="no-referrer"
            className={`absolute bottom-4 h-[88%] w-auto max-w-full object-contain object-bottom pointer-events-none transition-all duration-500 ease-out ${
              isConnected
                ? 'opacity-0 scale-95 blur-[2px]'
                : 'opacity-100 scale-100 group-hover:scale-[1.03]'
            }`}
            style={{
              filter: isSuspended
                ? 'grayscale(0.55) drop-shadow(0 8px 18px rgba(239,68,68,0.28))'
                : isConnecting
                ? 'drop-shadow(0 0 20px rgba(56,189,248,0.52))'
                : isBlue
                ? 'drop-shadow(0 12px 22px rgba(2,6,23,0.65))'
                : 'drop-shadow(0 10px 18px rgba(15,23,42,0.16))',
            }}
          />

          {/* State 2: Ultra Legendary Transformation (Blue Electric Eyes + Flaming Body) */}
          <img
            src={activeChar.legendImg}
            alt={`${activeChar.label} — ${activeChar.powerTitle}`}
            referrerPolicy="no-referrer"
            className={`absolute bottom-3.5 h-[95%] w-auto max-w-full object-contain object-bottom pointer-events-none transition-all duration-500 ease-out ${
              isConnected
                ? 'opacity-100 scale-100 group-hover:scale-[1.03]'
                : 'opacity-0 scale-90'
            }`}
            style={{
              filter: isConnected
                ? isBlue
                  ? 'drop-shadow(0 0 28px rgba(14,165,233,0.92)) drop-shadow(0 0 12px rgba(224,242,254,0.72))'
                  : 'drop-shadow(0 0 18px rgba(14,165,233,0.62)) drop-shadow(0 10px 22px rgba(2,132,199,0.34))'
                : 'none',
            }}
          />
        </div>

        {/* Crisp Action Affordance Bar right below boots (not a circle) */}
        <span
          className={`relative z-30 -mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-extrabold tracking-wide shadow-md transition-all duration-300 whitespace-nowrap ${
            isSuspended
              ? 'bg-red-500 text-white'
              : isConnected
              ? 'bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-600 text-white shadow-[0_0_24px_rgba(56,189,248,0.72)]'
              : isConnecting
              ? 'bg-gradient-to-r from-sky-500 to-orange-500 text-white'
              : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white group-hover:brightness-105'
          }`}
        >
          {isConnected ? (
            <>
              <Zap size={13} strokeWidth={2.8} className="fill-white" />
              <span>ÉVEIL ACTIF · COUPER</span>
            </>
          ) : isConnecting ? (
            <span>TRANSFORMATION...</span>
          ) : isSuspended ? (
            <span>SUSPENDU</span>
          ) : (
            <>
              <Power size={13} strokeWidth={2.8} />
              <span>CONNECTER</span>
            </>
          )}
        </span>
      </button>

      {/* Compact Manga Character Switcher */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-700/60"
        role="group"
        aria-label="Choisir le personnage manga"
      >
        {MANGA_CHARACTERS.map((char) => {
          const active = char.id === activeChar.id;
          return (
            <button
              key={char.id}
              type="button"
              onClick={() => onCharacterChange(char.id)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 ${
                active
                  ? isConnected
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-white dark:bg-[#132C5B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <img
                src={isConnected ? char.legendImg : char.normalImg}
                alt=""
                aria-hidden="true"
                className="w-5 h-6 object-contain object-top shrink-0"
              />
              <span>{char.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
