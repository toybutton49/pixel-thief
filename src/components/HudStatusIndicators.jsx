import React from 'react';
import { Footprints, Save } from 'lucide-react';

export function HudStaminaMeter({ hud, percentage }) {
  return (
    <div
      className="flex items-center gap-1.5"
      title={hud.sprintExhausted ? 'Sprint exhausted; recover while walking' : 'Sprint stamina'}
      data-testid="stamina-meter"
    >
      <Footprints
        className={`w-3.5 h-3.5 shrink-0 ${
          hud.sprintExhausted ? 'text-[#EF4444]' : 'text-[#FBBF24]'
        }`}
      />
      <div className="flex-1 h-1.5 bg-[#0B1220] border border-[#334155] overflow-hidden">
        <div
          className={`h-full transition-all duration-150 ${
            hud.sprintExhausted ? 'bg-[#EF4444]' : 'bg-[#FBBF24]'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="text-[10px] font-mono font-bold text-[#FDE68A] tabular-nums w-8 text-right">
        {hud.sprintExhausted ? 'LOW' : hud.stamina}
      </span>
    </div>
  );
}

export function HudCheckpointStatus({ hud }) {
  if (!hud.lastCheckpointAt) return null;
  const sessionOnly = hud.lastCheckpointPersistent === false;
  const status = sessionOnly
    ? 'SESSION SAVE'
    : hud.lastCheckpointKind === 'manual'
      ? 'SAVED'
      : 'AUTOSAVED';
  const time = new Date(hud.lastCheckpointAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`hud-plaque px-2 py-1 flex items-center gap-1.5 text-[10px] font-mono ${
        sessionOnly ? 'text-[#FCA5A5]' : 'text-[#94A3B8]'
      }`}
      title={hud.lastCheckpointMessage || 'Mission checkpoint ready'}
    >
      <Save className="w-3 h-3 text-[#2DD4BF]" />
      <span>{status} {time}</span>
    </div>
  );
}
