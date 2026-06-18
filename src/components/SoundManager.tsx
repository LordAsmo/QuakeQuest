import { useEffect, useRef } from 'react';
import type { GameState } from '../game/engine';
import type { Intensity } from '../game/types';

interface SoundManagerProps {
  state: GameState;
  enabled: boolean;
}

export default function SoundManager({ state, enabled }: SoundManagerProps) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const prevIntensityRef = useRef<Intensity>('calm');
  const prevPhaseRef = useRef(state.phase);
  const prevInventoryLengthRef = useRef(state.inventory.length);

  const ensureAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    return audioContextRef.current;
  };

  useEffect(() => {
    if (!enabled) return;

    const audioContext = ensureAudioContext();

    const createRumble = (intensity: Intensity) => {
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
      }

      if (intensity === 'calm' || intensity === 'post') return;

      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      const frequencies = {
        mild: 40,
        moderate: 35,
        severe: 30
      };

      oscillator.frequency.setValueAtTime(frequencies[intensity], audioContext.currentTime);
      oscillator.type = 'sawtooth';

      const volumes = {
        mild: 0.1,
        moderate: 0.15,
        severe: 0.2
      };

      gainNode.gain.setValueAtTime(volumes[intensity], audioContext.currentTime);

      oscillator.start();
      oscillatorRef.current = oscillator;
      gainNodeRef.current = gainNode;
    };

    const playUISound = (frequency: number, duration = 0.1, volume = 0.3) => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration);
    };

    if (prevIntensityRef.current !== state.intensity) {
      createRumble(state.intensity);
      if (state.intensity !== 'calm' && state.intensity !== 'post') {
        const intensityFreqs = { mild: 200, moderate: 150, severe: 100 };
        playUISound(intensityFreqs[state.intensity], 0.3, 0.2);
      }
      prevIntensityRef.current = state.intensity;
    }

    if (prevPhaseRef.current !== state.phase) {
      if (state.phase === 'playing') {
        playUISound(440, 0.2, 0.3);
      } else if (state.phase === 'paused') {
        playUISound(330, 0.15, 0.2);
      }
      prevPhaseRef.current = state.phase;
    }

    return () => {
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
        oscillatorRef.current = null;
      }
    };
  }, [state.intensity, state.phase, enabled]);

  useEffect(() => {
    if (!enabled) {
      prevInventoryLengthRef.current = state.inventory.length;
      return;
    }

    const audioContext = ensureAudioContext();

    const playPickupSound = () => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.1);
      oscillator.type = 'square';

      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.2);
    };

    if (state.inventory.length > prevInventoryLengthRef.current) {
      playPickupSound();
    }

    prevInventoryLengthRef.current = state.inventory.length;
  }, [state.inventory.length, enabled]);

  return null;
}
