import React, { useEffect, useState } from 'react';
import { Power, ShieldCheck, ShieldOff } from 'lucide-react';

interface ElectricConnectButtonProps {
  isConnected: boolean;
  isConnecting: boolean;
  isSuspended?: boolean;
  onClick: () => void;
  isBlue: boolean;
  modeLabel?: string;
}

/**
 * Bouton VPN Vortex compact — Palette Vert + Bleu + Blanc :
 * - Compact et équilibré sur mobile et desktop.
 * - Déconnecté : anneaux vert émeraude & bleu océan au repos sur cœur blanc/profond.
 * - Connexion : rotation vortex rapide en dégradé bleu-vert.
 * - Connecté : vortex émeraude-bleu stabilisé avec bouclier blanc actif.
 */
export const ElectricConnectButton: React.FC<ElectricConnectButtonProps> = ({
  isConnected,
  isConnecting,
  isSuspended = false,
  onClick,
  isBlue,
  modeLabel = 'VLESS / VMess',
}) => {
  const [burstKey, setBurstKey] = useState(0);
  const [prevConnected, setPrevConnected] = useState(isConnected);

  useEffect(() => {
    if (isConnected && !prevConnected) {
      setBurstKey((k) => k + 1);
    }
    setPrevConnected(isConnected);
  }, [isConnected, prevConnected]);

  const primaryStroke = isSuspended
    ? '#EF4444'
    : isConnected
    ? '#10B981'
    : isConnecting
    ? '#0284C7'
    : '#0284C7';

  const secondaryStroke = isSuspended
    ? '#FCA5A5'
    : isConnected
    ? '#0EA5E9'
    : isConnecting
    ? '#10B981'
    : '#10B981';

  return (
    <div className="flex flex-col items-center justify-center w-full py-1">
      <button
        type="button"
        onClick={onClick}
        aria-label={
          isSuspended
            ? 'Accès VPN suspendu'
            : isConnected
            ? 'Déconnecter le VPN Orange'
            : isConnecting
            ? 'Connexion VPN en cours'
            : 'Connecter le VPN Orange'
        }
        className="group relative flex items-center justify-center w-[172px] h-[172px] sm:w-[186px] sm:h-[186px] rounded-full cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-[#072034] transition-transform duration-200 active:scale-[0.95]"
      >
        {/* Ambient Vortex Radial Glow (Vert + Bleu) */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 rounded-full pointer-events-none transition-all duration-500 ${
            isConnected
              ? 'opacity-100 scale-110 animate-electric-corona'
              : isConnecting
              ? 'opacity-90 scale-105'
              : 'opacity-50 group-hover:opacity-80'
          }`}
          style={{
            background: isSuspended
              ? 'radial-gradient(circle, rgba(239,68,68,0.28) 0%, rgba(239,68,68,0.08) 46%, transparent 72%)'
              : isConnected
              ? 'radial-gradient(circle, rgba(16,185,129,0.38) 0%, rgba(14,165,233,0.20) 48%, transparent 74%)'
              : isConnecting
              ? 'radial-gradient(circle, rgba(2,132,199,0.32) 0%, rgba(16,185,129,0.18) 48%, transparent 74%)'
              : isBlue
              ? 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(14,165,233,0.14) 50%, transparent 74%)'
              : 'radial-gradient(circle, rgba(2,132,199,0.16) 0%, rgba(16,185,129,0.12) 50%, transparent 74%)',
          }}
        />

        {/* Expanding Pulse Waves when Connected */}
        {isConnected && (
          <>
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-emerald-400/65 pointer-events-none animate-electric-wave"
            />
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full border border-sky-400/50 pointer-events-none animate-electric-wave-delay"
            />
          </>
        )}

        {/* Instant Connection Burst Shockwave */}
        {isConnected && burstKey > 0 && (
          <span
            key={burstKey}
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-emerald-300/85 pointer-events-none animate-transform-burst"
          />
        )}

        {/* Outer Vortex Precision Ring Assembly */}
        <svg
          viewBox="0 0 220 220"
          className={`absolute inset-0 w-full h-full pointer-events-none ${
            isConnecting
              ? 'animate-electric-spin-fast'
              : isConnected
              ? 'animate-electric-spin'
              : ''
          }`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="vortexArcMain" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={primaryStroke} stopOpacity="1" />
              <stop offset="55%" stopColor={secondaryStroke} stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.15" />
            </linearGradient>
            <linearGradient id="vortexArcSub" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={secondaryStroke} stopOpacity="0.9" />
              <stop offset="100%" stopColor={primaryStroke} stopOpacity="0.1" />
            </linearGradient>
          </defs>

          <circle
            cx="110"
            cy="110"
            r="99"
            fill="none"
            stroke={isBlue ? 'rgba(186,230,253,0.18)' : 'rgba(2,132,199,0.14)'}
            strokeWidth="1.4"
          />

          <circle
            cx="110"
            cy="110"
            r="99"
            fill="none"
            stroke="url(#vortexArcMain)"
            strokeWidth={isConnected || isConnecting ? '3.5' : '2.4'}
            strokeLinecap="round"
            strokeDasharray="150 165 110 190"
            opacity={isConnected || isConnecting ? 1 : 0.72}
          />

          {Array.from({ length: 20 }).map((_, i) => {
            const angle = (i * 18 * Math.PI) / 180;
            const r1 = i % 2 === 0 ? 89 : 91.5;
            const r2 = 94.5;
            const x1 = 110 + r1 * Math.cos(angle);
            const y1 = 110 + r1 * Math.sin(angle);
            const x2 = 110 + r2 * Math.cos(angle);
            const y2 = 110 + r2 * Math.sin(angle);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={
                  isConnected
                    ? 'rgba(16,185,129,0.65)'
                    : isBlue
                    ? 'rgba(125,211,252,0.34)'
                    : 'rgba(2,132,199,0.30)'
                }
                strokeWidth={i % 2 === 0 ? '1.8' : '1'}
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Counter-Rotating Inner Vortex Blades */}
        <svg
          viewBox="0 0 220 220"
          className={`absolute inset-0 w-full h-full pointer-events-none ${
            isConnected || isConnecting ? 'animate-electric-spin-reverse' : ''
          }`}
          aria-hidden="true"
        >
          <circle
            cx="110"
            cy="110"
            r="80"
            fill="none"
            stroke="url(#vortexArcSub)"
            strokeWidth={isConnected ? '2.6' : '1.8'}
            strokeLinecap="round"
            strokeDasharray="88 76 56 90"
            opacity={isConnected ? 0.92 : isConnecting ? 0.85 : 0.4}
          />
        </svg>

        {/* Compact Solid Tactile Vortex Core (Vert + Bleu + Blanc) */}
        <div
          className={`relative z-10 flex flex-col items-center justify-center w-[118px] h-[118px] sm:w-[128px] sm:h-[128px] rounded-full border transition-all duration-300 ${
            isSuspended
              ? 'bg-gradient-to-b from-red-500 to-red-700 border-red-200/70 text-white shadow-[0_12px_28px_rgba(239,68,68,0.38)]'
              : isConnected
              ? 'bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-600 border-white/60 text-white shadow-[0_14px_34px_rgba(16,185,129,0.42),inset_0_2px_6px_rgba(255,255,255,0.35)]'
              : isConnecting
              ? 'bg-gradient-to-br from-sky-500 via-cyan-500 to-emerald-500 border-white/60 text-white shadow-[0_14px_32px_rgba(2,132,199,0.38),inset_0_2px_6px_rgba(255,255,255,0.32)]'
              : isBlue
              ? 'bg-gradient-to-br from-[#0E3F6B] via-[#0B3256] to-[#073B3E] border-emerald-400/40 text-white shadow-[0_14px_30px_rgba(2,18,32,0.6),inset_0_1px_1px_rgba(255,255,255,0.18)] group-hover:border-emerald-300/70'
              : 'bg-gradient-to-br from-white via-[#F4FBFF] to-[#ECFDF5] border-sky-200/90 text-slate-900 shadow-[0_12px_28px_rgba(2,132,199,0.14),inset_0_2px_4px_rgba(255,255,255,0.95)] group-hover:border-emerald-400/70 group-hover:shadow-[0_14px_32px_rgba(16,185,129,0.20)]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-2 rounded-full border pointer-events-none ${
              isConnected || isConnecting || isSuspended
                ? 'border-white/25'
                : isBlue
                ? 'border-sky-300/20'
                : 'border-sky-200/70'
            }`}
          />

          <div className="relative flex items-center justify-center mb-1 transition-transform duration-200 group-hover:scale-105">
            {isSuspended ? (
              <ShieldOff size={34} strokeWidth={2.2} />
            ) : isConnected ? (
              <ShieldCheck size={36} strokeWidth={2.2} />
            ) : (
              <Power
                size={34}
                strokeWidth={2.3}
                className={
                  isConnecting
                    ? 'text-white'
                    : isBlue
                    ? 'text-emerald-300'
                    : 'text-sky-600'
                }
              />
            )}
          </div>

          <span
            className={`text-[10px] font-extrabold tracking-[0.12em] uppercase ${
              isConnected || isConnecting || isSuspended
                ? 'text-white'
                : isBlue
                ? 'text-white'
                : 'text-slate-800'
            }`}
          >
            {isSuspended
              ? 'Suspendu'
              : isConnected
              ? 'Protégé'
              : isConnecting
              ? 'Connexion'
              : 'Connecter'}
          </span>

          <span
            className={`mt-0.5 text-[8.5px] font-mono font-semibold ${
              isConnected || isConnecting || isSuspended
                ? 'text-white/85'
                : isBlue
                ? 'text-emerald-200/85'
                : 'text-emerald-600'
            }`}
          >
            {modeLabel}
          </span>
        </div>
      </button>
    </div>
  );
};
