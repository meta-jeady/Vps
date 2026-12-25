import React, { useMemo, useState } from 'react';
import {
  X,
  User,
  Palette,
  Layers,
  Shield,
  Sliders,
  Search,
  Copy,
  Check,
  Sun,
  Droplet,
  Bell,
  RotateCcw,
  Globe,
  MessageCircle,
  Play,
  CreditCard,
  Send,
  Camera,
  Music,
  Mail,
  MapPin,
  ShoppingBag,
  Video,
  Share2,
  Gamepad2,
  Lock,
  Wifi,
  Zap,
  ShieldCheck,
} from 'lucide-react';

export interface SplitTunnelApp {
  packageName: string;
  name: string;
  category: 'Messagerie' | 'Réseaux' | 'Streaming' | 'Finance' | 'Navigateur' | 'Système';
  iconKey:
    | 'whatsapp'
    | 'telegram'
    | 'chrome'
    | 'youtube'
    | 'tiktok'
    | 'instagram'
    | 'facebook'
    | 'netflix'
    | 'spotify'
    | 'gmail'
    | 'maps'
    | 'playstore'
    | 'orangemoney'
    | 'momo'
    | 'zoom'
    | 'x'
    | 'snapchat'
    | 'discord';
  accent: string;
}

export const SPLIT_TUNNEL_APPS: SplitTunnelApp[] = [
  { packageName: 'com.whatsapp', name: 'WhatsApp', category: 'Messagerie', iconKey: 'whatsapp', accent: '#25D366' },
  { packageName: 'org.telegram.messenger', name: 'Telegram', category: 'Messagerie', iconKey: 'telegram', accent: '#229ED9' },
  { packageName: 'com.android.chrome', name: 'Google Chrome', category: 'Navigateur', iconKey: 'chrome', accent: '#4285F4' },
  { packageName: 'com.google.android.youtube', name: 'YouTube', category: 'Streaming', iconKey: 'youtube', accent: '#FF0000' },
  { packageName: 'com.zhiliaoapp.musically', name: 'TikTok', category: 'Réseaux', iconKey: 'tiktok', accent: '#0EA5E9' },
  { packageName: 'com.instagram.android', name: 'Instagram', category: 'Réseaux', iconKey: 'instagram', accent: '#E1306C' },
  { packageName: 'com.facebook.katana', name: 'Facebook', category: 'Réseaux', iconKey: 'facebook', accent: '#1877F2' },
  { packageName: 'com.netflix.mediaclient', name: 'Netflix', category: 'Streaming', iconKey: 'netflix', accent: '#E50914' },
  { packageName: 'com.spotify.music', name: 'Spotify', category: 'Streaming', iconKey: 'spotify', accent: '#1DB954' },
  { packageName: 'com.google.android.gm', name: 'Gmail', category: 'Système', iconKey: 'gmail', accent: '#EA4335' },
  { packageName: 'com.google.android.apps.maps', name: 'Google Maps', category: 'Système', iconKey: 'maps', accent: '#34A853' },
  { packageName: 'com.android.vending', name: 'Google Play Store', category: 'Système', iconKey: 'playstore', accent: '#00A1F1' },
  { packageName: 'com.orange.myorange.ocm', name: 'Orange Money', category: 'Finance', iconKey: 'orangemoney', accent: '#FF7900' },
  { packageName: 'com.mtn.momo', name: 'MTN MoMo', category: 'Finance', iconKey: 'momo', accent: '#F59E0B' },
  { packageName: 'us.zoom.videomeetings', name: 'Zoom', category: 'Messagerie', iconKey: 'zoom', accent: '#2D8CFF' },
  { packageName: 'com.twitter.android', name: 'X (Twitter)', category: 'Réseaux', iconKey: 'x', accent: '#64748B' },
  { packageName: 'com.snapchat.android', name: 'Snapchat', category: 'Réseaux', iconKey: 'snapchat', accent: '#EAB308' },
  { packageName: 'com.discord', name: 'Discord', category: 'Messagerie', iconKey: 'discord', accent: '#5865F2' },
];

const renderAppIcon = (iconKey: SplitTunnelApp['iconKey']) => {
  const props = { size: 16, strokeWidth: 2.1 };
  switch (iconKey) {
    case 'whatsapp':
      return <MessageCircle {...props} />;
    case 'telegram':
      return <Send {...props} />;
    case 'chrome':
      return <Globe {...props} />;
    case 'youtube':
      return <Play {...props} />;
    case 'tiktok':
      return <Music {...props} />;
    case 'instagram':
      return <Camera {...props} />;
    case 'facebook':
      return <Share2 {...props} />;
    case 'netflix':
      return <Video {...props} />;
    case 'spotify':
      return <Music {...props} />;
    case 'gmail':
      return <Mail {...props} />;
    case 'maps':
      return <MapPin {...props} />;
    case 'playstore':
      return <ShoppingBag {...props} />;
    case 'orangemoney':
    case 'momo':
      return <CreditCard {...props} />;
    case 'zoom':
      return <Video {...props} />;
    case 'x':
      return <Share2 {...props} />;
    case 'snapchat':
      return <Camera {...props} />;
    case 'discord':
      return <Gamepad2 {...props} />;
    default:
      return <Globe {...props} />;
  }
};

type SettingsSection = 'general' | 'apps' | 'network' | 'alerts';

export interface VpnAdvancedSettings {
  killSwitch: boolean;
  autoReconnect: boolean;
  liveSpeedNotif: boolean;
  quotaAlerts200Mb: boolean;
  dnsServer: '1.1.1.1' | '8.8.8.8' | '9.9.9.9';
  mtu: 1400 | 1420 | 1500;
  splitTunnelMode: 'bypass' | 'only';
  excludedApps: string[];
}

interface SettingsModalProps {
  onClose: () => void;
  userName: string;
  onUserNameChange: (v: string) => void;
  onSaveUserName: () => void;
  installationId: string;
  copiedId: boolean;
  onCopyId: () => void;
  expiryDate: string;
  onExpiryDateChange: (val: string) => void;
  totalQuotaGb: number;
  onTotalQuotaGbChange: (val: number) => void;
  formatQuotaLabel: (gb: number) => string;
  themeMode: 'white' | 'blue';
  onThemeModeChange: (m: 'white' | 'blue') => void;
  settings: VpnAdvancedSettings;
  onUpdateSettings: (patch: Partial<VpnAdvancedSettings>) => void;
  onTestNotification: () => void;
  onResetStats: () => void;
  appVersion: string;
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
      checked ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
    }`}
  >
    <span
      className={`inline-block h-4.5 w-4.5 h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform duration-200 ${
        checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
      }`}
    />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  userName,
  onUserNameChange,
  onSaveUserName,
  installationId,
  copiedId,
  onCopyId,
  expiryDate,
  onExpiryDateChange,
  totalQuotaGb,
  onTotalQuotaGbChange,
  formatQuotaLabel,
  themeMode,
  onThemeModeChange,
  settings,
  onUpdateSettings,
  onTestNotification,
  onResetStats,
  appVersion,
}) => {
  const [section, setSection] = useState<SettingsSection>('apps');
  const [appQuery, setAppQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Toutes');

  const categories = useMemo(
    () => ['Toutes', ...Array.from(new Set(SPLIT_TUNNEL_APPS.map((a) => a.category)))],
    []
  );

  const filteredApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    return SPLIT_TUNNEL_APPS.filter((app) => {
      if (categoryFilter !== 'Toutes' && app.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [appQuery, categoryFilter]);

  const protectedCount = useMemo(() => {
    if (settings.splitTunnelMode === 'bypass') {
      return SPLIT_TUNNEL_APPS.length - settings.excludedApps.length;
    }
    return settings.excludedApps.length;
  }, [settings.splitTunnelMode, settings.excludedApps]);

  const isAppProtected = (pkg: string) => {
    const inList = settings.excludedApps.includes(pkg);
    return settings.splitTunnelMode === 'bypass' ? !inList : inList;
  };

  const toggleApp = (pkg: string) => {
    const exists = settings.excludedApps.includes(pkg);
    const next = exists
      ? settings.excludedApps.filter((p) => p !== pkg)
      : [...settings.excludedApps, pkg];
    onUpdateSettings({ excludedApps: next });
  };

  const protectAllApps = () => {
    onUpdateSettings({
      excludedApps:
        settings.splitTunnelMode === 'bypass'
          ? []
          : SPLIT_TUNNEL_APPS.map((a) => a.packageName),
    });
  };

  const bypassAllApps = () => {
    onUpdateSettings({
      excludedApps:
        settings.splitTunnelMode === 'bypass'
          ? SPLIT_TUNNEL_APPS.map((a) => a.packageName)
          : [],
    });
  };

  const tabs: { id: SettingsSection; label: string; icon: React.ReactNode }[] = [
    { id: 'general', label: 'Profil', icon: <User size={14} /> },
    { id: 'apps', label: 'Applications', icon: <Layers size={14} /> },
    { id: 'network', label: 'Réseau', icon: <Sliders size={14} /> },
    { id: 'alerts', label: 'Alertes', icon: <Bell size={14} /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Paramètres Vortex Orange VPN"
    >
      <div className="bg-white dark:bg-[#0C1F42] border border-slate-200 dark:border-slate-700/80 rounded-3xl max-w-2xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/12 border border-orange-500/25 flex items-center justify-center text-orange-500 shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base tracking-tight">
                Paramètres Orange VPN
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Mode VLESS / VMess · Configuration Vortex v{appVersion}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les paramètres"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#132C5B] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800/80 overflow-x-auto no-scrollbar">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#08152C] border border-slate-200/70 dark:border-slate-800 min-w-full sm:min-w-0">
            {tabs.map((t) => {
              const active = section === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSection(t.id)}
                  className={`flex-1 sm:flex-initial min-h-[36px] px-3.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-[#132C5B] text-orange-600 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                  {t.id === 'apps' && (
                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {protectedCount}/{SPLIT_TUNNEL_APPS.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {section === 'general' && (
            <>
              {/* Profile Name */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <User size={14} className="text-orange-500" />
                  <span>Nom de l’utilisateur</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => onUserNameChange(e.target.value)}
                    placeholder="Entrez votre nom"
                    className="flex-1 min-h-[42px] bg-white dark:bg-[#0C1F42] text-sm text-slate-900 dark:text-white px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={onSaveUserName}
                    className="px-4 min-h-[42px] bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    Sauver
                  </button>
                </div>
              </div>

              {/* Device ID */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Identifiant unique de cet appareil
                  </div>
                  <div className="font-mono text-sm font-extrabold text-orange-600 dark:text-orange-400 mt-0.5 tracking-wider">
                    {installationId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCopyId}
                  className="min-h-[38px] px-3.5 bg-orange-500/12 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copiedId ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedId ? 'Copié' : 'Copier'}</span>
                </button>
              </div>

              {/* Theme Picker: Palette Vert + Bleu + Blanc */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#081F33] border border-slate-200/80 dark:border-sky-900/60 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Palette size={14} className="text-emerald-500" />
                    <span>Thème Vert · Bleu · Blanc</span>
                  </div>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 ring-1 ring-black/10" />
                    <span className="w-3 h-3 rounded-full bg-sky-600 ring-1 ring-black/10" />
                    <span className="w-3 h-3 rounded-full bg-white ring-1 ring-slate-300" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onThemeModeChange('white')}
                    className={`min-h-[46px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      themeMode === 'white'
                        ? 'bg-gradient-to-r from-emerald-50 via-white to-sky-50 border-emerald-500 text-sky-900 shadow-sm ring-2 ring-emerald-500/20'
                        : 'bg-white/70 dark:bg-[#0C2942] border-slate-200 dark:border-sky-800/70 text-slate-600 dark:text-slate-200'
                    }`}
                  >
                    <Sun size={15} className="text-emerald-500" />
                    <span>Clair</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onThemeModeChange('blue')}
                    className={`min-h-[46px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      themeMode === 'blue'
                        ? 'bg-gradient-to-r from-emerald-600 to-sky-700 border-emerald-400 text-white shadow-sm ring-2 ring-emerald-400/25'
                        : 'bg-emerald-50/70 dark:bg-[#0C2942] border-sky-200 dark:border-sky-800/70 text-sky-900 dark:text-slate-200'
                    }`}
                  >
                    <Droplet size={15} className={themeMode === 'blue' ? 'text-white' : 'text-sky-600'} />
                    <span>Nuit</span>
                  </button>
                </div>
              </div>

              {/* Subscription & Quota */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Date d’expiration
                  </div>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => onExpiryDateChange(e.target.value)}
                    className="w-full min-h-[40px] bg-white dark:bg-[#0C1F42] text-xs text-slate-900 dark:text-white px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    <span>Quota forfait</span>
                    <span className="text-orange-500 font-mono">{formatQuotaLabel(totalQuotaGb)}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    step="1"
                    value={totalQuotaGb}
                    onChange={(e) => onTotalQuotaGbChange(parseFloat(e.target.value))}
                    className="w-full accent-orange-500 mt-2"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'apps' && (
            <div className="space-y-4">
              {/* Summary Bar */}
              <div className="p-4 rounded-2xl bg-emerald-500/8 dark:bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Shield size={15} className="text-emerald-500" />
                    <span>
                      {protectedCount} application{protectedCount > 1 ? 's' : ''} sur{' '}
                      {SPLIT_TUNNEL_APPS.length} protégée{protectedCount > 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {settings.splitTunnelMode === 'bypass'
                      ? 'Toutes les apps cochées passent par le tunnel chiffré Orange VPN.'
                      : 'Seules les apps sélectionnées passent par le tunnel Orange VPN.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={protectAllApps}
                    className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    Tout protéger
                  </button>
                  <button
                    type="button"
                    onClick={bypassAllApps}
                    className="min-h-[34px] px-2.5 rounded-lg bg-white dark:bg-[#132C5B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    Tout exclure
                  </button>
                </div>
              </div>

              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#08152C] border border-slate-200/70 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ splitTunnelMode: 'bypass', excludedApps: [] })}
                  className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                    settings.splitTunnelMode === 'bypass'
                      ? 'bg-white dark:bg-[#132C5B] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Exclure la sélection
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ splitTunnelMode: 'only', excludedApps: [] })}
                  className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                    settings.splitTunnelMode === 'only'
                      ? 'bg-white dark:bg-[#132C5B] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  VPN uniquement sur sélection
                </button>
              </div>

              {/* Search + Category Filter */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={appQuery}
                    onChange={(e) => setAppQuery(e.target.value)}
                    placeholder="Rechercher une application (WhatsApp, Chrome, Orange Money...)"
                    className="w-full min-h-[40px] pl-10 pr-3.5 bg-slate-50 dark:bg-[#08152C] text-xs text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-700 focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`min-h-[30px] px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        categoryFilter === cat
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-100 dark:bg-[#08152C] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Real Interactive Applications List */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden bg-white dark:bg-[#08152C]">
                {filteredApps.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Aucune application ne correspond à « {appQuery} ».
                  </div>
                ) : (
                  filteredApps.map((app) => {
                    const protectedApp = isAppProtected(app.packageName);
                    return (
                      <div
                        key={app.packageName}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-[#0F244A]/60 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
                            style={{ backgroundColor: app.accent }}
                          >
                            {renderAppIcon(app.iconKey)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {app.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              <span>{app.category}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono text-[10px]">{app.packageName}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`hidden sm:inline text-[11px] font-semibold ${
                              protectedApp
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {protectedApp ? 'Protégée' : 'Directe'}
                          </span>
                          <ToggleSwitch
                            checked={protectedApp}
                            onChange={() => toggleApp(app.packageName)}
                            label={`${app.name} via Orange VPN`}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {section === 'network' && (
            <div className="space-y-3">
              {/* Fixed Mode Banner */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/12 text-orange-500 flex items-center justify-center shrink-0">
                    <Zap size={17} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Moteur de tunnel unique
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Optimisé exclusivement pour VLESS / VMess (Xray Core)
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400 whitespace-nowrap shrink-0">
                  VLESS / VMess
                </span>
              </div>

              {/* Kill Switch */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Lock size={17} className="text-emerald-500 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Kill Switch anti-fuite
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bloque le trafic si la connexion VPN se coupe brutalement
                    </div>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.killSwitch}
                  onChange={(v) => onUpdateSettings({ killSwitch: v })}
                  label="Activer le Kill Switch"
                />
              </div>

              {/* Auto Reconnect */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Wifi size={17} className="text-sky-500 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Reconnexion automatique
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Relance le tunnel lors du passage Wi-Fi ↔ Données mobiles
                    </div>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.autoReconnect}
                  onChange={(v) => onUpdateSettings({ autoReconnect: v })}
                  label="Activer la reconnexion automatique"
                />
              </div>

              {/* DNS Selector */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Serveur DNS chiffré
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { ip: '1.1.1.1' as const, label: 'Cloudflare' },
                    { ip: '8.8.8.8' as const, label: 'Google' },
                    { ip: '9.9.9.9' as const, label: 'Quad9' },
                  ].map((dns) => (
                    <button
                      key={dns.ip}
                      type="button"
                      onClick={() => onUpdateSettings({ dnsServer: dns.ip })}
                      className={`min-h-[48px] px-2.5 py-2 rounded-xl border text-center transition-colors ${
                        settings.dnsServer === dns.ip
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-white dark:bg-[#0C1F42] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold">{dns.label}</div>
                      <div className="font-mono text-[10px] opacity-85">{dns.ip}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* MTU Selector */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Taille MTU du tunnel
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    1420 recommandé pour la stabilité mobile 4G/5G
                  </div>
                </div>
                <div className="inline-flex gap-1 p-1 rounded-xl bg-white dark:bg-[#0C1F42] border border-slate-200 dark:border-slate-700">
                  {([1400, 1420, 1500] as const).map((mtuVal) => (
                    <button
                      key={mtuVal}
                      type="button"
                      onClick={() => onUpdateSettings({ mtu: mtuVal })}
                      className={`min-h-[32px] px-3 rounded-lg font-mono text-xs font-bold transition-colors ${
                        settings.mtu === mtuVal
                          ? 'bg-orange-500 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {mtuVal}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'alerts' && (
            <div className="space-y-3">
              {/* Live Speed Notification Toggle */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={18} className="text-emerald-500 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Débit en direct dans la notification
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Affiche l’icône bouclier avec vitesse ↓ / ↑ dans la barre système
                    </div>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.liveSpeedNotif}
                  onChange={(v) => onUpdateSettings({ liveSpeedNotif: v })}
                  label="Afficher le débit en direct dans la notification"
                />
              </div>

              {/* 200 MB Alerts */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#08152C] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Bell size={17} className="text-orange-500 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Alertes de consommation (200 Mo)
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Notification automatique à chaque tranche de 200 Mo utilisés
                    </div>
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.quotaAlerts200Mb}
                  onChange={(v) => onUpdateSettings({ quotaAlerts200Mb: v })}
                  label="Activer les alertes 200 Mo"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onTestNotification}
                  className="min-h-[42px] px-4 rounded-xl bg-orange-500/12 hover:bg-orange-500/20 border border-orange-500/30 text-orange-600 dark:text-orange-400 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck size={15} />
                  <span>Tester la notification bouclier</span>
                </button>
                <button
                  type="button"
                  onClick={onResetStats}
                  className="min-h-[42px] px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw size={15} />
                  <span>Réinitialiser le trafic local</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Orange VPN v{appVersion} · @kcorp-tech</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-4 rounded-lg bg-slate-900 dark:bg-orange-500 text-white text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            Terminé
          </button>
        </div>
      </div>
    </div>
  );
};
