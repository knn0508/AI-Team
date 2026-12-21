import { Shield, Sparkles, Star, Zap } from 'lucide-react';

export type MascotPreset = 'qartal_gold' | 'simsek_cyan' | 'ulduz_violet' | 'qala_emerald';

export interface AvatarProps {
  name: string;
  preset?: MascotPreset;
  size?: 'sm' | 'md' | 'lg';
  levelBadge?: number;
}

const PRESET_STYLES: Record<MascotPreset, { bg: string; labelAz: string }> = {
  qartal_gold: { bg: 'bg-[#FFE15A] text-[#14204A] border-[#E6C739]', labelAz: 'Qızıl Qartal' },
  simsek_cyan: { bg: 'bg-[#CFFAFE] text-[#0E7490] border-[#A5F3FC]', labelAz: 'Şimşək' },
  ulduz_violet: { bg: 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]', labelAz: 'Ulduz' },
  qala_emerald: {
    bg: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
    labelAz: 'Qala Mühafizəçisi',
  },
};

const SIZE_MAP = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EQ';
  if (parts.length === 1) return (parts[0] ?? 'EQ').slice(0, 2).toLocaleUpperCase('az-AZ');
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toLocaleUpperCase('az-AZ');
}

function renderMascotIcon(preset: MascotPreset) {
  switch (preset) {
    case 'qartal_gold':
      return <Sparkles className="h-5 w-5" aria-hidden="true" />;
    case 'simsek_cyan':
      return <Zap className="h-5 w-5" aria-hidden="true" />;
    case 'ulduz_violet':
      return <Star className="h-5 w-5" aria-hidden="true" />;
    case 'qala_emerald':
      return <Shield className="h-5 w-5" aria-hidden="true" />;
  }
}

export function Avatar({ name, preset, size = 'md', levelBadge }: AvatarProps) {
  const presetConfig = preset ? PRESET_STYLES[preset] : null;

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      <div
        role="img"
        aria-label={presetConfig ? `${name} (${presetConfig.labelAz})` : name}
        className={[
          'inline-flex items-center justify-center rounded-2xl border font-bold select-none',
          SIZE_MAP[size],
          presetConfig ? presetConfig.bg : 'bg-[#14204A] text-white border-[#263B7A]',
        ].join(' ')}
      >
        {preset ? renderMascotIcon(preset) : getInitials(name)}
      </div>

      {levelBadge !== undefined && (
        <span
          title={`Səviyyə ${levelBadge}`}
          className="font-mono-tabular absolute -right-1.5 -bottom-1.5 rounded-full border border-[#14204A] bg-[#FFE15A] px-1.5 py-0.2 text-[10px] font-bold text-[#14204A]"
        >
          S{levelBadge}
        </span>
      )}
    </div>
  );
}
