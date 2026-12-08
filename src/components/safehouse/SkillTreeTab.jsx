import React from 'react';
import { Check, Cpu, Footprints, Lock, Shield, Swords } from 'lucide-react';
import { SKILL_TREE } from '../../game/data/gameData.js';

const BRANCHES = [
  { id: 'stealth', label: 'Stealth', icon: Shield, color: 'text-teal-300' },
  { id: 'mobility', label: 'Mobility', icon: Footprints, color: 'text-cyan-300' },
  { id: 'arms', label: 'Firearms', icon: Swords, color: 'text-violet-300' },
  { id: 'tech', label: 'Tech & Fence', icon: Cpu, color: 'text-purple-300' },
];

export function SkillTreeTab({ progression, onUnlockSkill }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-900 pb-2">
        <div>
          <h3 className="font-[var(--font-display)] text-sm text-violet-300 uppercase">
            SKILL PATHS
          </h3>
          <p className="text-[11px] font-mono text-teal-400">
            Spend heist XP on permanent perks, a firearms license, and Focus Time [T].
          </p>
        </div>
        <div className="px-3 py-1.5 bg-teal-950 border border-teal-600 text-xs font-mono font-bold text-cyan-300">
          AVAILABLE XP: {progression.xp}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {BRANCHES.map((branch) => {
          const Icon = branch.icon;
          const nodes = SKILL_TREE.filter((n) => n.branch === branch.id);
          return (
            <div key={branch.id} className="bg-[#0B1525] border border-teal-800/80 p-3 space-y-2.5">
              <div className={`flex items-center gap-1.5 text-xs font-mono font-bold uppercase ${branch.color}`}>
                <Icon className="w-4 h-4" />
                {branch.label}
              </div>

              <div className="space-y-2">
                {nodes.map((node) => {
                  const owned = progression.unlockedSkills.includes(node.id);
                  const prereqMet = !node.requiresId || progression.unlockedSkills.includes(node.requiresId);
                  const canAfford = progression.xp >= node.xpCost;
                  const canBuy = !owned && prereqMet && canAfford;

                  return (
                    <div
                      key={node.id}
                      className={`p-2.5 border text-xs font-mono space-y-1.5 ${
                        owned
                          ? 'bg-teal-950/90 border-teal-500'
                          : prereqMet
                            ? 'bg-[#10243A] border-teal-800'
                            : 'bg-[#08111E] border-teal-950 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-teal-100">{node.name}</span>
                        {owned ? (
                          <Check className="w-4 h-4 text-teal-400 shrink-0" />
                        ) : !prereqMet ? (
                          <Lock className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        ) : (
                          <span className="text-[10px] text-cyan-300">{node.xpCost} XP</span>
                        )}
                      </div>
                      <p className="text-[11px] text-teal-300/85 leading-snug">
                        {node.description}
                      </p>
                      {!owned && (
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onUnlockSkill(node.id)}
                          className={`w-full py-1 text-[10px] font-bold uppercase ${
                            canBuy ? 'pixel-btn-gold cursor-pointer' : 'pixel-btn-disabled'
                          }`}
                        >
                          {!prereqMet
                            ? 'Requires Previous'
                            : canAfford
                              ? `Unlock (${node.xpCost} XP)`
                              : `Need ${node.xpCost} XP`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
