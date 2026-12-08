import React from 'react';
import { Activity, Award, ShieldAlert } from 'lucide-react';
import { TOWN_NAME } from '../../game/data/gameData.js';
import { evaluateMadmanProfile } from '../../game/mechanics/rules.js';

const TIERS = [
  { name: 'Ghost', range: '85 - 100', desc: '-32% cop aggro, -18% detect speed, +14% lock timing, +12% fence cash.' },
  { name: 'Shadow', range: '60 - 84', desc: '-14% cop aggro, -8% detect speed, +5% fence cash.' },
  { name: 'Reckless', range: '35 - 59', desc: '+22% cop aggro, +8 starting Heat, +12% combat damage.' },
  { name: 'Madman', range: '0 - 34', desc: '+50% cop aggro (primed), +18 starting Heat, +12% patrol speed, -8% fence pay, +16% dmg.' },
];

export function MadmanProfileTab({ progression }) {
  const score = progression.overallMadmanScore;
  const profile = evaluateMadmanProfile(score);

  return (
    <div className="space-y-4 font-mono">
      <div className="bg-[#0B1525] border-2 border-teal-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-violet-400" />
            <div>
              <p className="text-[10px] text-teal-400 uppercase">{TOWN_NAME} Reputation Index</p>
              <h3 className="font-[var(--font-display)] text-lg text-violet-300">
                TOWN REPUTATION: {profile.label.toUpperCase()} ({score}/100)
              </h3>
            </div>
          </div>
          <span className="text-xs text-teal-300">
            Missions Logged: {progression.madmanHistoryCount}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-teal-400">
            <span>0 MADMAN (LOUD)</span>
            <span>50 RECKLESS</span>
            <span>100 GHOST (CLEAN)</span>
          </div>
          <div className="h-4 bg-[#070D18] border border-teal-700 relative">
            <div
              className="h-full bg-gradient-to-r from-red-600 via-violet-400 to-teal-400"
              style={{ width: `${score}%` }}
            />
          </div>
        </div>

        <p className="text-xs text-teal-100">{profile.summary}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-[#0B1525] border border-teal-800 p-3.5 space-y-2">
          <p className="text-xs font-bold text-violet-300 uppercase flex items-center gap-1.5">
            <Activity className="w-4 h-4" />
            Reputation Tiers
          </p>
          {TIERS.map((t) => {
            const active = profile.label === t.name;
            return (
              <div
                key={t.name}
                className={`p-2 border text-[11px] ${
                  active ? 'bg-teal-950 border-violet-400' : 'bg-[#07111F] border-teal-900'
                }`}
              >
                <div className="flex justify-between font-bold text-teal-100">
                  <span>{t.name}</span>
                  <span className="text-violet-300">{t.range}</span>
                </div>
                <p className="text-teal-300/80 mt-0.5">{t.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-[#0B1525] border border-teal-800 p-3.5 space-y-2">
          <p className="text-xs font-bold text-cyan-300 uppercase flex items-center gap-1.5">
            <Award className="w-4 h-4" />
            {TOWN_NAME} Career Milestones
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 bg-[#07111F] border border-teal-900">
              <p className="text-[10px] text-teal-500">HEISTS CLEARED</p>
              <p className="text-base font-bold text-teal-200">{progression.goals.heistsCompleted}</p>
            </div>
            <div className="p-2.5 bg-[#07111F] border border-teal-900">
              <p className="text-[10px] text-teal-500">GHOST CLEARS (85+)</p>
              <p className="text-base font-bold text-cyan-300">{progression.goals.cleanHeistsCompleted}</p>
            </div>
            <div className="p-2.5 bg-[#07111F] border border-teal-900">
              <p className="text-[10px] text-teal-500">SECURITY DISABLED</p>
              <p className="text-base font-bold text-violet-300">{progression.goals.securityDevicesDisabled}</p>
            </div>
            <div className="p-2.5 bg-[#07111F] border border-teal-900">
              <p className="text-[10px] text-teal-500">SAFES CRACKED</p>
              <p className="text-base font-bold text-teal-200">{progression.goals.safesCracked}</p>
            </div>
            <div className="p-2.5 bg-[#07111F] border border-teal-900">
              <p className="text-[10px] text-teal-500">BANK/VAULT CLEARS</p>
              <p className="text-base font-bold text-violet-300">{progression.goals.financialHeistsCompleted}</p>
            </div>
            <div className="p-2.5 bg-[#07111F] border border-teal-900">
              <p className="text-[10px] text-teal-500">LIFETIME FENCED</p>
              <p className="text-base font-bold text-teal-300">${progression.totalEarned}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
