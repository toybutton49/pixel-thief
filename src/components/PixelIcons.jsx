import React from 'react';

/**
 * Hand-authored crisp 16x16 pixel-art SVG icons matched 1-to-1 with tools, weapons, and Robintown districts.
 */
export function LoadoutPixelIcon({ id, className = 'w-8 h-8' }) {
  switch (id) {
    case 'combat_knife':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="1" y="8" width="5" height="3" fill="#1E293B" />
          <rect x="2" y="8" width="3" height="1" fill="#475569" />
          <rect x="5" y="7" width="2" height="5" fill="#A78BFA" />
          <rect x="7" y="6" width="6" height="3" fill="#CBD5E1" />
          <rect x="8" y="6" width="5" height="1" fill="#F8FAFC" />
          <rect x="13" y="7" width="2" height="1" fill="#E2E8F0" />
          <rect x="15" y="7" width="1" height="1" fill="#F8FAFC" />
          <rect x="7" y="9" width="2" height="1" fill="#64748B" />
        </svg>
      );
    case 'pistol_9mm':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="4" width="11" height="4" fill="#334155" />
          <rect x="4" y="4" width="9" height="2" fill="#64748B" />
          <rect x="13" y="5" width="2" height="2" fill="#94A3B8" />
          <rect x="4" y="8" width="4" height="5" fill="#1E293B" />
          <rect x="5" y="9" width="2" height="3" fill="#475569" />
          <rect x="8" y="8" width="3" height="2" fill="#1E293B" />
          <rect x="9" y="8" width="1" height="1" fill="#8B5CF6" />
        </svg>
      );
    case 'lockpick':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="11" width="10" height="4" fill="#78350F" />
          <rect x="4" y="11" width="8" height="2" fill="#B45309" />
          <rect x="4" y="13" width="8" height="1" fill="#D97706" />
          <rect x="5" y="4" width="1" height="7" fill="#CBD5E1" />
          <rect x="5" y="3" width="3" height="1" fill="#F8FAFC" />
          <rect x="7" y="4" width="1" height="2" fill="#94A3B8" />
          <rect x="10" y="5" width="1" height="6" fill="#E2E8F0" />
          <rect x="11" y="4" width="2" height="1" fill="#F8FAFC" />
          <rect x="12" y="5" width="1" height="2" fill="#94A3B8" />
          <rect x="8" y="1" width="1" height="8" fill="#FDE68A" />
          <rect x="8" y="1" width="2" height="1" fill="#FBBF24" />
        </svg>
      );
    case 'decoy':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="6" y="2" width="4" height="2" fill="#8B5CF6" />
          <rect x="7" y="4" width="2" height="1" fill="#312E81" />
          <rect x="4" y="5" width="8" height="8" fill="#1E3A8A" />
          <rect x="5" y="6" width="6" height="6" fill="#38BDF8" />
          <rect x="7" y="7" width="2" height="3" fill="#0F172A" />
          <rect x="7" y="9" width="3" height="1" fill="#0F172A" />
          <rect x="2" y="7" width="1" height="4" fill="#A78BFA" />
          <rect x="13" y="7" width="1" height="4" fill="#A78BFA" />
        </svg>
      );
    case 'emp_jammer':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="4" y="5" width="8" height="9" fill="#334155" />
          <rect x="5" y="6" width="6" height="7" fill="#475569" />
          <rect x="6" y="2" width="4" height="3" fill="#60A5FA" />
          <rect x="7" y="1" width="2" height="2" fill="#BAE6FD" />
          <rect x="7" y="7" width="2" height="2" fill="#38BDF8" />
          <rect x="6" y="9" width="3" height="1" fill="#C4B5FD" />
          <rect x="7" y="10" width="2" height="2" fill="#38BDF8" />
        </svg>
      );
    case 'smoke_canister':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="5" width="6" height="9" fill="#475569" />
          <rect x="6" y="6" width="4" height="7" fill="#94A3B8" />
          <rect x="6" y="8" width="4" height="2" fill="#1E293B" />
          <rect x="6" y="3" width="4" height="2" fill="#CBD5E1" />
          <rect x="3" y="1" width="4" height="3" fill="#E2E8F0" />
          <rect x="9" y="1" width="4" height="2" fill="#CBD5E1" />
        </svg>
      );
    case 'silenced_dart':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="11" width="4" height="3" fill="#065F46" />
          <rect x="4" y="9" width="4" height="2" fill="#10B981" />
          <rect x="7" y="6" width="4" height="3" fill="#2DD4BF" />
          <rect x="11" y="4" width="3" height="2" fill="#E2E8F0" />
          <rect x="13" y="2" width="2" height="2" fill="#F8FAFC" />
          <rect x="5" y="7" width="2" height="1" fill="#A7F3D0" />
        </svg>
      );
    case 'breach_charge':
    default:
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="6" width="10" height="8" fill="#7F1D1D" />
          <rect x="4" y="7" width="3" height="6" fill="#DC2626" />
          <rect x="9" y="7" width="3" height="6" fill="#DC2626" />
          <rect x="3" y="9" width="10" height="2" fill="#1E293B" />
          <rect x="7" y="4" width="2" height="2" fill="#8B5CF6" />
          <rect x="8" y="2" width="3" height="2" fill="#C4B5FD" />
          <rect x="10" y="1" width="2" height="2" fill="#FFFBEB" />
        </svg>
      );
  }
}

export function DistrictPixelEmblem({ district, className = 'w-10 h-10' }) {
  if (district === 'suburbs') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="14" height="14" fill="#2A5A46" />
        <rect x="3" y="6" width="10" height="7" fill="#E8A87C" />
        <rect x="2" y="4" width="12" height="3" fill="#9E3B2E" />
        <rect x="4" y="2" width="8" height="2" fill="#B8493B" />
        <rect x="6" y="9" width="3" height="4" fill="#6D4C41" />
        <rect x="10" y="8" width="2" height="2" fill="#DDD6FE" />
      </svg>
    );
  }
  if (district === 'financial') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="14" height="14" fill="#1F3B63" />
        <rect x="2" y="4" width="12" height="2" fill="#E5DFD2" />
        <rect x="4" y="2" width="8" height="2" fill="#A78BFA" />
        <rect x="3" y="6" width="2" height="6" fill="#EFEAE0" />
        <rect x="7" y="6" width="2" height="6" fill="#EFEAE0" />
        <rect x="11" y="6" width="2" height="6" fill="#EFEAE0" />
        <rect x="2" y="12" width="12" height="2" fill="#CBD5E1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" fill="#4C1D2A" />
      <rect x="3" y="4" width="10" height="10" fill="#64748B" />
      <rect x="2" y="2" width="3" height="3" fill="#94A3B8" />
      <rect x="7" y="2" width="2" height="3" fill="#94A3B8" />
      <rect x="11" y="2" width="3" height="3" fill="#94A3B8" />
      <rect x="6" y="7" width="4" height="4" fill="#8B5CF6" />
      <rect x="7" y="8" width="2" height="2" fill="#DDD6FE" />
    </svg>
  );
}

export function VaultKeyPixelIcon({ color = '#8B5CF6', collected = false, className = 'w-5 h-5' }) {
  const body = collected ? color : '#334155';
  const hi = collected ? '#FFFBEB' : '#475569';
  const rim = collected ? '#090D16' : color;
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="4" width="6" height="6" fill={rim} />
      <rect x="2" y="5" width="4" height="4" fill={body} />
      <rect x="3" y="6" width="2" height="2" fill="#090D16" />
      <rect x="7" y="6" width="8" height="2" fill={body} />
      <rect x="10" y="8" width="2" height="3" fill={body} />
      <rect x="13" y="8" width="2" height="4" fill={body} />
      <rect x="2" y="5" width="2" height="1" fill={hi} />
      <rect x="8" y="6" width="6" height="1" fill={hi} />
    </svg>
  );
}

export function StancePixelIcon({ state = 'standing', isHidden = false, className = 'w-5 h-5' }) {
  if (isHidden) {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="2" y="2" width="12" height="12" fill="#0F172A" />
        <rect x="3" y="3" width="10" height="10" fill="#1E293B" />
        <rect x="4" y="6" width="8" height="4" fill="#020617" />
        <rect x="5" y="7" width="2" height="2" fill="#38BDF8" />
        <rect x="9" y="7" width="2" height="2" fill="#38BDF8" />
      </svg>
    );
  }
  if (state === 'crouching') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="6" y="4" width="4" height="3" fill="#7DD3FC" />
        <rect x="5" y="7" width="6" height="4" fill="#38BDF8" />
        <rect x="3" y="11" width="4" height="3" fill="#0284C7" />
        <rect x="9" y="11" width="4" height="3" fill="#0284C7" />
      </svg>
    );
  }
  if (state === 'running') {
    return (
      <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="8" y="2" width="4" height="3" fill="#DDD6FE" />
        <rect x="6" y="5" width="5" height="4" fill="#8B5CF6" />
        <rect x="3" y="9" width="4" height="2" fill="#8B5CF6" />
        <rect x="10" y="9" width="4" height="2" fill="#8B5CF6" />
        <rect x="2" y="11" width="3" height="3" fill="#7C3AED" />
        <rect x="12" y="11" width="3" height="3" fill="#7C3AED" />
        <rect x="1" y="5" width="3" height="1" fill="#C4B5FD" />
        <rect x="1" y="7" width="2" height="1" fill="#C4B5FD" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="6" y="2" width="4" height="3" fill="#F8FAFC" />
      <rect x="5" y="5" width="6" height="5" fill="#CBD5E1" />
      <rect x="5" y="10" width="2" height="4" fill="#A68256" />
      <rect x="9" y="10" width="2" height="4" fill="#A68256" />
    </svg>
  );
}
