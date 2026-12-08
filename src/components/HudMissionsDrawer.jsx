import React from 'react';
import { CheckSquare, ChevronDown, ChevronUp, Square } from 'lucide-react';

export function HudMissionsDrawer({ hud, open, onToggle }) {
  const doneCount = hud.objectives.filter((o) => o.completed).length;
  const formatReward = (reward) => {
    if (!reward) return '';
    const parts = [];
    if (reward.cash) parts.push(`$${reward.cash}`);
    if (reward.xp) parts.push(`${reward.xp} XP`);
    if (reward.standing) parts.push(reward.standing);
    return parts.length > 0 ? parts.join(' · ') : reward.label;
  };

  return (
    <div className="pointer-events-auto">
      <button
        type="button"
        onClick={onToggle}
        className="hud-plaque px-3 py-1.5 text-[11px] font-bold uppercase flex items-center gap-2 cursor-pointer"
      >
        <span className="text-[#A78BFA]">OBJECTIVES [{hud.controlKeys?.objectives || 'J'}]</span>
        <span className="font-mono text-[#2DD4BF]">
          {doneCount}/{hud.objectives.length}
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="hud-plaque mt-1.5 p-3 w-72 space-y-2 text-xs">
          <div className="border-b border-[#475569] pb-1.5">
            <p className="text-[10px] font-bold uppercase text-[#A78BFA]">
              {hud.archetypeLabel} | {hud.objectiveModeLabel}
            </p>
            <p className="text-[11px] text-[#CBD5E1]">{hud.floorName}</p>
            {(hud.atmosphereLabel || hud.twistLabel) && (
              <p className="text-[10px] font-mono text-[#7DD3FC] mt-0.5">
                {hud.atmosphereLabel || 'Twilight Gold'} | {hud.twistLabel || 'Standard Layout'}
              </p>
            )}
          </div>
          <ul className="space-y-2">
            {hud.objectives.map((obj) => (
              <li key={obj.id} className={`flex items-start gap-2 ${obj.locked ? 'opacity-55' : ''}`}>
                {obj.completed ? (
                  <CheckSquare className="w-4 h-4 text-[#2DD4BF] shrink-0 mt-0.5" />
                ) : (
                  <Square
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      obj.isPrimary ? 'text-[#A78BFA]' : 'text-[#94A3B8]'
                    }`}
                  />
                )}
                <div className="min-w-0">
                  <div className={obj.completed ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'}>
                    {obj.label}
                    {obj.targetCount > 1 && (
                      <span className="ml-1.5 text-[10px] font-mono text-[#7DD3FC]">
                        {obj.current}/{obj.targetCount}
                      </span>
                    )}
                    {obj.active && (
                      <span className="ml-1.5 text-[9px] font-bold uppercase text-[#C4B5FD]">Now</span>
                    )}
                  </div>
                  <p className="text-[10px] leading-snug text-[#94A3B8]">{obj.description}</p>
                  <p className="text-[9px] font-mono text-[#D8B4FE] mt-0.5">
                    {obj.location} · {formatReward(obj.reward)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
