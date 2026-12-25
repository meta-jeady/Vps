import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Shield,
  ShieldCheck,
  Power,
  Copy,
  Check,
  Clipboard,
  Terminal,
  Settings,
  Key,
  Trash2,
  RefreshCw,
  Info,
  ArrowUp,
  ArrowDown,
  Download,
  X,
  ExternalLink,
  Lock,
  Globe,
  Bell,
  User,
  AlertTriangle,
  Radio,
  Database,
  Calendar,
  Send,
  CheckCircle2,
  Activity,
  Sun,
  Moon,
  MessageCircle,
  Users,
  Zap,
  ChevronRight,
  Wifi,
  Smartphone,
  ArrowLeft,
  Share2,
  Server,
  Search,
  Droplet
} from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { VpsAdminPanel } from './components/VpsAdminPanel';
import { ElectricConnectButton } from './components/ElectricConnectButton';
import { SettingsModal, SPLIT_TUNNEL_APPS, VpnAdvancedSettings } from './components/SettingsModal';
import { DEFAULT_HOST_PLACEHOLDER, DEFAULT_VLESS_TEMPLATE, generateDeviceId, parseVlessUri } from './utils/vless';

export const APP_VERSION = '2.3.4';

// Custom Orange Shield Emblem
export const OrangeShield: React.FC<{ size?: number; isGlowing?: boolean; isConnected?: boolean; className?: string }> = ({
  size = 36,
  isGlowing = false,
  isConnected = false,
  className = ''
}) => {
  return (
    <div
      className={`relative flex items-center justify-center rounded-full transition-shadow duration-300 ${
        isConnected
          ? 'shadow-[0_0_28px_rgba(16,185,129,0.45)]'
          : isGlowing
          ? 'shadow-[0_0_24px_rgba(255,121,0,0.45)]'
          : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isConnected ? '#34D399' : '#FFA040'} />
            <stop offset="55%" stopColor={isConnected ? '#10B981' : '#FF7900'} />
            <stop offset="100%" stopColor={isConnected ? '#059669' : '#E05D00'} />
          </linearGradient>
          <linearGradient id="borderGrad" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor={isConnected ? '#A7F3D0' : '#FFD180'} />
            <stop offset="100%" stopColor={isConnected ? '#059669' : '#FF7900'} />
          </linearGradient>
        </defs>
        <path
          d="M50 6 L88 22 C88 62 50 88 50 94 C50 88 12 62 12 22 Z"
          fill="url(#shieldGrad)"
          stroke="url(#borderGrad)"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M35 50 L46 61 L67 39"
          stroke="white"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

// Web Audio sound synthesizer for alerts & chimes
const playChime = (type: 'alert' | 'success' | 'broadcast' = 'alert') => {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'broadcast') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24);
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } else if (type === 'alert') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // Audio playback blocked before user gesture
  }
};

// Shield SVG icon data URL for system notifications
const SHIELD_ICON_DATA_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath d='M50 6 L88 22 C88 62 50 88 50 94 C50 88 12 62 12 22 Z' fill='%23FF7900' stroke='%23FFD180' stroke-width='5'/%3E%3Cpath d='M35 50 L46 61 L67 39' fill='none' stroke='white' stroke-width='8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E";

// Native Browser System Notification Dispatcher
const sendSystemNotification = async (title: string, body: string) => {
  try {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      new Notification(title, { body, icon: SHIELD_ICON_DATA_URL });
    } else if (Notification.permission !== 'denied') {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        new Notification(title, { body, icon: SHIELD_ICON_DATA_URL });
      }
    }
  } catch (e) {
    console.error('System notification error:', e);
  }
};

interface VpnConfig {
  raw: string;
  protocol: string;
  name: string;
  server: string;
  port: string;
  host: string;
  sni?: string;
  path: string;
  uuid: string;
  security?: string;
  transport?: string;
  encryption?: string;
  isLocked?: boolean;
  expireDate?: string | null;
  quotaBytes?: number | null;
}

interface AppNotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'consumption' | 'expiry' | 'broadcast' | 'system';
  isRead?: boolean;
}

interface UpdateManifest {
  currentVersion: string;
  minVersion: string;
  releaseDate: string;
  releaseNotes: string;
  downloadUrl: string;
  forceUpdate?: boolean;
}

interface BroadcastPayload {
  id: string;
  timestamp: string;
  priority?: string;
  title: string;
  message: string;
  actionLabel?: string;
  actionUrl?: string;
}

type NavTab = 'panel' | 'dashboard' | 'generator' | 'logs' | 'broadcast' | 'hotspot';

// Official Round Orange VPN Logo (uses cropped assets/logo_round.png with crisp fallback)
const RoundAppLogo: React.FC<{
  size?: number;
  className?: string;
  isConnected?: boolean;
}> = ({ size = 152, className = '', isConnected = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`rounded-full flex items-center justify-center bg-gradient-to-br from-[#FFA040] via-[#FF7900] to-[#E05D00] ${className}`}
        style={{ width: size, height: size }}
      >
        <OrangeShield size={Math.round(size * 0.56)} isConnected={isConnected} />
      </div>
    );
  }

  return (
    <img
      src="/logo_round.png"
      alt="Orange VPN"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`rounded-full object-cover select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

// Format speed cleanly in KB/s or MB/s
const formatSpeed = (kbps: number): string => {
  if (kbps >= 1024) return `${(kbps / 1024).toFixed(2)} MB/s`;
  return `${kbps.toFixed(kbps >= 100 ? 0 : 1)} KB/s`;
};

// Real-Time Precision Fine-Line Telemetry Chart (60s live, Vert + Bleu + Blanc)
const TrafficChart: React.FC<{
  uploadSeries: number[];
  downloadSeries: number[];
  uploadSpeed: number;
  downloadSpeed: number;
  isConnected: boolean;
  isBlue: boolean;
}> = ({ uploadSeries, downloadSeries, uploadSpeed, downloadSpeed, isConnected, isBlue }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [seriesView, setSeriesView] = useState<'both' | 'down' | 'up'>('both');

  const width = 760;
  const height = 224;
  const padLeft = 56;
  const padRight = 56;
  const padTop = 20;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const count = Math.max(2, downloadSeries.length);
  const activeValues =
    seriesView === 'down'
      ? downloadSeries
      : seriesView === 'up'
      ? uploadSeries
      : [...downloadSeries, ...uploadSeries];

  const peakRaw = Math.max(...activeValues, 0);
  const peakDown = Math.max(...downloadSeries, 0);
  const peakUp = Math.max(...uploadSeries, 0);
  const peakDownIdx = downloadSeries.length > 0 ? downloadSeries.indexOf(peakDown) : -1;

  const nonZeroDown = downloadSeries.filter((v) => v > 0);
  const avgDown =
    nonZeroDown.length > 0
      ? nonZeroDown.reduce((a, b) => a + b, 0) / nonZeroDown.length
      : 0;
  const avgUp =
    uploadSeries.filter((v) => v > 0).length > 0
      ? uploadSeries.filter((v) => v > 0).reduce((a, b) => a + b, 0) /
        uploadSeries.filter((v) => v > 0).length
      : 0;

  // Clean adaptive Y-axis ceiling
  const rawMax = Math.max(40, peakRaw * 1.18);
  const maxVal =
    rawMax <= 60
      ? 60
      : rawMax <= 120
      ? 120
      : rawMax <= 250
      ? 250
      : rawMax <= 500
      ? 500
      : rawMax <= 1024
      ? Math.ceil(rawMax / 160) * 160
      : rawMax <= 4096
      ? Math.ceil(rawMax / 512) * 512
      : Math.ceil(rawMax / 1024) * 1024;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const xFor = (idx: number) => padLeft + (idx / (count - 1)) * plotW;
  const yFor = (val: number) => padTop + plotH - Math.min(1, Math.max(0, val / maxVal)) * plotH;

  // Crisp monotone-safe Catmull-Rom / quadratic-midpoint spline (zero overshoot below 0)
  const buildFineCurve = (series: number[]) => {
    const pts = series.map((val, idx) => ({ x: xFor(idx), y: yFor(val) }));
    if (pts.length < 2) {
      return { line: '', area: '', last: { x: padLeft, y: padTop + plotH }, pts };
    }
    let line = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      line += ` Q ${pts[i].x.toFixed(2)} ${pts[i].y.toFixed(2)}, ${midX.toFixed(2)} ${midY.toFixed(2)}`;
    }
    const last = pts[pts.length - 1];
    line += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
    const baseY = padTop + plotH;
    const area = `${line} L ${last.x.toFixed(2)} ${baseY.toFixed(2)} L ${pts[0].x.toFixed(2)} ${baseY.toFixed(2)} Z`;
    return { line, area, last, pts };
  };

  const downCurve = buildFineCurve(downloadSeries);
  const upCurve = buildFineCurve(uploadSeries);

  const gridStroke = isBlue ? 'rgba(110, 210, 224, 0.14)' : 'rgba(14, 116, 144, 0.14)';
  const axisStroke = isBlue ? 'rgba(147, 211, 216, 0.24)' : 'rgba(14, 116, 144, 0.24)';
  const labelFill = isBlue ? '#93D3D8' : '#4E6E82';
  const showDown = seriesView === 'both' || seriesView === 'down';
  const showUp = seriesView === 'both' || seriesView === 'up';

  const updatePointerIndex = (clientX: number, rect: DOMRect) => {
    const relX = ((clientX - rect.left) / rect.width) * width;
    const ratio = (relX - padLeft) / plotW;
    if (ratio < 0 || ratio > 1) {
      setHoverIdx(null);
      return;
    }
    const idx = Math.round(ratio * (count - 1));
    setHoverIdx(Math.max(0, Math.min(count - 1, idx)));
  };

  const formatAxisVal = (val: number) =>
    val === 0 ? '0' : val >= 1024 ? `${(val / 1024).toFixed(1)}M` : `${Math.round(val)}K`;

  const formatCompactBadge = (val: number) =>
    val >= 1024 ? `${(val / 1024).toFixed(1)}M` : `${val >= 10 ? Math.round(val) : val.toFixed(1)}K`;

  const liveTrackVal = seriesView === 'up' ? uploadSpeed : downloadSpeed;
  const liveTrackY = yFor(liveTrackVal);
  const liveTrackColor = seriesView === 'up' ? '#0EA5E9' : '#10B981';

  const refAvg = seriesView === 'up' ? avgUp : avgDown;
  const refAvgColor = seriesView === 'up' ? '#0EA5E9' : '#10B981';
  const showAvgLine = refAvg > 2 && (showDown || showUp);

  return (
    <div className="space-y-3">
      {/* Header Strip: Title + Live Status + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-gradient-to-br from-emerald-500/15 to-sky-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
            <Activity size={15} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Télémétrie de connexion
              </h2>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                  isConnected
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400/60'
                  }`}
                />
                {isConnected ? 'Live' : 'Veille'}
              </span>
            </div>
          </div>
        </div>

        {/* Minimal Series Switcher (Tout / Download / Upload) */}
        <div className="inline-flex items-center rounded-xl p-0.5 bg-sky-50/90 dark:bg-[#061A29] border border-sky-200/70 dark:border-cyan-800/50 text-[11px] font-semibold">
          {(
            [
              { id: 'both', label: 'Tout' },
              { id: 'down', label: '↓ Download' },
              { id: 'up', label: '↑ Upload' },
            ] as const
          ).map((tab) => {
            const active = seriesView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSeriesView(tab.id)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  active
                    ? tab.id === 'up'
                      ? 'bg-sky-600 text-white shadow-sm'
                      : tab.id === 'down'
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'bg-white dark:bg-[#0F3A52] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Live Values Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums px-0.5">
        <div className="flex flex-wrap items-center gap-4">
          {showDown && (
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
              <span className="w-3.5 h-[2px] rounded-full bg-emerald-500" />
              <span>Download ↓ {formatSpeed(downloadSpeed)}</span>
            </span>
          )}
          {showUp && (
            <span className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-bold">
              <span className="w-3.5 h-[2px] rounded-full bg-sky-500" />
              <span>Upload ↑ {formatSpeed(uploadSpeed)}</span>
            </span>
          )}
        </div>
        <span className="text-[10px] text-slate-400 dark:text-slate-400">
          Fenêtre {count}s · Éch. auto
        </span>
      </div>

      {/* Precision Fine-Line Chart Canvas */}
      <div
        className={`relative rounded-2xl border p-2 sm:p-2.5 overflow-hidden ${
          isBlue
            ? 'bg-gradient-to-b from-[#061A29] to-[#082235] border-cyan-800/50'
            : 'bg-gradient-to-b from-white via-[#F6FCFE] to-[#EFF9FB] border-sky-200/80'
        }`}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 sm:h-56 select-none touch-none"
          role="img"
          aria-label="Graphique fin en direct des débits de téléchargement et d'envoi"
          onMouseMove={(e) => updatePointerIndex(e.clientX, e.currentTarget.getBoundingClientRect())}
          onMouseLeave={() => setHoverIdx(null)}
          onTouchStart={(e) => {
            if (e.touches[0]) {
              updatePointerIndex(e.touches[0].clientX, e.currentTarget.getBoundingClientRect());
            }
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) {
              updatePointerIndex(e.touches[0].clientX, e.currentTarget.getBoundingClientRect());
            }
          }}
          onTouchEnd={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="fineDownFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity={isBlue ? '0.26' : '0.20'} />
              <stop offset="55%" stopColor="#10B981" stopOpacity={isBlue ? '0.08' : '0.06'} />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.00" />
            </linearGradient>
            <linearGradient id="fineUpFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity={isBlue ? '0.22' : '0.16'} />
              <stop offset="60%" stopColor="#0EA5E9" stopOpacity={isBlue ? '0.06' : '0.04'} />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.00" />
            </linearGradient>
            <linearGradient id="fineDownStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="fineUpStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Horizontal Hairline Grid + Y-Axis Labels */}
          {yTicks.map((t) => {
            const val = maxVal * t;
            const y = yFor(val);
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={t === 0 ? axisStroke : gridStroke}
                  strokeWidth={t === 0 ? '0.9' : '0.65'}
                  strokeDasharray={t === 0 ? undefined : '2.5 4'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                  fill={labelFill}
                >
                  {formatAxisVal(val)}
                </text>
              </g>
            );
          })}

          {/* Vertical Fine Sub-Grid Lines (every 15s) */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const x = padLeft + plotW * t;
            return (
              <line
                key={`v-${t}`}
                x1={x}
                y1={padTop}
                x2={x}
                y2={padTop + plotH}
                stroke={gridStroke}
                strokeWidth="0.6"
                strokeDasharray="1.5 4.5"
              />
            );
          })}

          {/* Subtle Average Dashed Reference Line */}
          {showAvgLine && (
            <g>
              <line
                x1={padLeft}
                y1={yFor(refAvg)}
                x2={width - padRight}
                y2={yFor(refAvg)}
                stroke={refAvgColor}
                strokeOpacity="0.42"
                strokeWidth="0.8"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft + 4}
                y={Math.max(padTop + 9, yFor(refAvg) - 4)}
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
                fill={refAvgColor}
                fillOpacity="0.85"
              >
                moy {formatCompactBadge(refAvg)}
              </text>
            </g>
          )}

          {/* Upload Fine Area & Crisp Line (Ocean Blue) */}
          {showUp && upCurve.line && (
            <g>
              <path d={upCurve.area} fill="url(#fineUpFill)" />
              <path
                d={upCurve.line}
                fill="none"
                stroke="url(#fineUpStroke)"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Download Fine Area & Crisp Line (Emerald Green) */}
          {showDown && downCurve.line && (
            <g>
              <path d={downCurve.area} fill="url(#fineDownFill)" />
              <path
                d={downCurve.line}
                fill="none"
                stroke="url(#fineDownStroke)"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Subtle Peak Download Dot */}
          {showDown && peakDown > 5 && peakDownIdx >= 0 && downCurve.pts[peakDownIdx] && (
            <g>
              <circle
                cx={downCurve.pts[peakDownIdx].x}
                cy={downCurve.pts[peakDownIdx].y}
                r="2.4"
                fill="#10B981"
                stroke={isBlue ? '#061A29' : '#ffffff'}
                strokeWidth="1.1"
              />
            </g>
          )}

          {/* Right-edge Live Tracking Guide & Value Badge */}
          {isConnected && (
            <g>
              <line
                x1={padLeft}
                y1={liveTrackY}
                x2={width - padRight + 2}
                y2={liveTrackY}
                stroke={liveTrackColor}
                strokeOpacity="0.32"
                strokeWidth="0.7"
                strokeDasharray="2 3"
              />
              <rect
                x={width - padRight + 4}
                y={Math.max(padTop - 7, Math.min(padTop + plotH - 9, liveTrackY - 8.5))}
                width="48"
                height="17"
                rx="4.5"
                fill={liveTrackColor}
              />
              <text
                x={width - padRight + 28}
                y={Math.max(padTop + 5, Math.min(padTop + plotH + 3, liveTrackY + 3.2))}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                fill="#FFFFFF"
              >
                {formatCompactBadge(liveTrackVal)}
              </text>
            </g>
          )}

          {/* Live Pulsing Endpoint Dots */}
          {isConnected && showUp && (
            <g>
              <circle cx={upCurve.last.x} cy={upCurve.last.y} r="6.5" fill="#0EA5E9" fillOpacity="0.20" />
              <circle cx={upCurve.last.x} cy={upCurve.last.y} r="2.8" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="1.3" />
            </g>
          )}
          {isConnected && showDown && (
            <g>
              <circle cx={downCurve.last.x} cy={downCurve.last.y} r="7.5" fill="#10B981" fillOpacity="0.24" />
              <circle cx={downCurve.last.x} cy={downCurve.last.y} r="3.2" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {/* Hover / Touch Crosshair */}
          {hoverIdx !== null && (
            <g>
              <line
                x1={xFor(hoverIdx)}
                y1={padTop}
                x2={xFor(hoverIdx)}
                y2={padTop + plotH}
                stroke={isBlue ? '#38BDF8' : '#0284C7'}
                strokeOpacity="0.7"
                strokeWidth="0.9"
                strokeDasharray="2.5 2.5"
              />
              {showDown && (
                <circle
                  cx={xFor(hoverIdx)}
                  cy={yFor(downloadSeries[hoverIdx] || 0)}
                  r="3.4"
                  fill="#10B981"
                  stroke="#FFFFFF"
                  strokeWidth="1.4"
                />
              )}
              {showUp && (
                <circle
                  cx={xFor(hoverIdx)}
                  cy={yFor(uploadSeries[hoverIdx] || 0)}
                  r="3.0"
                  fill="#0EA5E9"
                  stroke="#FFFFFF"
                  strokeWidth="1.3"
                />
              )}
            </g>
          )}

          {/* X-Axis Timestamps */}
          {[
            { frac: 0, label: `-${count - 1}s` },
            { frac: 0.25, label: `-${Math.round((count - 1) * 0.75)}s` },
            { frac: 0.5, label: `-${Math.round((count - 1) * 0.5)}s` },
            { frac: 0.75, label: `-${Math.round((count - 1) * 0.25)}s` },
            { frac: 1, label: 'Live' },
          ].map((tick) => (
            <text
              key={tick.label}
              x={padLeft + plotW * tick.frac}
              y={height - 8}
              textAnchor={tick.frac === 0 ? 'start' : tick.frac === 1 ? 'end' : 'middle'}
              fontSize="9.5"
              fontFamily="JetBrains Mono, monospace"
              fill={tick.frac === 1 && isConnected ? '#10B981' : labelFill}
              fontWeight={tick.frac === 1 && isConnected ? '700' : '400'}
            >
              {tick.label}
            </text>
          ))}
        </svg>

        {/* Smart Positioned Hover Tooltip */}
        {hoverIdx !== null && (
          <div
            className={`pointer-events-none absolute top-3 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#0A273D]/95 border border-sky-200 dark:border-cyan-700/60 shadow-lg text-[10.5px] font-mono tabular-nums space-y-0.5 backdrop-blur-sm ${
              hoverIdx > count * 0.62 ? 'left-3' : 'right-14'
            }`}
          >
            <div className="text-[9.5px] text-slate-400 dark:text-cyan-200/70">
              il y a {count - 1 - hoverIdx}s
            </div>
            {showDown && (
              <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                ↓ {formatSpeed(downloadSeries[hoverIdx] || 0)}
              </div>
            )}
            {showUp && (
              <div className="text-sky-600 dark:text-sky-400 font-bold">
                ↑ {formatSpeed(uploadSeries[hoverIdx] || 0)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Compact Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
        <div className="rounded-xl bg-sky-50/60 dark:bg-[#061A29] border border-sky-200/60 dark:border-cyan-800/40 px-3 py-2">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Download live</div>
          <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {formatSpeed(downloadSpeed)}
          </div>
        </div>
        <div className="rounded-xl bg-sky-50/60 dark:bg-[#061A29] border border-sky-200/60 dark:border-cyan-800/40 px-3 py-2">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Pic Download</div>
          <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {formatSpeed(peakDown)}
          </div>
        </div>
        <div className="rounded-xl bg-sky-50/60 dark:bg-[#061A29] border border-sky-200/60 dark:border-cyan-800/40 px-3 py-2">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Moyenne ↓</div>
          <div className="font-mono font-bold text-slate-800 dark:text-white">
            {formatSpeed(avgDown)}
          </div>
        </div>
        <div className="rounded-xl bg-sky-50/60 dark:bg-[#061A29] border border-sky-200/60 dark:border-cyan-800/40 px-3 py-2">
          <div className="text-[10px] text-slate-500 dark:text-slate-400">Pic Upload</div>
          <div className="font-mono font-bold text-sky-600 dark:text-sky-400">
            {formatSpeed(peakUp)}
          </div>
        </div>
      </div>
    </div>
  );
};

// Pure Circular Consumption Gauge (replaces the horizontal progress bar)
const CircularQuotaRing: React.FC<{
  percentage: number;
  usedLabel: string;
  subLabel: string;
  size?: number;
  strokeWidth?: number;
}> = ({ percentage, usedLabel, subLabel, size = 148, strokeWidth = 9 }) => {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped > 85 ? '#EF4444' : clamped > 60 ? '#F59E0B' : '#FF7900';

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Consommation du forfait"
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200/80 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="font-mono text-base font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
          {usedLabel}
        </span>
        <span
          className={`text-[11px] font-semibold mt-0.5 tabular-nums ${
            clamped > 85
              ? 'text-red-500'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {subLabel}
        </span>
      </div>
    </div>
  );
};

const safeStorageGet = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeStorageSet = (key: string, value: string): void => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore restricted/quota storage environments so UI never crashes
  }
};

export default function App() {
  // Theme State: ONLY Thème Blanc ('white') and Thème Bleu ('blue')
  const [themeMode, setThemeMode] = useState<'white' | 'blue'>(() => {
    const saved = safeStorageGet('orange_theme_mode');
    return saved === 'blue' ? 'blue' : 'white';
  });
  const isBlue = themeMode === 'blue';

  // Vortex Advanced Settings & Split Tunneling (persisted locally)
  const [advancedSettings, setAdvancedSettings] = useState<VpnAdvancedSettings>(() => {
    const raw = safeStorageGet('orange_vpn_settings');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            killSwitch: Boolean(parsed.killSwitch ?? true),
            autoReconnect: Boolean(parsed.autoReconnect ?? true),
            liveSpeedNotif: Boolean(parsed.liveSpeedNotif ?? true),
            quotaAlerts200Mb: Boolean(parsed.quotaAlerts200Mb ?? true),
            dnsServer: ['1.1.1.1', '8.8.8.8', '9.9.9.9'].includes(parsed.dnsServer)
              ? parsed.dnsServer
              : '1.1.1.1',
            mtu: [1400, 1420, 1500].includes(parsed.mtu) ? parsed.mtu : 1420,
            splitTunnelMode: parsed.splitTunnelMode === 'only' ? 'only' : 'bypass',
            excludedApps: Array.isArray(parsed.excludedApps)
              ? parsed.excludedApps.filter((x: unknown): x is string => typeof x === 'string')
              : [],
          };
        }
      } catch {
        // Fallback defaults
      }
    }
    return {
      killSwitch: true,
      autoReconnect: true,
      liveSpeedNotif: true,
      quotaAlerts200Mb: true,
      dnsServer: '1.1.1.1',
      mtu: 1420,
      splitTunnelMode: 'bypass',
      excludedApps: [],
    };
  });

  const updateAdvancedSettings = (patch: Partial<VpnAdvancedSettings>) => {
    setAdvancedSettings((prev) => {
      const next = { ...prev, ...patch };
      safeStorageSet('orange_vpn_settings', JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isBlue);
    document.documentElement.classList.toggle('theme-blue', isBlue);
    safeStorageSet('orange_theme_mode', themeMode);
  }, [themeMode, isBlue]);

  // Active Navigation Tab (Default to the redesigned Premium Client VPN interface)
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  // Firebase Auth State (for Admin VPS Panel)
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [panelSyncStatus, setPanelSyncStatus] = useState<'waiting' | 'active' | 'suspended'>('waiting');

  // User Profile State (Mandatory requirement on Client View)
  const [userName, setUserName] = useState<string>('');
  const [nameInput, setNameInput] = useState<string>('');
  const [nameError, setNameError] = useState<string>('');
  const [showMandatoryNameModal, setShowMandatoryNameModal] = useState<boolean>(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(false);

  // Subscription & Expiration
  const [expiryDate, setExpiryDate] = useState<string>(() => {
    const saved = safeStorageGet('orange_expiry_date');
    if (saved && !Number.isNaN(new Date(saved).getTime())) return saved;
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [totalQuotaGb, setTotalQuotaGb] = useState<number>(() => {
    const saved = safeStorageGet('orange_total_quota_gb');
    const parsed = saved ? parseFloat(saved) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 5.0;
  });

  // VPN State
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusText, setStatusText] = useState<'Déconnecté' | 'Connexion...' | 'Protégé'>('Déconnecté');
  const [mode, setMode] = useState<string>('VLESS / VMess');
  const [config, setConfig] = useState<VpnConfig | null>(null);
  const [pingLatency, setPingLatency] = useState<number | null>(null);
  const [isPinging, setIsPinging] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);

  // Telemetry & Data Consumption Tracking
  const [uploadSpeed, setUploadSpeed] = useState<number>(0);
  const [downloadSpeed, setDownloadSpeed] = useState<number>(0);
  const [uploadSeries, setUploadSeries] = useState<number[]>(Array(60).fill(0));
  const [downloadSeries, setDownloadSeries] = useState<number[]>(Array(60).fill(0));
  const lastDownSpeedRef = useRef<number>(185);
  const lastUpSpeedRef = useRef<number>(48);
  const [totalTrafficBytes, setTotalTrafficBytes] = useState<number>(() => {
    const saved = safeStorageGet('orange_traffic_bytes');
    const parsed = saved ? parseInt(saved, 10) : NaN;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 45 * 1024 * 1024;
  });

  const [lastMilestone200Mb, setLastMilestone200Mb] = useState<number>(() => {
    const saved = safeStorageGet('orange_last_milestone_200mb');
    const parsed = saved ? parseInt(saved, 10) : NaN;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });

  // Real-time consumption sync refs (avoid unnecessary Firestore writes & stale closures)
  const panelSyncStatusRef = useRef<'waiting' | 'active' | 'suspended'>('waiting');
  const totalTrafficBytesRef = useRef<number>(totalTrafficBytes);
  const lastSyncedBytesRef = useRef<number>(0);
  const lastSyncAtRef = useRef<number>(0);
  const isSyncingUsageRef = useRef<boolean>(false);

  useEffect(() => {
    panelSyncStatusRef.current = panelSyncStatus;
  }, [panelSyncStatus]);

  useEffect(() => {
    totalTrafficBytesRef.current = totalTrafficBytes;
  }, [totalTrafficBytes]);

  // Modals State
  const [consumptionAlertData, setConsumptionAlertData] = useState<{
    consumedMb: number;
    remainingGb: string;
    remainingMb: string;
  } | null>(null);

  const [expiryAlertData, setExpiryAlertData] = useState<{
    daysRemaining: number;
    expiryDateFormatted: string;
  } | null>(null);

  const [availableUpdate, setAvailableUpdate] = useState<UpdateManifest | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState<boolean>(false);

  const [activeBroadcast, setActiveBroadcast] = useState<BroadcastPayload | null>(null);
  const [showBroadcastModal, setShowBroadcastModal] = useState<boolean>(false);

  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  const [showNotificationDrawer, setShowNotificationDrawer] = useState<boolean>(false);

  // Persistent Installation ID
  const [installationId] = useState<string>(() => {
    const saved = safeStorageGet('orange_installation_id');
    if (saved) return saved;
    const id = generateDeviceId();
    safeStorageSet('orange_installation_id', id);
    return id;
  });
  const [copiedId, setCopiedId] = useState(false);

  // Logs
  const [logs, setLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString()}] Orange VPN v${APP_VERSION} initialisé`,
    `[${new Date().toLocaleTimeString()}] Moteur Xray Core v1.2.0 prêt (@kcorp-tech)`,
  ]);
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'alerts' | 'tunnel'>('all');
  const [logSearch, setLogSearch] = useState<string>('');
  const [copiedLogs, setCopiedLogs] = useState<boolean>(false);

  // Other Modals & Input
  const [showSettings, setShowSettings] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [manualInputText, setManualInputText] = useState('');
  const [snackMessage, setSnackMessage] = useState<string | null>(null);

  // AES Key Generator State
  const [genName, setGenName] = useState('Orange Cameroun VIP');
  const [genClientIds, setGenClientIds] = useState(installationId);
  const [genLock, setGenLock] = useState(true);
  const [genHasExpire, setGenHasExpire] = useState(false);
  const [genExpireDate, setGenExpireDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [genHasQuota, setGenHasQuota] = useState(false);
  const [genQuotaVal, setGenQuotaVal] = useState('5');
  const [genQuotaUnit, setGenQuotaUnit] = useState<'GB' | 'MB'>('GB');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copiedGenLink, setCopiedGenLink] = useState(false);

  // Broadcast Simulator State
  const [adminSimTitle, setAdminSimTitle] = useState('Orange VPN • Maintenance Réseau');
  const [adminSimMessage, setAdminSimMessage] = useState(
    'Mise à niveau des nœuds VIP prévue ce soir à 00h00. Aucune coupure sur les tunnels chiffrés.'
  );

  // Hotspot VPN Sharing State
  const [hotspotEnabled, setHotspotEnabled] = useState<boolean>(() => {
    return safeStorageGet('orange_hotspot_enabled') === 'true';
  });
  const [hotspotIp, setHotspotIp] = useState<string>(() => {
    return safeStorageGet('orange_hotspot_ip') || '192.168.43.1';
  });
  const [hotspotPort, setHotspotPort] = useState<string>(() => {
    return safeStorageGet('orange_hotspot_port') || '8080';
  });
  const [hotspotProtocol, setHotspotProtocol] = useState<'HTTP' | 'SOCKS5'>(() => {
    const saved = safeStorageGet('orange_hotspot_proto');
    return saved === 'SOCKS5' ? 'SOCKS5' : 'HTTP';
  });
  const [hotspotRelayedBytes, setHotspotRelayedBytes] = useState<number>(() => {
    const saved = safeStorageGet('orange_hotspot_bytes');
    const parsed = saved ? parseInt(saved, 10) : NaN;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  });
  const [copiedHotspotField, setCopiedHotspotField] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSnackMessage(msg);
    setTimeout(() => {
      setSnackMessage((curr) => (curr === msg ? null : curr));
    }, 3800);
  };

  const addLog = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [`[${time}] ${msg}`, ...prev.slice(0, 80)]);
  };

  const pushNotification = (item: Omit<AppNotificationItem, 'id' | 'timestamp'>) => {
    const newItem: AppNotificationItem = {
      ...item,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRead: false,
    };
    setNotifications((prev) => [newItem, ...prev.slice(0, 25)]);
  };

  // 0. Firebase Auth listener (with safety timeout so UI never stays stuck waiting on slow networks)
  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      setAuthReady(true);
    }, 4000);
    const unsub = onAuthStateChanged(
      auth,
      (u) => {
        clearTimeout(fallbackTimer);
        setFirebaseUser(u);
        setAuthReady(true);
      },
      () => {
        clearTimeout(fallbackTimer);
        setAuthReady(true);
      }
    );
    return () => {
      clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  // 1. Initial Load: User Name & Saved Config
  useEffect(() => {
    const savedName = safeStorageGet('orange_user_name');
    if (savedName && savedName.trim() !== '') {
      setUserName(savedName);
    }

    const savedConfig = safeStorageGet('orange_saved_config');
    if (savedConfig) {
      try {
        const parsed = JSON.parse(savedConfig);
        if (parsed && typeof parsed === 'object') {
          setConfig(parsed);
        }
      } catch {
        // Ignore malformed local storage
      }
    }

    if ('Notification' in window && Notification.permission === 'default') {
      const timer = setTimeout(() => {
        Notification.requestPermission().catch(() => {});
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, []);

  // User can customize their profile name in Settings anytime without blocking initial render

  // 2. Daily Expiration Check
  useEffect(() => {
    if (!userName) return;

    const checkDailyExpiration = () => {
      const todayStr = new Date().toISOString().split('T')[0];
      const lastCheckDay = localStorage.getItem('orange_last_expiry_alert_day');

      const expiry = new Date(expiryDate);
      const now = new Date();
      const diffTime = expiry.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (lastCheckDay !== todayStr) {
        localStorage.setItem('orange_last_expiry_alert_day', todayStr);

        let expiryMsg = '';
        if (diffDays <= 0) {
          expiryMsg = `Cher ${userName}, votre forfait Orange VPN a expiré. Veuillez souscrire à nouveau pour continuer à profiter du service.`;
        } else if (diffDays <= 3) {
          expiryMsg = `Cher ${userName}, votre forfait Orange VPN expire dans ${diffDays} jour(s) (${expiry.toLocaleDateString('fr-FR')}). Pensez à renouveler votre abonnement.`;
        } else {
          expiryMsg = `Cher ${userName}, votre forfait Orange VPN expire le ${expiry.toLocaleDateString('fr-FR')} (dans ${diffDays} jours). Pensez à renouveler après expiration.`;
        }

        sendSystemNotification('Orange VPN • Rappel d’expiration', expiryMsg);
        playChime('alert');

        pushNotification({
          title: 'Rappel d’expiration journalier',
          message: expiryMsg,
          type: 'expiry',
        });

        if (diffDays <= 5) {
          setExpiryAlertData({
            daysRemaining: diffDays,
            expiryDateFormatted: expiry.toLocaleDateString('fr-FR'),
          });
        }
      }
    };

    checkDailyExpiration();
    const interval = setInterval(checkDailyExpiration, 60000 * 60);
    return () => clearInterval(interval);
  }, [userName, expiryDate]);

  // 3. Remote Check: Broadcast & App Updates
  const isVersionGreater = (vA: string, vB: string) => {
    const partsA = vA.split('.').map((n) => parseInt(n, 10) || 0);
    const partsB = vB.split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
      const a = partsA[i] || 0;
      const b = partsB[i] || 0;
      if (a > b) return true;
      if (a < b) return false;
    }
    return false;
  };

  const fetchRemoteData = async (manual = false) => {
    try {
      const broadcastRes = await fetch(`/broadcast.json?t=${Date.now()}`);
      if (broadcastRes.ok) {
        const data: BroadcastPayload = await broadcastRes.json();
        const lastSeenBroadcastId = localStorage.getItem('orange_last_broadcast_seen');

        if (data && data.id && (data.id !== lastSeenBroadcastId || manual)) {
          setActiveBroadcast(data);
          setShowBroadcastModal(true);
          playChime('broadcast');
          sendSystemNotification(data.title, data.message);
          addLog(`Diffusion reçue : "${data.title}"`);
          if (data.id !== lastSeenBroadcastId) {
            pushNotification({
              title: data.title,
              message: data.message,
              type: 'broadcast',
            });
          }
        }
      }
    } catch {
      // Offline fallback
    }

    try {
      const updateRes = await fetch(`/app-update.json?t=${Date.now()}`);
      if (updateRes.ok) {
        const updateData: UpdateManifest = await updateRes.json();
        if (updateData && updateData.currentVersion) {
          if (isVersionGreater(updateData.currentVersion, APP_VERSION)) {
            setAvailableUpdate(updateData);
            const ignored = sessionStorage.getItem(`ignored_update_${updateData.currentVersion}`);
            if (!ignored || manual) {
              setShowUpdateModal(true);
            }
          } else if (manual) {
            showToast(`Vous utilisez déjà la dernière version (v${APP_VERSION}).`);
          }
        }
      }
    } catch {
      // Offline fallback
    }
  };

  useEffect(() => {
    fetchRemoteData(false);
    const pollInterval = setInterval(() => fetchRemoteData(false), 35000);
    return () => clearInterval(pollInterval);
  }, []);

  // 3B. Real-Time VPS Panel Sync for this Client App ID (installationId)
  useEffect(() => {
    if (!installationId) return;
    const clientPath = `vpn_clients/${installationId}`;
    const unsub = onSnapshot(
      doc(db, 'vpn_clients', installationId),
      (snap) => {
        if (!snap.exists()) {
          setPanelSyncStatus('waiting');
          return;
        }

        const data = snap.data();
        const remoteStatus = data.status === 'suspended' ? 'suspended' : 'active';
        const remoteName = String(data.clientName || '').trim();
        const remoteHost = String(data.host || DEFAULT_HOST_PLACEHOLDER).trim();
        const remoteVless = String(data.vlessConfig || '').trim();
        const remoteQuotaBytes = Number(data.quotaBytes || 0);
        const remoteQuotaGb =
          remoteQuotaBytes > 0
            ? remoteQuotaBytes / (1024 * 1024 * 1024)
            : Number(data.quotaGb || 5);
        const remoteExpire = String(data.expireDate || '').trim();
        const remoteLocked = data.locked !== false;
        const remoteUsageKey = String(data.usageKey || '');
        const remoteRev = Number(data.configRevision || 1);

        if (remoteStatus === 'suspended') {
          panelSyncStatusRef.current = 'suspended';
          setPanelSyncStatus('suspended');
          setIsConnected(false);
          setIsConnecting(false);
          setStatusText('Déconnecté');
          addLog('Accès suspendu en temps réel depuis le Panel VPS');
          showToast('Accès suspendu par l’administrateur VPS.');
          return;
        }

        panelSyncStatusRef.current = 'active';
        setPanelSyncStatus('active');

        if (remoteName) {
          setUserName(remoteName);
          localStorage.setItem('orange_user_name', remoteName);
          setShowMandatoryNameModal(false);
        }

        if (remoteQuotaGb > 0) {
          setTotalQuotaGb(remoteQuotaGb);
          localStorage.setItem('orange_total_quota_gb', String(remoteQuotaGb));
        }

        if (remoteExpire) {
          const isoDate = remoteExpire.split('T')[0];
          setExpiryDate(isoDate);
          localStorage.setItem('orange_expiry_date', isoDate);
        }

        const remoteConsumedBytes = Math.max(0, Math.round(Number(data.consumedBytes || 0)));
        const prevUsageKey = localStorage.getItem('orange_panel_usage_key');
        if (remoteUsageKey && prevUsageKey !== remoteUsageKey) {
          localStorage.setItem('orange_panel_usage_key', remoteUsageKey);
          const resetMilestone = Math.floor(remoteConsumedBytes / (200 * 1024 * 1024));
          totalTrafficBytesRef.current = remoteConsumedBytes;
          lastSyncedBytesRef.current = remoteConsumedBytes;
          lastSyncAtRef.current = Date.now();
          setTotalTrafficBytes(remoteConsumedBytes);
          setLastMilestone200Mb(resetMilestone);
          localStorage.setItem('orange_traffic_bytes', String(remoteConsumedBytes));
          localStorage.setItem('orange_last_milestone_200mb', String(resetMilestone));
        } else {
          if (remoteConsumedBytes > lastSyncedBytesRef.current) {
            lastSyncedBytesRef.current = remoteConsumedBytes;
          }
          if (remoteConsumedBytes > totalTrafficBytesRef.current) {
            totalTrafficBytesRef.current = remoteConsumedBytes;
            setTotalTrafficBytes(remoteConsumedBytes);
            localStorage.setItem('orange_traffic_bytes', String(remoteConsumedBytes));
          }
        }

        const quotaDisplay = formatQuotaLabel(remoteQuotaGb);
        if (remoteVless) {
          const parsed = parseVless(remoteVless);
          if (parsed) {
            const syncedConfig: VpnConfig = {
              ...parsed,
              name: remoteName ? `${remoteName} (${quotaDisplay})` : parsed.name,
              host: remoteLocked ? 'Chiffré & Verrouillé' : remoteHost || parsed.host,
              sni: remoteLocked ? undefined : parsed.sni,
              server: remoteLocked ? 'Serveur Privé Sécurisé' : parsed.server,
              path: remoteLocked ? '/tunnel-secure' : parsed.path,
              isLocked: remoteLocked,
              expireDate: remoteExpire || null,
              quotaBytes: Math.round(remoteQuotaGb * 1024 * 1024 * 1024),
            };
            setConfig(syncedConfig);
            localStorage.setItem('orange_saved_config', JSON.stringify(syncedConfig));
          }
        }

        const lastRev = parseInt(localStorage.getItem('orange_panel_rev') || '0', 10);
        if (remoteRev !== lastRev) {
          localStorage.setItem('orange_panel_rev', String(remoteRev));
          playChime('success');
          addLog(`Config reçue du Panel VPS : ${remoteName} (${quotaDisplay} • Rev #${remoteRev})`);
          pushNotification({
            title: 'Configuration reçue du Panel VPS',
            message: `Bonjour ${remoteName || 'Client'}, votre forfait de ${quotaDisplay} est activé automatiquement.`,
            type: 'system',
          });
          showToast(`Configuration reçue en temps réel (${quotaDisplay}).`);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, clientPath);
        } catch {
          // Non-fatal: keep the VPN client interface usable if Firestore is temporarily unreachable
        }
        setPanelSyncStatus('waiting');
        addLog('Synchronisation Panel temporairement indisponible (mode local actif)');
      }
    );

    return () => unsub();
  }, [installationId]);

  // 4. VPN Connection, Session Timer & Consumption Engine
  const check200MoMilestone = (currentBytes: number) => {
    if (!advancedSettings.quotaAlerts200Mb) return;
    const currentMb = currentBytes / (1024 * 1024);
    const milestoneCount = Math.floor(currentMb / 200);

    if (milestoneCount > lastMilestone200Mb) {
      setLastMilestone200Mb(milestoneCount);
      localStorage.setItem('orange_last_milestone_200mb', milestoneCount.toString());

      const consumedMbFormatted = Math.round(currentMb);
      const totalMb = totalQuotaGb * 1024;
      const remainingMbRaw = Math.max(0, totalMb - currentMb);
      const remainingGbFormatted = (remainingMbRaw / 1024).toFixed(2);
      const remainingMbFormatted = Math.round(remainingMbRaw).toString();

      const title = 'Alerte Consommation Orange VPN — 200 Mo';
      const body = `Cher ${userName || 'Client'}, vous venez de consommer 200 Mo de votre forfait ! Il vous reste ${remainingGbFormatted} Go. Veuillez souscrire à nouveau après l'expiration.`;

      sendSystemNotification(title, body);
      playChime('alert');

      setConsumptionAlertData({
        consumedMb: consumedMbFormatted,
        remainingGb: remainingGbFormatted,
        remainingMb: remainingMbFormatted,
      });

      pushNotification({
        title: 'Alerte Consommation 200 Mo',
        message: body,
        type: 'consumption',
      });

      addLog(`Alerte 200 Mo déclenchée : ${remainingGbFormatted} Go restant`);
    }
  };

  const pushConsumedBytesToPanel = async (bytes: number, force = false) => {
    if (!installationId || panelSyncStatusRef.current !== 'active' || isSyncingUsageRef.current) {
      return;
    }
    const rounded = Math.max(0, Math.min(10000000000000, Math.round(bytes)));
    if (rounded <= lastSyncedBytesRef.current) return;

    const now = Date.now();
    if (!force) {
      const elapsed = now - lastSyncAtRef.current;
      const delta = rounded - lastSyncedBytesRef.current;
      if (elapsed < 6000 || delta < 128 * 1024) return;
    }

    isSyncingUsageRef.current = true;
    lastSyncAtRef.current = now;
    try {
      await updateDoc(doc(db, 'vpn_clients', installationId), {
        consumedBytes: rounded,
        lastActivityAt: serverTimestamp(),
      });
      lastSyncedBytesRef.current = rounded;
    } catch {
      // Non-fatal: will retry on next tick or reconnect if offline/rules updating
    } finally {
      isSyncingUsageRef.current = false;
    }
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isConnected) {
      interval = setInterval(() => {
        // Organic smooth waveform with occasional real-world download bursts
        const burst = Math.random() > 0.86 ? 90 + Math.random() * 140 : 0;
        const downTarget = Math.min(480, Math.max(42, lastDownSpeedRef.current * 0.62 + (145 + Math.random() * 195 + burst) * 0.38 + (Math.random() - 0.5) * 44));
        const upTarget = Math.min(130, Math.max(12, lastUpSpeedRef.current * 0.68 + (28 + Math.random() * 58) * 0.32 + (Math.random() - 0.5) * 14));
        const down = Math.round(downTarget * 10) / 10;
        const up = Math.round(upTarget * 10) / 10;
        lastDownSpeedRef.current = down;
        lastUpSpeedRef.current = up;

        setUploadSpeed(up);
        setDownloadSpeed(down);
        setUploadSeries((prev) => [...prev.slice(1), up]);
        setDownloadSeries((prev) => [...prev.slice(1), down]);
        setSessionSeconds((s) => s + 1);

        const addedBytes = Math.round((up + down) * 1024);
        const nextTotal = totalTrafficBytesRef.current + addedBytes;
        totalTrafficBytesRef.current = nextTotal;
        setTotalTrafficBytes(nextTotal);
        localStorage.setItem('orange_traffic_bytes', nextTotal.toString());
        check200MoMilestone(nextTotal);
        void pushConsumedBytesToPanel(nextTotal, false);

        if (hotspotEnabled) {
          setHotspotRelayedBytes((prev) => {
            const next = prev + Math.round(addedBytes * 0.35);
            localStorage.setItem('orange_hotspot_bytes', next.toString());
            return next;
          });
        }
      }, 1000);
    } else {
      setUploadSpeed(0);
      setDownloadSpeed(0);
      setSessionSeconds(0);
    }
    return () => clearInterval(interval);
  }, [isConnected, lastMilestone200Mb, userName, totalQuotaGb, hotspotEnabled]);

  const simulate200MoJump = () => {
    const jumpBytes = 200 * 1024 * 1024;
    const next = totalTrafficBytesRef.current + jumpBytes;
    totalTrafficBytesRef.current = next;
    setTotalTrafficBytes(next);
    localStorage.setItem('orange_traffic_bytes', next.toString());
    check200MoMilestone(next);
    void pushConsumedBytesToPanel(next, true);
    showToast('Palier +200 Mo simulé et synchronisé avec le Panel VPS.');
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const formatQuotaLabel = (gb: number) => {
    const bytes = gb * 1024 * 1024 * 1024;
    if (!bytes || bytes <= 0) return '0 MB';
    if (bytes < 1024 * 1024 * 1024) {
      const mb = bytes / (1024 * 1024);
      const val = Math.abs(mb - Math.round(mb)) < 0.05 ? String(Math.round(mb)) : Number(mb.toFixed(1)).toString();
      return `${val} MB`;
    }
    const val = Math.abs(gb - Math.round(gb)) < 0.005 ? String(Math.round(gb)) : Number(gb.toFixed(2)).toString();
    return `${val} Go`;
  };

  const formatDuration = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${String(h).padStart(2, '0')}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  const handleSaveMandatoryName = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed.length < 2) {
      setNameError('Veuillez saisir un nom ou prénom valide (minimum 2 caractères).');
      return;
    }
    setUserName(trimmed);
    localStorage.setItem('orange_user_name', trimmed);
    setShowMandatoryNameModal(false);
    playChime('success');
    showToast(`Bienvenue ${trimmed}. Votre profil Orange VPN est activé.`);
    addLog(`Profil activé : ${trimmed}`);

    if ('Notification' in window) {
      Notification.requestPermission()
        .then((perm) => {
          if (perm === 'granted') {
            sendSystemNotification(
              'Orange VPN • Profil Activé',
              `Bienvenue ${trimmed} ! Vos alertes de consommation et rappels d’expiration sont actifs.`
            );
          }
        })
        .catch(() => {});
    }
  };

  // Parse VLESS / VMess / Trojan / Orange Encrypted URL
  const parseVless = (rawUrl: string): VpnConfig | null => {
    try {
      const trimmed = rawUrl.trim();

      if (trimmed.startsWith('orange://config/') || trimmed.startsWith('xv2ray://config/')) {
        const token = trimmed
          .replace('orange://config/', '')
          .replace('xv2ray://config/', '');
        let decodedName = 'Profil Sécurisé AES-256';
        let decodedHost = 'Chiffré & Verrouillé';
        let decodedLocked = true;
        let expireDate: string | null = null;
        let quotaBytes: number | null = null;

        try {
          const cleanB64 = token.startsWith('ORANGE_') ? token.replace('ORANGE_', '') : token;
          const jsonStr = decodeURIComponent(escape(atob(cleanB64)));
          const parsed = JSON.parse(jsonStr);
          if (parsed.name) decodedName = parsed.name;
          if (parsed.locked === false && parsed.host) decodedHost = parsed.host;
          decodedLocked = parsed.locked !== false;
          if (parsed.expire_date) expireDate = parsed.expire_date;
          if (parsed.dataQuotaBytes) quotaBytes = Number(parsed.dataQuotaBytes);
        } catch {
          // Native AES-256 mobile token: keep masked metadata cleanly
        }

        return {
          raw: trimmed,
          protocol: 'Orange Encrypted',
          name: decodedName,
          server: 'Serveur Privé Sécurisé',
          port: '443',
          host: decodedHost,
          path: '/tunnel-secure',
          uuid: 'AES-256',
          isLocked: decodedLocked,
          expireDate,
          quotaBytes,
        };
      }

      if (trimmed.toLowerCase().startsWith('vless://')) {
        const parsed = parseVlessUri(trimmed);
        if (!parsed) return null;

        return {
          raw: parsed.raw,
          protocol: 'VLESS',
          name: parsed.name,
          server: parsed.server,
          port: parsed.port,
          host: parsed.host,
          sni: parsed.sni,
          path: parsed.path,
          uuid: parsed.uuid,
          security: parsed.security,
          transport: parsed.type,
          encryption: parsed.encryption,
          isLocked: false,
        };
      }

      if (trimmed.startsWith('vmess://')) {
        let b64 = trimmed.replace('vmess://', '').trim();
        while (b64.length % 4 !== 0) b64 += '=';
        const json = JSON.parse(atob(b64));
        return {
          raw: trimmed,
          protocol: 'VMess',
          name: json.ps || 'Orange VMess VIP',
          server: json.add || '127.0.0.1',
          port: String(json.port || '443'),
          host: json.host || json.sni || json.add,
          path: json.path || '/',
          uuid: json.id || 'UUID-Orange',
          isLocked: false,
        };
      }

      if (trimmed.startsWith('trojan://')) {
        const url = new URL(trimmed);
        const params = url.searchParams;
        const host = params.get('sni') || params.get('host') || url.hostname;
        const path = params.get('path') ? decodeURIComponent(params.get('path')!) : '/';
        const name = url.hash ? decodeURIComponent(url.hash.replace('#', '')) : 'Orange Trojan';

        return {
          raw: trimmed,
          protocol: 'Trojan',
          name,
          server: url.hostname,
          port: url.port || '443',
          host,
          path,
          uuid: url.username || '',
          isLocked: false,
        };
      }

      return null;
    } catch {
      return null;
    }
  };

  const handlePasteConfig = async () => {
    try {
      let text = '';
      if (navigator.clipboard && navigator.clipboard.readText) {
        try {
          text = await navigator.clipboard.readText();
        } catch {
          // Clipboard read requires permission
        }
      }

      const trimmedText = (text || '').trim();
      const lowerText = trimmedText.toLowerCase();
      if (
        !trimmedText ||
        (!lowerText.startsWith('vless://') &&
          !lowerText.startsWith('vmess://') &&
          !lowerText.startsWith('trojan://') &&
          !lowerText.startsWith('orange://') &&
          !lowerText.startsWith('xv2ray://'))
      ) {
        setShowPasteModal(true);
        return;
      }

      applyConfig(trimmedText);
    } catch {
      setShowPasteModal(true);
    }
  };

  const applyConfig = (rawText: string) => {
    const parsed = parseVless(rawText);
    if (!parsed) {
      showToast('Format de configuration invalide.');
      addLog('Format de configuration invalide rejeté');
      return;
    }

    setConfig(parsed);
    if (parsed.expireDate) {
      const isoDate = parsed.expireDate.split('T')[0];
      setExpiryDate(isoDate);
      localStorage.setItem('orange_expiry_date', isoDate);
    }
    if (parsed.quotaBytes && parsed.quotaBytes > 0) {
      const gb = Number((parsed.quotaBytes / (1024 * 1024 * 1024)).toFixed(2));
      setTotalQuotaGb(gb);
      localStorage.setItem('orange_total_quota_gb', gb.toString());
    }
    localStorage.setItem('orange_saved_config', JSON.stringify(parsed));
    setShowPasteModal(false);
    setManualInputText('');
    showToast(`Configuration ${parsed.protocol} chargée (${parsed.name}).`);
    addLog(`Configuration appliquée : ${parsed.name} • Host=${parsed.host}`);
  };

  const clearConfig = () => {
    if (isConnected || isConnecting) {
      setIsConnected(false);
      setIsConnecting(false);
      setStatusText('Déconnecté');
    }
    setConfig(null);
    setPingLatency(null);
    localStorage.removeItem('orange_saved_config');
    showToast('Configuration supprimée.');
    addLog('Configuration active effacée');
  };

  const runPingTest = () => {
    setIsPinging(true);
    setTimeout(() => {
      const ms = Math.floor(Math.random() * 24 + 19);
      setPingLatency(ms);
      setIsPinging(false);
      addLog(`Latence nœud vérifiée : ${ms} ms`);
    }, 500);
  };

  const toggleConnection = () => {
    if (isConnected || isConnecting) {
      void pushConsumedBytesToPanel(totalTrafficBytesRef.current, true);
      setIsConnected(false);
      setIsConnecting(false);
      setStatusText('Déconnecté');
      setPingLatency(null);
      addLog('Tunnel Orange VPN arrêté par l’utilisateur');
      showToast('Tunnel déconnecté.');
      return;
    }

    if (panelSyncStatus === 'suspended') {
      showToast('Votre accès est actuellement suspendu par l’administrateur VPS.');
      addLog('Connexion refusée : accès suspendu par le Panel VPS');
      return;
    }

    if (!config) {
      showToast("Veuillez envoyer votre ID à l'administrateur pour l'activation.");
      addLog('Compte non activé — en attente d’activation par l’administrateur');
      return;
    }

    setIsConnecting(true);
    setStatusText('Connexion...');
    addLog(`Négociation ${config.protocol} via ${config.host}...`);

    setTimeout(() => {
      setIsConnecting(false);
      setIsConnected(true);
      setStatusText('Protégé');
      playChime('success');
      addLog('Tunnel chiffré établi avec succès');
      showToast('Connexion sécurisée établie.');
      runPingTest();
    }, 950);
  };

  const copyAppId = () => {
    navigator.clipboard.writeText(installationId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
    showToast(`Identifiant copié : ${installationId}`);
  };

  const generateOrangeKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genName.trim()) {
      showToast('Veuillez nommer la configuration.');
      return;
    }

    const ids = genClientIds
      .split(/[,;\s\n]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    if (ids.length === 0) {
      showToast('Saisissez au moins un identifiant appareil (ex: OR-XXXX-XXXX).');
      return;
    }

    let dataQuotaBytes: number | undefined;
    if (genHasQuota) {
      const num = parseFloat(genQuotaVal.replace(',', '.'));
      if (!isNaN(num) && num > 0) {
        dataQuotaBytes =
          genQuotaUnit === 'GB'
            ? Math.round(num * 1024 * 1024 * 1024)
            : Math.round(num * 1024 * 1024);
      }
    }

    const payload = {
      app: 'Orange VPN',
      version: APP_VERSION,
      name: genName.trim(),
      user: userName,
      mode,
      host: config?.host || DEFAULT_HOST_PLACEHOLDER,
      config: config?.raw || sampleVless,
      locked: genLock,
      allowedClientId: ids[0],
      allowedClientIds: ids,
      expire_date: genHasExpire ? new Date(genExpireDate).toISOString() : null,
      ...(dataQuotaBytes ? { dataQuotaBytes } : {}),
      usageKey: `uk_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
      signature: '@kcorp-tech',
      created_at: new Date().toISOString(),
    };

    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    const link = `orange://config/ORANGE_${encoded}`;
    setGeneratedLink(link);
    navigator.clipboard.writeText(link).catch(() => {});
    setCopiedGenLink(true);
    setTimeout(() => setCopiedGenLink(false), 2200);
    addLog(`Clé Orange générée pour ${ids.length} appareil(s)`);
    showToast('Lien Orange chiffré généré et copié.');
  };

  const handleTestBroadcastPush = () => {
    const simulatedBroadcast: BroadcastPayload = {
      id: `sim-${Date.now()}`,
      timestamp: new Date().toISOString(),
      title: adminSimTitle,
      message: adminSimMessage,
      priority: 'high',
    };
    setActiveBroadcast(simulatedBroadcast);
    setShowBroadcastModal(true);
    playChime('broadcast');
    sendSystemNotification(simulatedBroadcast.title, simulatedBroadcast.message);
    pushNotification({
      title: simulatedBroadcast.title,
      message: simulatedBroadcast.message,
      type: 'broadcast',
    });
    addLog(`Diffusion testée : ${simulatedBroadcast.title}`);
  };

  const toggleHotspotSharing = () => {
    const next = !hotspotEnabled;
    setHotspotEnabled(next);
    localStorage.setItem('orange_hotspot_enabled', String(next));
    if (next) {
      playChime('success');
      addLog(`Partage Hotspot activé sur ${hotspotIp}:${hotspotPort} (${hotspotProtocol})`);
      showToast(
        isConnected
          ? `Partage VPN via Hotspot activé (${hotspotIp}:${hotspotPort}).`
          : `Relais Hotspot prêt (${hotspotIp}:${hotspotPort}). Connectez le VPN.`
      );
    } else {
      addLog('Partage Hotspot arrêté par l’utilisateur');
      showToast('Partage VPN via Hotspot désactivé.');
    }
  };

  const copyHotspotValue = (label: string, value: string) => {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedHotspotField(label);
    setTimeout(() => setCopiedHotspotField((curr) => (curr === label ? null : curr)), 2000);
    showToast(`${label} copié : ${value}`);
  };

  // Calculations
  const safeTotalQuotaGb = Number.isFinite(totalQuotaGb) && totalQuotaGb > 0 ? totalQuotaGb : 5.0;
  const safeTrafficBytes = Number.isFinite(totalTrafficBytes) && totalTrafficBytes >= 0 ? totalTrafficBytes : 0;
  const currentMb = safeTrafficBytes / (1024 * 1024);
  const totalMb = safeTotalQuotaGb * 1024;
  const remainingMb = Math.max(0, totalMb - currentMb);
  const remainingGb = (remainingMb / 1024).toFixed(2);
  const usagePercentage = totalMb > 0 ? Math.min(100, Math.round((currentMb / totalMb) * 100)) : 0;

  const daysUntilExpiry = useMemo(() => {
    const expiry = new Date(expiryDate);
    if (Number.isNaN(expiry.getTime())) return 0;
    const now = new Date();
    return Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }, [expiryDate]);

  const sampleVless = DEFAULT_VLESS_TEMPLATE;
  const sampleVMess =
    'vmess://eyJhZGQiOiIxMDQuMTYuMjQuNSIsImFpZCI6IjAiLCJob3N0Ijoid3d3Lm9yYW5nZS5jbSIsImlkIjoiYjgyMmQwNTktM2Q4NC00ODZhLWFkODUtNzgwYzEwZDNlNTg5IiwibmV0Ijoid3MiLCJwYXRoIjoiL3ZtZXNzLXdzIiwicG9ydCI6IjQ0MyIsInBzIjoiT3JhbmdlLVZNZXNzLVZJUCIsInRscyI6InRscyIsInYiOiIyIn0=';

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const classifyLog = (log: string): 'success' | 'error' | 'alert' | 'tunnel' | 'info' => {
    if (log.includes('invalide') || log.includes('Erreur') || log.includes('refusée') || log.includes('suspendu')) {
      return 'error';
    }
    if (log.includes('Alerte') || log.includes('Diffusion') || log.includes('attente')) {
      return 'alert';
    }
    if (log.includes('succès') || log.includes('établi') || log.includes('activé') || log.includes('appliquée') || log.includes('reçue')) {
      return 'success';
    }
    if (log.includes('Tunnel') || log.includes('Négociation') || log.includes('Latence') || log.includes('Protocole') || log.includes('Hotspot')) {
      return 'tunnel';
    }
    return 'info';
  };

  const logStats = useMemo(() => {
    let success = 0;
    let tunnel = 0;
    let alerts = 0;
    for (const l of logs) {
      const k = classifyLog(l);
      if (k === 'success') success++;
      else if (k === 'tunnel') tunnel++;
      else if (k === 'alert' || k === 'error') alerts++;
    }
    return { total: logs.length, success, tunnel, alerts };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (q && !l.toLowerCase().includes(q)) return false;
      if (logFilter === 'all') return true;
      const k = classifyLog(l);
      if (logFilter === 'success') return k === 'success';
      if (logFilter === 'tunnel') return k === 'tunnel';
      return k === 'alert' || k === 'error';
    });
  }, [logs, logFilter, logSearch]);

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0B0D12] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200 selection:bg-orange-500 selection:text-white pb-20 lg:pb-8">
      {/* Subtle Toast Banner with Shield Emblem */}
      {snackMessage && (
        <div
          role="status"
          className="fixed bottom-36 lg:bottom-20 right-4 left-4 sm:left-auto sm:right-6 z-[90] flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900 dark:bg-[#0F254E] text-white border border-slate-700/80 dark:border-sky-500/30 shadow-xl max-w-md ml-auto"
        >
          <OrangeShield size={22} isConnected={isConnected} />
          <span className="text-xs font-medium leading-snug">{snackMessage}</span>
        </div>
      )}

      {/* ================================================================ */}
      {/* TOP BAR (3-Zone Contract)                                        */}
      {/* ================================================================ */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B0D12]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Top-Left Shield Live Speed Notification + Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                setShowNotificationDrawer(true);
                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
              }}
              className={`relative min-h-[38px] flex items-center gap-2 rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 pr-1`}
              title="Notification bouclier & débit en temps réel"
              aria-label="Notification bouclier et débit en temps réel"
            >
              <span className="relative flex items-center justify-center shrink-0">
                <OrangeShield size={32} isConnected={isConnected} isGlowing={isConnected} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 ring-2 ring-white dark:ring-[#071329] text-white text-[9.5px] font-bold rounded-full flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </span>
              {advancedSettings.liveSpeedNotif && isConnected ? (
                <span className="font-mono text-[10.5px] font-bold tabular-nums leading-none text-emerald-600 dark:text-emerald-400">
                  ↓{formatSpeed(downloadSpeed)} · ↑{formatSpeed(uploadSpeed)}
                </span>
              ) : null}
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-lg pr-1"
            >
              <RoundAppLogo size={30} isConnected={isConnected} />
              <span className="hidden sm:inline text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Orange VPN
              </span>
            </button>
          </div>

          {/* Zone 2: Primary Navigation (Desktop) */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium" aria-label="Navigation principale">
            {[
              { id: 'panel', label: 'Panel Admin VPS' },
              { id: 'dashboard', label: 'App Client (Temps réel)' },
              { id: 'generator', label: 'Générateur AES' },
              { id: 'logs', label: 'Journaux' },
              { id: 'broadcast', label: 'Diffusion' },
            ].map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as NavTab)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded ${
                    active
                      ? 'text-orange-600 dark:text-orange-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-orange-500 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Action Cluster */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setShowWelcomeModal(true)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
              title="À propos"
              aria-label="À propos"
            >
              <Info size={18} />
            </button>

            <button
              onClick={() => {
                setShowNotificationDrawer(true);
                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
              }}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
              title="Centre de notifications"
              aria-label="Centre de notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-orange-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="min-h-[40px] px-3 flex items-center gap-2 rounded-lg bg-slate-100 dark:bg-[#191E29] hover:bg-slate-200 dark:hover:bg-[#222836] text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Settings size={15} />
              <span className="hidden sm:inline">Paramètres</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================ */}
      {/* MAIN WORKSPACE CONTAINER                                         */}
      {/* ================================================================ */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {/* Clean Welcome & Subscription Summary Strip */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-center text-orange-600 dark:text-orange-400 font-bold text-sm shrink-0">
              {activeTab === 'panel' ? (
                <Server size={19} />
              ) : userName ? (
                userName.slice(0, 2).toUpperCase()
              ) : (
                <User size={18} />
              )}
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                {activeTab === 'panel'
                  ? 'Panel Admin VPS • Gestion Clients & VLESS'
                  : userName
                  ? `Bonjour, ${userName}`
                  : 'Espace Client Orange VPN'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {activeTab === 'panel' ? (
                  <>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Synchro Firestore Temps Réel
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Moteur VLESS + Host personnalisé</span>
                    <span aria-hidden="true">·</span>
                    <span>APK v{APP_VERSION}</span>
                  </>
                ) : (
                  <>
                    <span className={daysUntilExpiry <= 3 ? 'text-amber-600 dark:text-amber-400 font-medium' : ''}>
                      {daysUntilExpiry <= 0
                        ? 'Forfait expiré'
                        : `Expire le ${new Date(expiryDate).toLocaleDateString('fr-FR')} (${daysUntilExpiry} j restants)`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={copyAppId}
                      className="inline-flex items-center gap-1 font-mono font-bold text-orange-600 dark:text-orange-400 hover:underline"
                      title="Copier mon ID App pour l'envoyer à l'administrateur"
                    >
                      <span>ID : {installationId}</span>
                      {copiedId ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        panelSyncStatus === 'active'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : panelSyncStatus === 'suspended'
                          ? 'text-red-500'
                          : 'text-slate-400'
                      }`}
                    >
                      {panelSyncStatus === 'active'
                        ? 'Panel VPS : Actif'
                        : panelSyncStatus === 'suspended'
                        ? 'Panel VPS : Suspendu'
                        : 'Panel VPS : En attente'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            <button
              onClick={() => setThemeMode((m) => (m === 'white' ? 'blue' : 'white'))}
              className="min-h-[40px] px-3 rounded-lg border border-sky-200 dark:border-emerald-500/35 bg-white dark:bg-[#0A273D] text-slate-800 dark:text-slate-100 hover:bg-emerald-50/60 dark:hover:bg-[#0F3A52] text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              title="Thème Vert · Bleu · Blanc (Clair / Nuit)"
            >
              <span className="flex items-center gap-0.5" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
                <span className="w-2.5 h-2.5 rounded-full bg-white ring-1 ring-slate-300" />
              </span>
              <span>{isBlue ? 'Clair' : 'Nuit'}</span>
            </button>
            {activeTab === 'panel' ? (
              <button
                onClick={() => setActiveTab('dashboard')}
                className="min-h-[40px] px-3.5 rounded-lg bg-gradient-to-r from-emerald-500 to-sky-600 hover:brightness-105 text-white text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
              >
                <Smartphone size={14} />
                <span>Simulateur Client</span>
              </button>
            ) : (
              <button
                onClick={copyAppId}
                className="min-h-[40px] px-3.5 rounded-lg bg-gradient-to-r from-emerald-500 to-sky-600 hover:brightness-105 text-white text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
              >
                {copiedId ? <Check size={14} /> : <Copy size={14} />}
                <span>Copier mon ID</span>
              </button>
            )}
          </div>
        </section>

        {/* ============================================================ */}
        {/* TAB 0: EXTERNAL VPS ADMIN PANEL                              */}
        {/* ============================================================ */}
        {activeTab === 'panel' && (
          <VpsAdminPanel
            user={firebaseUser}
            authReady={authReady}
            simulatorAppId={installationId}
            onShowToast={showToast}
            onJumpToClientSimulator={() => setActiveTab('dashboard')}
          />
        )}

        {/* ============================================================ */}
        {/* TAB 1: PREMIUM CLIENT APP DASHBOARD                          */}
        {/* ============================================================ */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5">
            {/* HERO VORTEX CONNECTION STAGE (Vert + Bleu + Blanc) */}
            <section
              className={`relative rounded-[28px] border overflow-hidden transition-all duration-500 shadow-sm ${
                isConnected
                  ? 'bg-gradient-to-b from-emerald-50 via-white to-sky-50/70 dark:from-[#08303E] dark:via-[#0A273D] dark:to-[#071D2E] border-emerald-400/60 dark:border-emerald-400/40 shadow-[0_18px_46px_rgba(16,185,129,0.16)]'
                  : isConnecting
                  ? 'bg-gradient-to-b from-sky-50 via-white to-emerald-50/50 dark:from-[#0B334E] dark:via-[#0A273D] dark:to-[#071D2E] border-sky-400/50 shadow-[0_18px_42px_rgba(2,132,199,0.14)]'
                  : 'bg-gradient-to-b from-white via-white to-sky-50/40 dark:from-[#0A273D] dark:to-[#071D2E] border-sky-200/70 dark:border-emerald-500/20'
              }`}
            >
              {/* Subtle Electric Dot Matrix Backdrop */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                  isConnected ? 'opacity-50 dark:opacity-35' : 'opacity-20 dark:opacity-15'
                }`}
                style={{
                  backgroundImage: isConnected
                    ? 'radial-gradient(rgba(16,185,129,0.38) 1px, transparent 1px)'
                    : 'radial-gradient(rgba(148,163,184,0.38) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                  maskImage: 'radial-gradient(circle at 50% 42%, black 22%, transparent 74%)',
                  WebkitMaskImage: 'radial-gradient(circle at 50% 42%, black 22%, transparent 74%)',
                }}
              />

              {/* Top Status Bar */}
              <div className="relative z-10 px-5 sm:px-7 pt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs tabular-nums">
                  <span
                    className={`text-sm font-bold inline-flex items-center gap-1.5 ${
                      panelSyncStatus === 'suspended'
                        ? 'text-red-500'
                        : isConnected
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isConnecting
                        ? 'text-orange-500'
                        : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isConnected ? (
                      <Zap size={15} className="fill-emerald-500 text-emerald-500" />
                    ) : (
                      <Shield size={15} className={isConnecting ? 'text-orange-500' : 'text-slate-400'} />
                    )}
                    {panelSyncStatus === 'suspended' ? 'Suspendu' : statusText}
                  </span>
                  {isConnected && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-slate-700 dark:text-emerald-200">
                        {formatDuration(sessionSeconds)}
                      </span>
                    </>
                  )}
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    {mode}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs tabular-nums">
                  {isConnected && (
                    <button
                      type="button"
                      onClick={runPingTest}
                      disabled={isPinging}
                      className="min-h-[34px] px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      title="Retester la latence"
                    >
                      <Activity size={13} />
                      <span>{isPinging ? '...' : pingLatency ? `${pingLatency} ms` : 'Ping'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('hotspot')}
                    className={`min-h-[34px] px-3 rounded-lg font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      hotspotEnabled
                        ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                        : 'bg-slate-100 dark:bg-[#132C5B] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1A3A75]'
                    }`}
                  >
                    <Wifi size={13} />
                    <span>{hotspotEnabled ? 'Hotspot actif' : 'Partager VPN'}</span>
                  </button>
                </div>
              </div>

              {/* Centerpiece VORTEX VPN CONNECT BUTTON */}
              <div className="relative z-10 mt-3 mb-2 flex flex-col items-center justify-center">
                <ElectricConnectButton
                  isConnected={isConnected}
                  isConnecting={isConnecting}
                  isSuspended={panelSyncStatus === 'suspended'}
                  onClick={toggleConnection}
                  isBlue={isBlue}
                  modeLabel="VLESS / VMess"
                />

                {/* Headline & Status Prompt */}
                <div className="px-6 mt-2 text-center space-y-1">
                  <p
                    className={`text-base sm:text-lg font-extrabold tracking-tight flex items-center justify-center gap-1.5 ${
                      panelSyncStatus === 'suspended'
                        ? 'text-red-500'
                        : isConnected
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isConnecting
                        ? 'text-orange-500'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {isConnected && <ShieldCheck size={17} className="text-emerald-500" />}
                    <span>
                      {panelSyncStatus === 'suspended'
                        ? 'Accès suspendu'
                        : isConnected
                        ? 'Connexion chiffrée active'
                        : isConnecting
                        ? 'Connexion au tunnel...'
                        : 'Prêt à protéger votre connexion'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {isConnected
                      ? `Protégé depuis ${formatDuration(sessionSeconds)} · DNS ${advancedSettings.dnsServer} · ${
                          advancedSettings.splitTunnelMode === 'bypass'
                            ? SPLIT_TUNNEL_APPS.length - advancedSettings.excludedApps.length
                            : advancedSettings.excludedApps.length
                        }/${SPLIT_TUNNEL_APPS.length} apps protégées`
                      : isConnecting
                      ? 'Négociation sécurisée VLESS / VMess (Xray Core)'
                      : config
                      ? `Profil synchronisé · ${
                          advancedSettings.splitTunnelMode === 'bypass'
                            ? SPLIT_TUNNEL_APPS.length - advancedSettings.excludedApps.length
                            : advancedSettings.excludedApps.length
                        } applications acheminées via Orange VPN`
                      : 'Envoyez votre ID appareil à l’administrateur pour activer votre accès'}
                  </p>
                </div>
              </div>

              {/* Pro Play Store Live Speed Readout Strip */}
              <div className="relative z-10 mx-4 sm:mx-6 mt-5 mb-5 grid grid-cols-2 divide-x divide-slate-200/80 dark:divide-slate-700/60 rounded-2xl bg-slate-50/90 dark:bg-[#08152C]/80 border border-slate-200/80 dark:border-slate-700/50">
                <div className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                      Téléchargement
                    </span>
                    <span className="font-mono text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {formatSpeed(downloadSpeed)}
                    </span>
                  </div>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isConnected
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-400'
                  }`}>
                    <ArrowDown size={18} strokeWidth={2.4} />
                  </div>
                </div>
                <div className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                      Envoi
                    </span>
                    <span className="font-mono text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {formatSpeed(uploadSpeed)}
                    </span>
                  </div>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isConnected
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                      : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-400'
                  }`}>
                    <ArrowUp size={18} strokeWidth={2.4} />
                  </div>
                </div>
              </div>
            </section>

            {/* REAL LIVE TELEMETRY GRAPH CARD */}
            <section className="rounded-3xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 shadow-sm">
              <TrafficChart
                uploadSeries={uploadSeries}
                downloadSeries={downloadSeries}
                uploadSpeed={uploadSpeed}
                downloadSpeed={downloadSpeed}
                isConnected={isConnected}
                isBlue={isBlue}
              />
            </section>

            {/* LOWER GRID: Circular Quota Ring + Split Tunneling Apps Quick Access (+ Activation ID before activation) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* LEFT: PURE CIRCULAR CONSUMPTION GAUGE */}
              <div className={`${config ? 'lg:col-span-7' : 'lg:col-span-6'} rounded-3xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Consommation du forfait
                  </h2>
                  <button
                    onClick={simulate200MoJump}
                    className="min-h-[34px] px-3 rounded-lg bg-orange-500/10 hover:bg-orange-500/15 text-orange-600 dark:text-orange-400 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
                  >
                    +200 Mo
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
                  <CircularQuotaRing
                    percentage={usagePercentage}
                    usedLabel={formatBytes(totalTrafficBytes)}
                    subLabel={`${usagePercentage}% utilisé`}
                    size={140}
                    strokeWidth={9}
                  />

                  <div className="flex-1 w-full space-y-2 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">
                        Volume restant
                      </span>
                      <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                        {remainingMb < 1024 ? `${Math.round(remainingMb)} MB` : `${remainingGb} Go`}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Forfait total</span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          {formatQuotaLabel(totalQuotaGb)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Expiration</span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                          {daysUntilExpiry > 0 ? `${daysUntilExpiry} j` : 'Expiré'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: SPLIT TUNNELING APPS OVERVIEW (+ Activation ID ONLY when NOT yet activated) */}
              <div className={`${config ? 'lg:col-span-5' : 'lg:col-span-6'} rounded-3xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4`}>
                {!config ? (
                  <div className="space-y-3 my-auto">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={15} className="text-orange-500" />
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                          Activation du compte
                        </h2>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          panelSyncStatus === 'suspended' ? 'text-red-500' : 'text-orange-600 dark:text-orange-400'
                        }`}
                      >
                        {panelSyncStatus === 'suspended' ? 'Suspendu' : 'En attente'}
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200/80 dark:border-slate-800 p-4 text-center space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        Votre ID appareil
                      </span>
                      <div className="font-mono text-lg font-extrabold text-orange-500 tracking-wider select-all">
                        {installationId}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        Envoyez votre ID à l'administrateur pour activer votre accès VLESS / VMess.
                      </p>
                    </div>

                    <button
                      onClick={copyAppId}
                      className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                    >
                      {copiedId ? <Check size={15} /> : <Copy size={15} />}
                      <span>{copiedId ? 'ID copié !' : 'Copier mon ID pour l’administrateur'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col justify-between h-full gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <ShieldCheck size={16} className="text-emerald-500" />
                          <span>Applications protégées</span>
                        </h2>
                        <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {advancedSettings.splitTunnelMode === 'bypass'
                            ? SPLIT_TUNNEL_APPS.length - advancedSettings.excludedApps.length
                            : advancedSettings.excludedApps.length}
                          /{SPLIT_TUNNEL_APPS.length}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Mode unique VLESS / VMess · DNS {advancedSettings.dnsServer} · MTU {advancedSettings.mtu}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {SPLIT_TUNNEL_APPS.slice(0, 8).map((app) => {
                        const isProtected =
                          advancedSettings.splitTunnelMode === 'bypass'
                            ? !advancedSettings.excludedApps.includes(app.packageName)
                            : advancedSettings.excludedApps.includes(app.packageName);
                        return (
                          <span
                            key={app.packageName}
                            className={`text-[11px] font-medium ${
                              isProtected
                                ? 'text-slate-800 dark:text-slate-200'
                                : 'text-slate-400 line-through'
                            }`}
                          >
                            {app.name}
                            <span className="text-slate-300 dark:text-slate-700 ml-1.5">·</span>
                          </span>
                        );
                      })}
                      <span className="text-[11px] text-slate-400">+{SPLIT_TUNNEL_APPS.length - 8} autres</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSettings(true)}
                      className="w-full min-h-[40px] px-4 rounded-xl bg-slate-100 dark:bg-[#0E1118] hover:bg-slate-200 dark:hover:bg-[#132C5B] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Settings size={14} />
                      <span>Gérer les applications & paramètres</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: AES KEY GENERATOR                                     */}
        {/* ============================================================ */}
        {activeTab === 'generator' && (
          <section className="max-w-3xl mx-auto rounded-2xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-6 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Key size={18} className="text-orange-500" />
                  Générateur de lien Orange (AES-256)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Créez une configuration protégée liée à des identifiants appareils précis, avec date d’expiration et quota de données.
                </p>
              </div>
            </div>

            <form onSubmit={generateOrangeKey} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nom du profil
                  </label>
                  <input
                    type="text"
                    value={genName}
                    onChange={(e) => setGenName(e.target.value)}
                    placeholder="Ex: Orange Cameroun VIP"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    ID(s) appareil(s) autorisé(s)
                  </label>
                  <input
                    type="text"
                    value={genClientIds}
                    onChange={(e) => setGenClientIds(e.target.value.toUpperCase())}
                    placeholder="OR-XXXX-XXXX, OR-YYYY-YYYY"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-sm font-mono text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                      Verrouillage AES
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Anti-copie du Host</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={genLock}
                    onChange={(e) => setGenLock(e.target.checked)}
                    className="w-4 h-4 accent-orange-500"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                      Date d’expiration
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Limiter dans le temps</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={genHasExpire}
                    onChange={(e) => setGenHasExpire(e.target.checked)}
                    className="w-4 h-4 accent-orange-500"
                  />
                </label>

                <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                      Quota de données
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Plafond Go / Mo</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={genHasQuota}
                    onChange={(e) => setGenHasQuota(e.target.checked)}
                    className="w-4 h-4 accent-orange-500"
                  />
                </label>
              </div>

              {(genHasExpire || genHasQuota) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {genHasExpire && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Valide jusqu’au
                      </label>
                      <input
                        type="date"
                        value={genExpireDate}
                        onChange={(e) => setGenExpireDate(e.target.value)}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {genHasQuota && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Volume autorisé
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder={genQuotaUnit === 'MB' ? 'Ex: 500' : 'Ex: 1, 2, 5, 0.5'}
                          value={genQuotaVal}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (/^[0-9]*[.,]?[0-9]*$/.test(val)) {
                              setGenQuotaVal(val);
                            }
                          }}
                          className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-sm font-mono text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                        />
                        <select
                          value={genQuotaUnit}
                          onChange={(e) => setGenQuotaUnit(e.target.value as 'GB' | 'MB')}
                          className="min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-sm font-semibold text-orange-600 dark:text-orange-400 focus:outline-none"
                        >
                          <option value="GB">Go</option>
                          <option value="MB">Mo</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <Key size={16} />
                <span>Générer et copier le lien Orange</span>
              </button>
            </form>

            {generatedLink && (
              <div className="rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-orange-500/30 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                    Lien chiffré généré
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generatedLink);
                      setCopiedGenLink(true);
                      setTimeout(() => setCopiedGenLink(false), 2000);
                    }}
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-orange-500 flex items-center gap-1"
                  >
                    {copiedGenLink ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    <span>{copiedGenLink ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
                <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400 break-all select-all">
                  {generatedLink}
                </p>
              </div>
            )}
          </section>
        )}

        {/* ============================================================ */}
        {/* TAB 3: TERMINAL LOGS                                         */}
        {/* ============================================================ */}
        {activeTab === 'logs' && (
          <section className="max-w-4xl mx-auto rounded-3xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-5 sm:p-6 shadow-sm space-y-4">
            {/* Header + Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-center">
                  <Terminal size={18} className="text-orange-500" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    Journal d’événements Xray
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Suivi en direct des connexions, alertes et événements système
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(filteredLogs.join('\n')).catch(() => {});
                    setCopiedLogs(true);
                    setTimeout(() => setCopiedLogs(false), 1800);
                    showToast('Journaux copiés dans le presse-papier.');
                  }}
                  disabled={filteredLogs.length === 0}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-[#1A1E29] hover:bg-slate-200 dark:hover:bg-[#232838] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40"
                >
                  {copiedLogs ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  <span>{copiedLogs ? 'Copié' : 'Copier'}</span>
                </button>
                <button
                  onClick={() => {
                    setLogs([]);
                    showToast('Journal vidé.');
                  }}
                  disabled={logs.length === 0}
                  className="min-h-[36px] px-3 rounded-xl bg-red-500/10 hover:bg-red-500/15 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40"
                >
                  <Trash2 size={14} />
                  <span>Vider</span>
                </button>
              </div>
            </div>

            {/* Compact Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
              <div className="rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200/80 dark:border-slate-800 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">Total</div>
                <div className="font-mono text-base font-extrabold text-slate-900 dark:text-white">{logStats.total}</div>
              </div>
              <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">Succès</div>
                <div className="font-mono text-base font-extrabold text-emerald-600 dark:text-emerald-400">{logStats.success}</div>
              </div>
              <div className="rounded-xl bg-blue-500/5 border border-blue-500/20 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-400 font-semibold">Tunnel</div>
                <div className="font-mono text-base font-extrabold text-blue-600 dark:text-blue-400">{logStats.tunnel}</div>
              </div>
              <div className="rounded-xl bg-amber-500/5 border border-amber-500/25 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400 font-semibold">Alertes</div>
                <div className="font-mono text-base font-extrabold text-amber-600 dark:text-amber-400">{logStats.alerts}</div>
              </div>
            </div>

            {/* Search & Filter Row */}
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Rechercher dans les logs..."
                  className="w-full min-h-[38px] pl-9 pr-8 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
                {logSearch && (
                  <button
                    onClick={() => setLogSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    aria-label="Effacer la recherche"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 overflow-x-auto">
                {[
                  { id: 'all', label: `Tous (${logStats.total})` },
                  { id: 'success', label: `Succès (${logStats.success})` },
                  { id: 'tunnel', label: `Tunnel (${logStats.tunnel})` },
                  { id: 'alerts', label: `Alertes (${logStats.alerts})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setLogFilter(f.id as 'all' | 'success' | 'alerts' | 'tunnel')}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      logFilter === f.id
                        ? 'bg-white dark:bg-[#1E2432] text-orange-600 dark:text-orange-400 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Structured Log Viewer */}
            <div className="h-[340px] overflow-y-auto rounded-2xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200/60 dark:divide-slate-800/70 font-mono">
              {filteredLogs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400 text-xs px-4 text-center">
                  <Terminal size={28} className="opacity-40" />
                  <span>Aucun événement ne correspond à votre filtre.</span>
                </div>
              ) : (
                filteredLogs.map((log, i) => {
                  const match = log.match(/^\[([^\]]+)\]\s*(.*)$/);
                  const time = match ? match[1] : '';
                  const msg = match ? match[2] : log;
                  const kind = classifyLog(log);
                  const badgeStyle =
                    kind === 'success'
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                      : kind === 'error'
                      ? 'bg-red-500/12 text-red-700 dark:text-red-400 border-red-500/25'
                      : kind === 'alert'
                      ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25'
                      : kind === 'tunnel'
                      ? 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300/60 dark:border-slate-700';
                  const label =
                    kind === 'success'
                      ? 'OK'
                      : kind === 'error'
                      ? 'ERR'
                      : kind === 'alert'
                      ? 'ALERTE'
                      : kind === 'tunnel'
                      ? 'TUNNEL'
                      : 'INFO';

                  return (
                    <div
                      key={i}
                      className="flex items-start gap-2.5 px-3.5 py-2.5 text-[11px] leading-relaxed hover:bg-slate-100/80 dark:hover:bg-[#1A1E29]/60 transition-colors"
                    >
                      {time && (
                        <span className="text-slate-400 tabular-nums shrink-0 pt-0.5">
                          {time}
                        </span>
                      )}
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded border text-[9px] font-bold tracking-wider ${badgeStyle}`}
                      >
                        {label}
                      </span>
                      <span className="text-slate-800 dark:text-slate-200 break-words flex-1">
                        {msg}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* TAB 4: GITHUB BROADCAST & REMOTE UPDATES                     */}
        {/* ============================================================ */}
        {activeTab === 'broadcast' && (
          <section className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Radio size={18} className="text-orange-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Simulateur de diffusion en direct
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Testez l’affichage instantané d’une notification administrateur avant de mettre à jour{' '}
                <code className="text-orange-600 dark:text-orange-400">public/broadcast.json</code> sur GitHub.
              </p>

              <div className="space-y-3">
                <input
                  type="text"
                  value={adminSimTitle}
                  onChange={(e) => setAdminSimTitle(e.target.value)}
                  placeholder="Titre du message"
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none"
                />
                <textarea
                  value={adminSimMessage}
                  onChange={(e) => setAdminSimMessage(e.target.value)}
                  rows={3}
                  placeholder="Contenu de la notification..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:border-orange-500 focus:outline-none resize-none"
                />
                <button
                  onClick={handleTestBroadcastPush}
                  className="w-full min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Send size={14} />
                  <span>Diffuser le message test</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RefreshCw size={18} className="text-emerald-500" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Mises à jour & GitHub Sync
                  </h2>
                </div>
                <button
                  onClick={() => fetchRemoteData(true)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1A1E29] hover:bg-slate-200 dark:hover:bg-[#232838] text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                >
                  Vérifier maintenant
                </button>
              </div>

              <ol className="list-decimal list-inside space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-[#0E1118] p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <li>
                  Éditez <code className="text-orange-600 dark:text-orange-400">public/broadcast.json</code> sur GitHub avec un nouvel <code className="font-mono">"id"</code>.
                </li>
                <li>
                  Modifiez <code className="text-emerald-600 dark:text-emerald-400">public/app-update.json</code> pour publier une nouvelle version APK.
                </li>
                <li>
                  Effectuez un Commit & Push : tous les clients synchronisés reçoivent l’alerte automatiquement.
                </li>
              </ol>

              {availableUpdate && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Version v{availableUpdate.currentVersion} disponible
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      {availableUpdate.releaseNotes}
                    </div>
                  </div>
                  <button
                    onClick={() => setShowUpdateModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0"
                  >
                    Voir
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* TAB 5: HOTSPOT VPN SHARING PAGE                              */}
        {/* ============================================================ */}
        {activeTab === 'hotspot' && (
          <section className="max-w-5xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => setActiveTab('dashboard')}
                className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800 hover:border-orange-500/50 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-colors"
              >
                <ArrowLeft size={15} className="text-orange-500" />
                <span>Retour au VPN</span>
              </button>

              <div className="flex items-center gap-2 text-xs font-semibold">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                    hotspotEnabled && isConnected
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                      : hotspotEnabled
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                      : 'bg-slate-100 dark:bg-[#13161F] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Wifi size={14} />
                  <span>
                    {hotspotEnabled && isConnected
                      ? 'Partage Hotspot actif'
                      : hotspotEnabled
                      ? 'Relais prêt (VPN déconnecté)'
                      : 'Partage désactivé'}
                  </span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left Card: Hotspot Relay Control */}
              <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-6 shadow-sm flex flex-col justify-between space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-center text-orange-500">
                      <Share2 size={18} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        Partage VPN par Hotspot
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Partagez votre tunnel chiffré avec un autre téléphone
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center py-4 space-y-4">
                  <button
                    onClick={toggleHotspotSharing}
                    className={`w-36 h-36 rounded-full flex flex-col items-center justify-center gap-2 transition-all duration-200 border-2 active:scale-[0.97] ${
                      hotspotEnabled
                        ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 border-emerald-300 text-white shadow-[0_12px_36px_rgba(16,185,129,0.28)]'
                        : 'bg-gradient-to-br from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-600 border-orange-300/60 text-white shadow-[0_10px_30px_rgba(255,121,0,0.25)]'
                    }`}
                  >
                    <Wifi size={34} />
                    <span className="text-[11px] font-bold uppercase tracking-wide">
                      {hotspotEnabled ? 'Partage Actif' : 'Activer Hotspot'}
                    </span>
                  </button>

                  {!isConnected && (
                    <div className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 text-center">
                      Le tunnel VPN est actuellement déconnecté. Connectez-vous sur le tableau de bord pour acheminer le trafic du 2e téléphone.
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-200/60 dark:divide-slate-800/70 text-xs tabular-nums">
                  <div className="flex justify-between items-center px-3.5 py-2.5">
                    <span className="text-slate-500 dark:text-slate-400">État du tunnel VPN</span>
                    <span className={`font-semibold ${isConnected ? 'text-emerald-500' : 'text-slate-500'}`}>
                      {isConnected ? 'Protégé' : 'Déconnecté'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center px-3.5 py-2.5">
                    <span className="text-slate-500 dark:text-slate-400">Relais local</span>
                    <span className="font-mono font-semibold text-orange-500">
                      0.0.0.0:{hotspotPort}
                    </span>
                  </div>
                  <div className="flex justify-between items-center px-3.5 py-2.5">
                    <span className="text-slate-500 dark:text-slate-400">Volume partagé</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      {formatBytes(hotspotRelayedBytes)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Card: Proxy Parameters & 2nd Phone Guide */}
              <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800/90 p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Smartphone size={18} className="text-orange-500" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Configuration pour l’autre téléphone
                    </h3>
                  </div>
                  <button
                    onClick={() =>
                      copyHotspotValue(
                        'Paramètres Hotspot',
                        `Proxy Orange VPN\nAdresse IP (Hôte) : ${hotspotIp}\nPort : ${hotspotPort}\nProtocole : ${hotspotProtocol}`
                      )
                    }
                    className="min-h-[34px] px-3 rounded-lg bg-orange-500/10 hover:bg-orange-500/15 text-orange-600 dark:text-orange-400 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    {copiedHotspotField === 'Paramètres Hotspot' ? <Check size={14} /> : <Copy size={14} />}
                    <span>Tout copier</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Adresse IP du Hotspot (Passerelle)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={hotspotIp}
                        onChange={(e) => {
                          setHotspotIp(e.target.value);
                          localStorage.setItem('orange_hotspot_ip', e.target.value);
                        }}
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs font-mono font-bold text-orange-600 dark:text-orange-400 focus:border-orange-500 focus:outline-none"
                      />
                      <button
                        onClick={() => copyHotspotValue('Adresse IP', hotspotIp)}
                        className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-[#1A1E29] text-slate-700 dark:text-slate-200 text-xs font-semibold"
                        title="Copier l'IP"
                      >
                        {copiedHotspotField === 'Adresse IP' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {['192.168.43.1', '192.168.49.1', '192.168.137.1'].map((ip) => (
                        <button
                          key={ip}
                          type="button"
                          onClick={() => {
                            setHotspotIp(ip);
                            localStorage.setItem('orange_hotspot_ip', ip);
                          }}
                          className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                            hotspotIp === ip
                              ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 font-bold'
                              : 'bg-slate-100 dark:bg-[#0E1118] text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {ip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Port Proxy & Protocole
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={hotspotPort}
                        onChange={(e) => {
                          setHotspotPort(e.target.value);
                          localStorage.setItem('orange_hotspot_port', e.target.value);
                        }}
                        className="w-24 min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 focus:border-orange-500 focus:outline-none"
                      />
                      <select
                        value={hotspotProtocol}
                        onChange={(e) => {
                          const proto = e.target.value === 'SOCKS5' ? 'SOCKS5' : 'HTTP';
                          setHotspotProtocol(proto);
                          localStorage.setItem('orange_hotspot_proto', proto);
                        }}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none"
                      >
                        <option value="HTTP">HTTP Proxy (Wi-Fi)</option>
                        <option value="SOCKS5">SOCKS5</option>
                      </select>
                      <button
                        onClick={() => copyHotspotValue('Port', hotspotPort)}
                        className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-[#1A1E29] text-slate-700 dark:text-slate-200 text-xs font-semibold"
                        title="Copier le port"
                      >
                        {copiedHotspotField === 'Port' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="font-bold text-slate-900 dark:text-white">
                    Comment connecter l’autre téléphone en 4 étapes :
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                    <li>
                      Activez le <strong>Point d’accès Wi-Fi (Hotspot)</strong> sur ce téléphone et connectez le 2e téléphone dessus.
                    </li>
                    <li>
                      Connectez <strong>Orange VPN</strong> sur ce téléphone puis activez <strong>Partager Hotspot</strong>.
                    </li>
                    <li>
                      Sur le 2e téléphone : <strong>Paramètres Wi-Fi → Réseau connecté → Modifier → Options avancées → Proxy : Manuel</strong>.
                    </li>
                    <li>
                      Saisissez Hôte : <code className="font-mono font-bold text-orange-500">{hotspotIp}</code> et Port :{' '}
                      <code className="font-mono font-bold text-emerald-500">{hotspotPort}</code>, puis validez.
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Bottom-Right Floating Hotspot Share Button */}
      {activeTab !== 'hotspot' && (
        <button
          onClick={() => setActiveTab('hotspot')}
          aria-label="Partager la connexion VPN via Hotspot"
          title="Partager la connexion VPN via Hotspot"
          className={`fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 min-h-[48px] px-4 py-2.5 rounded-full font-bold text-xs text-white shadow-xl flex items-center gap-2 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/40 ${
            hotspotEnabled
              ? 'bg-emerald-600 hover:bg-emerald-500 shadow-[0_8px_24px_rgba(16,185,129,0.38)]'
              : 'bg-orange-500 hover:bg-orange-600 shadow-[0_8px_24px_rgba(255,121,0,0.38)]'
          }`}
        >
          <Wifi size={17} />
          <span>{hotspotEnabled ? 'Hotspot Actif' : 'Partager VPN'}</span>
        </button>
      )}

      {/* Clean Minimal Footer */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 font-medium">
          <RoundAppLogo size={18} isConnected={isConnected} />
          <span>Orange VPN · Propulsé par @kcorp-tech</span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="https://wa.me/237687960259"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-orange-500 transition-colors"
          >
            Contact DEV
          </a>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (<= 64px height, <= 15% mobile viewport) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#0E1118]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
        aria-label="Navigation mobile"
      >
        {[
          { id: 'panel', label: 'Panel VPS', icon: Server },
          { id: 'dashboard', label: 'Client', icon: Shield },
          { id: 'generator', label: 'Clé AES', icon: Key },
          { id: 'logs', label: 'Journaux', icon: Terminal },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as NavTab)}
              className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-orange-600 dark:text-orange-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ================================================================ */}
      {/* MODAL 1: Mandatory Onboarding & Welcome Experience               */}
      {/* ================================================================ */}
      {showMandatoryNameModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex flex-col items-center text-center space-y-2.5">
              <RoundAppLogo size={60} isConnected={isConnected} className="shadow-[0_10px_28px_rgba(255,121,0,0.30)]" />
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
                Bienvenue sur Orange VPN
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tunnel chiffré haute performance · @kcorp-tech
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-2xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200/80 dark:border-slate-800 text-xs">
              <div className="flex items-start gap-3 p-3.5">
                <Zap size={16} className="text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Configuration automatique
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Extraction instantanée de vos liens VLESS, VMess, Trojan ou clés Orange AES.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3.5">
                <Database size={16} className="text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Suivi intelligent du forfait
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Alertes automatiques tous les 200 Mo consommés et rappels quotidiens d’expiration.
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveMandatoryName} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Votre prénom ou nom (requis pour vos alertes)
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => {
                      setNameInput(e.target.value);
                      if (nameError) setNameError('');
                    }}
                    placeholder="Ex: Jean-Paul, Alain..."
                    className="w-full min-h-[44px] bg-slate-50 dark:bg-[#0E1118] text-sm text-slate-900 dark:text-white pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-orange-500 focus:outline-none transition-colors"
                    autoFocus
                  />
                </div>
                {nameError && (
                  <p className="mt-1.5 text-xs text-red-500 font-medium">{nameError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <span>Activer mon espace sécurisé</span>
                <ChevronRight size={16} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL 1B: Welcome & Support Guide (Re-openable anytime)          */}
      {/* ================================================================ */}
      {showWelcomeModal && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setShowWelcomeModal(false)}
        >
          <div
            className="bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowWelcomeModal(false)}
              className="absolute top-4 right-4 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full bg-slate-100 dark:bg-[#1A1E29] hover:bg-slate-200 dark:hover:bg-[#242938] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 transition-colors"
              aria-label="Fermer"
              title="Fermer"
            >
              <X size={18} />
            </button>

            <div className="flex flex-col items-center text-center space-y-2 pt-1">
              <RoundAppLogo size={58} isConnected={isConnected} className="shadow-[0_10px_28px_rgba(255,121,0,0.30)]" />
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Bienvenue sur Orange VPN
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                Votre client réseau chiffré, rapide et simple d’utilisation, propulsé par <strong className="text-orange-500">@kcorp-tech</strong>.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="font-bold text-slate-900 dark:text-white">Démarrage rapide</div>
              <p>
                1. Envoyez votre identifiant appareil (<code className="text-orange-500">OR-XXXX-XXXX</code>) à l’administrateur pour activer votre accès.
              </p>
              <p>
                2. Votre configuration est poussée automatiquement depuis le panel administrateur (aucune importation manuelle).
              </p>
              <p>
                3. Touchez le logo rond central pour ouvrir votre tunnel chiffré.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="https://wa.me/237687960259"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle size={15} />
                <span>Support DEV</span>
              </a>
              <a
                href="https://chat.whatsapp.com/GtBg9UmAV0k0ZwyfA07NkX?s=cl&p=a&mlu=4&ilr=4&iam=2"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1A1E29] hover:bg-slate-200 dark:hover:bg-[#232838] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Users size={15} className="text-emerald-500" />
                <span>Groupe WhatsApp</span>
              </a>
            </div>

            <button
              onClick={() => setShowWelcomeModal(false)}
              className="w-full min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <X size={16} />
              <span>Fermer</span>
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL 2: 200 Mo Consumption Alert                                */}
      {/* ================================================================ */}
      {consumptionAlertData && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#13161F] border border-orange-500/40 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Rappel de consommation
            </h3>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-left space-y-2 text-xs">
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                Cher <strong className="text-orange-500">{userName || 'Client'}</strong>, vous venez de consommer <strong>200 Mo</strong> supplémentaires sur votre forfait.
              </p>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">Total consommé</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {consumptionAlertData.consumedMb} Mo
                </span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">Volume restant</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {consumptionAlertData.remainingGb} Go
                </span>
              </div>
            </div>
            <button
              onClick={() => setConsumptionAlertData(null)}
              className="w-full min-h-[42px] bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs rounded-xl transition-colors"
            >
              Compris, continuer
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL 3: Daily Expiration Alert                                  */}
      {/* ================================================================ */}
      {expiryAlertData && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#13161F] border border-amber-500/40 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <Calendar size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Échéance de votre forfait
            </h3>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-left space-y-2 text-xs">
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                Cher <strong className="text-orange-500">{userName}</strong>, votre forfait Orange VPN expire le{' '}
                <strong>{expiryAlertData.expiryDateFormatted}</strong>{' '}
                {expiryAlertData.daysRemaining <= 0 ? (
                  <span className="text-red-500 font-semibold">(Expiré aujourd’hui)</span>
                ) : (
                  <span className="text-amber-500 font-semibold">(dans {expiryAlertData.daysRemaining} jour(s))</span>
                )}.
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Pensez à renouveler votre abonnement pour éviter toute interruption de connexion.
              </p>
            </div>
            <button
              onClick={() => setExpiryAlertData(null)}
              className="w-full min-h-[42px] bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs rounded-xl transition-colors"
            >
              OK, j’ai noté
            </button>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL 4: Remote GitHub Broadcast                                 */}
      {/* ================================================================ */}
      {showBroadcastModal && activeBroadcast && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#13161F] border border-orange-500/40 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 relative">
            <button
              onClick={() => {
                setShowBroadcastModal(false);
                if (activeBroadcast.id) {
                  localStorage.setItem('orange_last_broadcast_seen', activeBroadcast.id);
                }
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Fermer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-orange-500 text-xs font-semibold">
              <Radio size={18} />
              <span>Annonce officielle Orange VPN</span>
            </div>

            <h3 className="text-base font-bold text-slate-900 dark:text-white">{activeBroadcast.title}</h3>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {activeBroadcast.message}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Canal GitHub</span>
              <span>{new Date(activeBroadcast.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>

            <div className="flex gap-2">
              {activeBroadcast.actionUrl && (
                <a
                  href={activeBroadcast.actionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[40px] rounded-xl bg-slate-100 dark:bg-[#1A1E29] text-slate-800 dark:text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5"
                >
                  <ExternalLink size={14} />
                  <span>{activeBroadcast.actionLabel || 'Ouvrir'}</span>
                </a>
              )}
              <button
                onClick={() => {
                  setShowBroadcastModal(false);
                  if (activeBroadcast.id) {
                    localStorage.setItem('orange_last_broadcast_seen', activeBroadcast.id);
                  }
                }}
                className="flex-1 min-h-[40px] bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs rounded-xl transition-colors"
              >
                J’ai lu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL 5: Remote App Update Available                             */}
      {/* ================================================================ */}
      {showUpdateModal && availableUpdate && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#13161F] border border-emerald-500/40 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 relative">
            <button
              onClick={() => {
                setShowUpdateModal(false);
                sessionStorage.setItem(`ignored_update_${availableUpdate.currentVersion}`, 'true');
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              aria-label="Fermer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <Download size={18} />
              <span>Mise à jour disponible</span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Orange VPN v{availableUpdate.currentVersion}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Version installée : v{APP_VERSION}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              <div className="font-semibold text-orange-500 mb-1">Notes de version</div>
              <p>{availableUpdate.releaseNotes}</p>
            </div>

            <div className="flex gap-2">
              {!availableUpdate.forceUpdate && (
                <button
                  onClick={() => {
                    setShowUpdateModal(false);
                    sessionStorage.setItem(`ignored_update_${availableUpdate.currentVersion}`, 'true');
                  }}
                  className="flex-1 min-h-[42px] bg-slate-100 dark:bg-[#1A1E29] text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl"
                >
                  Plus tard
                </button>
              )}
              <a
                href={availableUpdate.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[42px] bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5"
              >
                <Download size={14} />
                <span>Télécharger</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL 6: Notification Center                                     */}
      {/* ================================================================ */}
      {showNotificationDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-md w-full shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-orange-500" />
                <h4 className="font-bold text-slate-900 dark:text-white text-base">
                  Notifications ({notifications.length})
                </h4>
              </div>
              <button
                onClick={() => setShowNotificationDrawer(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {notifications.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">
                  Aucune notification pour le moment.
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1118] border border-slate-200/80 dark:border-slate-800 space-y-1 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-orange-600 dark:text-orange-400">{item.title}</span>
                      <span className="text-[11px] text-slate-400 tabular-nums">{item.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.message}</p>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
              <button
                onClick={() => setNotifications([])}
                className="flex-1 min-h-[40px] bg-slate-100 dark:bg-[#1A1E29] text-slate-600 dark:text-slate-300 font-semibold text-xs rounded-xl"
              >
                Tout effacer
              </button>
              <button
                onClick={() => {
                  sendSystemNotification(
                    'Orange VPN • Notification test',
                    `Bonjour ${userName || 'Client'}, les notifications système sont opérationnelles.`
                  );
                  playChime('success');
                  showToast('Notification de test envoyée.');
                }}
                className="flex-1 min-h-[40px] bg-orange-500/10 hover:bg-orange-500/15 text-orange-600 dark:text-orange-400 font-semibold text-xs rounded-xl border border-orange-500/30"
              >
                Tester une alerte
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL 7: Vortex Pro Settings & Split Tunneling Apps              */}
      {/* ================================================================ */}
      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          userName={userName}
          onUserNameChange={setUserName}
          onSaveUserName={() => {
            safeStorageSet('orange_user_name', userName.trim());
            showToast('Profil mis à jour.');
          }}
          installationId={installationId}
          copiedId={copiedId}
          onCopyId={copyAppId}
          expiryDate={expiryDate}
          onExpiryDateChange={(val) => {
            setExpiryDate(val);
            safeStorageSet('orange_expiry_date', val);
            showToast('Date d’expiration mise à jour.');
          }}
          totalQuotaGb={totalQuotaGb}
          onTotalQuotaGbChange={(val) => {
            setTotalQuotaGb(val);
            safeStorageSet('orange_total_quota_gb', val.toString());
          }}
          formatQuotaLabel={formatQuotaLabel}
          themeMode={themeMode}
          onThemeModeChange={setThemeMode}
          settings={advancedSettings}
          onUpdateSettings={(patch) => {
            updateAdvancedSettings(patch);
            if (patch.dnsServer) showToast(`DNS chiffré défini sur ${patch.dnsServer}.`);
            if (patch.mtu) showToast(`Taille MTU définie sur ${patch.mtu}.`);
          }}
          onTestNotification={() => {
            sendSystemNotification(
              'Orange VPN • Notification Bouclier',
              `Protégé (${isConnected ? `↓${formatSpeed(downloadSpeed)} ↑${formatSpeed(uploadSpeed)}` : 'En veille'}) — VLESS / VMess actif.`
            );
            playChime('success');
            showToast('Notification bouclier envoyée.');
          }}
          onResetStats={() => {
            totalTrafficBytesRef.current = 0;
            setTotalTrafficBytes(0);
            setLastMilestone200Mb(0);
            safeStorageSet('orange_traffic_bytes', '0');
            safeStorageSet('orange_last_milestone_200mb', '0');
            setUploadSeries(Array(60).fill(0));
            setDownloadSeries(Array(60).fill(0));
            addLog('Statistiques locales réinitialisées');
            showToast('Compteur de trafic local réinitialisé.');
          }}
          appVersion={APP_VERSION}
        />
      )}

      {/* ================================================================ */}
      {/* MODAL 8: Manual Paste Config                                     */}
      {/* ================================================================ */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#13161F] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <RoundAppLogo size={26} isConnected={isConnected} />
                <h4 className="font-bold text-slate-900 dark:text-white text-base">
                  Importer une configuration
                </h4>
              </div>
              <button
                onClick={() => setShowPasteModal(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Collez votre lien VLESS, VMess, Trojan ou clé chiffrée Orange ci-dessous :
            </p>
            <textarea
              value={manualInputText}
              onChange={(e) => setManualInputText(e.target.value)}
              placeholder="vless://... ou orange://config/..."
              rows={4}
              className="w-full bg-slate-50 dark:bg-[#0E1118] text-xs font-mono text-slate-900 dark:text-white p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:border-orange-500 transition-colors resize-none"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setShowPasteModal(false)}
                className="flex-1 min-h-[42px] rounded-xl bg-slate-100 dark:bg-[#1A1E29] text-slate-700 dark:text-slate-300 font-semibold text-xs"
              >
                Annuler
              </button>
              <button
                onClick={() => applyConfig(manualInputText)}
                className="flex-1 min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs transition-colors"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
