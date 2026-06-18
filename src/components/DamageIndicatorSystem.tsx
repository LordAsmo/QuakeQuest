import { useEffect, useState } from 'react';
import type { GameState } from '../game/engine';

interface DamageIndicator {
  id: string;
  x: number;
  y: number;
  damage: number;
  type: 'damage' | 'heal' | 'pickup' | 'rescue';
  timestamp: number;
}

interface DamageIndicatorSystemProps {
  state: GameState;
}

function indicatorPosition(state: GameState) {
  return {
    x: state.pos.x * 40 + 20,
    y: state.pos.y * 40 + 10,
  };
}

export default function DamageIndicatorSystem({ state }: DamageIndicatorSystemProps) {
  const [indicators, setIndicators] = useState<DamageIndicator[]>([]);
  const [prevHp, setPrevHp] = useState(state.hp);
  const [prevInventoryLength, setPrevInventoryLength] = useState(state.inventory.length);
  const [prevRescuedCount, setPrevRescuedCount] = useState(state.rescuedCount);

  useEffect(() => {
    const newIndicators: DamageIndicator[] = [];
    const pos = indicatorPosition(state);

    if (prevHp !== state.hp) {
      const hpDelta = prevHp - state.hp;
      const roundedAmount = Math.round(Math.abs(hpDelta));

      if (roundedAmount >= 1) {
        newIndicators.push({
          id: `${hpDelta > 0 ? 'damage' : 'heal'}-${Date.now()}`,
          x: pos.x,
          y: pos.y,
          damage: roundedAmount,
          type: hpDelta > 0 ? 'damage' : 'heal',
          timestamp: Date.now()
        });
      }

      setPrevHp(state.hp);
    }

    if (prevInventoryLength !== state.inventory.length) {
      if (state.inventory.length > prevInventoryLength) {
        newIndicators.push({
          id: `pickup-${Date.now()}`,
          x: pos.x,
          y: pos.y,
          damage: 0,
          type: 'pickup',
          timestamp: Date.now()
        });
      }
      setPrevInventoryLength(state.inventory.length);
    }

    if (prevRescuedCount !== state.rescuedCount) {
      if (state.rescuedCount > prevRescuedCount) {
        newIndicators.push({
          id: `rescue-${Date.now()}`,
          x: pos.x,
          y: pos.y,
          damage: 0,
          type: 'rescue',
          timestamp: Date.now()
        });
      }
      setPrevRescuedCount(state.rescuedCount);
    }

    if (newIndicators.length > 0) {
      setIndicators(prev => [...prev, ...newIndicators]);
    }

    const now = Date.now();
    setIndicators(prev => prev.filter(indicator => now - indicator.timestamp < 2000));
  }, [state.hp, state.inventory.length, state.rescuedCount, state.pos, prevHp, prevInventoryLength, prevRescuedCount]);

  const INDICATOR_CONFIG: Record<DamageIndicator['type'], { color: string; text: (d: DamageIndicator) => string }> = {
    damage:  { color: '#ef4444', text: d => `-${d.damage}` },
    heal:    { color: '#22c55e', text: d => `+${d.damage}` },
    pickup:  { color: '#3b82f6', text: () => 'Item Collected!' },
    rescue:  { color: '#f59e0b', text: () => 'NPC Rescued!' },
  };

  return (
    <div className="damage-indicator-container">
      {indicators.map(indicator => {
        const age = Date.now() - indicator.timestamp;
        const progress = age / 2000;
        const opacity = Math.max(0, 1 - progress);
        const yOffset = -progress * 60;

        return (
          <div
            key={indicator.id}
            className="damage-indicator"
            style={{
              position: 'absolute',
              left: indicator.x,
              top: indicator.y + yOffset,
              color: INDICATOR_CONFIG[indicator.type].color,
              opacity,
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
              zIndex: 100,
              fontSize: indicator.type === 'damage' || indicator.type === 'heal' ? '18px' : '14px',
              fontWeight: 'bold',
              textShadow: '0 2px 4px rgba(0,0,0,0.8)',
              animation: `floatUp 2s ease-out forwards`
            }}
          >
            {INDICATOR_CONFIG[indicator.type].text(indicator)}
          </div>
        );
      })}

      <style>{`
        .damage-indicator-container {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 100;
        }

        @keyframes floatUp {
          0% {
            transform: translate(-50%, -50%) scale(1.2);
            opacity: 1;
          }
          20% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -150%) scale(0.8);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
