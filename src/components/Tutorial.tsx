import { useEffect, useState } from 'react';
import { lsSet } from '../utils/storage';

interface TutorialStep {
  id: string;
  title: string;
  content: string;
  action?: string;
  position: 'center' | 'top' | 'bottom' | 'left' | 'right';
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Quake Quest',
    content:
      "This interactive simulation will teach you earthquake safety through realistic scenarios. You'll learn to protect yourself, help others, and evacuate safely.",
    position: 'center',
  },
  {
    id: 'movement',
    title: 'Movement Controls',
    content:
      'Use WASD keys or arrow keys to move around the classroom. Your character is the blue figure on the map.',
    position: 'bottom',
  },
  {
    id: 'cover',
    title: 'Taking Cover',
    content:
      'When shaking starts, press SPACE near a desk to take cover. This is the most important safety action during an earthquake!',
    action: 'Press SPACE to practice',
    position: 'center',
  },
  {
    id: 'hazards',
    title: 'Identify Hazards',
    content:
      'Blue areas are near windows (dangerous), orange areas have falling objects. Green areas near desks are safer.',
    position: 'top',
  },
  {
    id: 'supplies',
    title: 'Emergency Supplies',
    content:
      "Collect first aid kits, flashlights, whistles, and go-bags when it's SAFE to move. Press E to pick up items.",
    action: 'Press E near items',
    position: 'right',
  },
  {
    id: 'items',
    title: 'Using Items Quickly',
    content:
      'Press R to open your quick item wheel, then press 1–4 to instantly use items. This helps you react fast in dangerous situations.',
    action: 'R + 1 = First Aid Kit, R + 2 = Flashlight, R + 3 = Whistle, R + 4 = Go-Bag',
    position: 'right',
  },
  {
    id: 'npcs',
    title: 'Helping Others',
    content:
      'After the main shaking stops, help injured or trapped people. Press F to interact with NPCs and escort them to safety.',
    action: 'Press F near people',
    position: 'left',
  },
  {
    id: 'evacuation',
    title: 'Evacuation',
    content:
      "Once it's safe, move to the purple assembly area. This is your final goal after helping others.",
    position: 'center',
  },
  {
    id: 'ready',
    title: 'Ready to Begin',
    content:
      'Remember: Drop, Cover, Hold On during shaking. Help others when safe. Evacuate to assembly area. Good luck!',
    position: 'center',
  },
];

type TutorialMode = 'training' | 'preview';

interface TutorialProps {
  onComplete: () => void;
  onSkip: () => void;
  mode?: TutorialMode;
}

export default function Tutorial({
  onComplete,
  onSkip,
  mode = 'training',
}: TutorialProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const currentTutorialStep = TUTORIAL_STEPS[currentStep];
  const isPreviewMode = mode === 'preview';

  useEffect(() => {
    setCurrentStep(0);
    setIsVisible(true);
  }, [mode]);

  const closeTutorial = (markCompleted: boolean, callback: () => void) => {
    if (markCompleted) {
      lsSet('tutorialCompleted', 'true');
    }
    setIsVisible(false);
    callback();
  };

  const nextStep = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
      return;
    }
    closeTutorial(!isPreviewMode, onComplete);
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const skipTutorial = () => {
    closeTutorial(!isPreviewMode, onSkip);
  };

  if (!isVisible) return null;

  return (
    <div className="tutorial-overlay">
      <div className="tutorial-backdrop" />

      <div
        className={`tutorial-modal tutorial-position-${currentTutorialStep.position}`}
      >
        <div className="tutorial-header">
          <h2>{currentTutorialStep.title}</h2>
          <div className="tutorial-progress">
            Step {currentStep + 1} of {TUTORIAL_STEPS.length}
          </div>
        </div>

        <div className="tutorial-content">
          <p>{currentTutorialStep.content}</p>

          {currentTutorialStep.action && (
            <div className="tutorial-action">
              <strong>Try it: {currentTutorialStep.action}</strong>
            </div>
          )}
        </div>

        <div className="tutorial-controls">
          <button
            onClick={skipTutorial}
            className="tutorial-btn tutorial-btn-secondary"
          >
            {isPreviewMode ? 'Close Tutorial' : 'Skip Tutorial'}
          </button>

          <div className="tutorial-nav">
            {currentStep > 0 && (
              <button
                onClick={prevStep}
                className="tutorial-btn tutorial-btn-secondary"
              >
                Previous
              </button>
            )}

            <button
              onClick={nextStep}
              className="tutorial-btn tutorial-btn-primary"
            >
              {currentStep === TUTORIAL_STEPS.length - 1
                ? isPreviewMode
                  ? 'Done'
                  : 'Start Simulation'
                : 'Next'}
            </button>
          </div>
        </div>

        <div className="tutorial-dots">
          {TUTORIAL_STEPS.map((_, index) => (
            <div
              key={index}
              className={`tutorial-dot ${index === currentStep ? 'active' : ''} ${
                index < currentStep ? 'completed' : ''
              }`}
              onClick={() => setCurrentStep(index)}
            />
          ))}
        </div>
      </div>

      <style>{`
        .tutorial-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .tutorial-backdrop {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          backdrop-filter: blur(4px);
        }

        .tutorial-modal {
          position: relative;
          background: linear-gradient(
            180deg,
            rgba(15, 23, 42, 0.95),
            rgba(2, 6, 23, 0.98)
          );
          border: 1px solid rgba(148, 163, 184, 0.2);
          border-radius: 24px;
          padding: 24px;
          max-width: 500px;
          width: 90vw;
          box-shadow: 0 24px 80px rgba(2, 6, 23, 0.6);
          backdrop-filter: blur(12px);
          animation: tutorialSlideIn 0.3s ease-out;
        }

        .tutorial-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          gap: 12px;
        }

        .tutorial-header h2 {
          margin: 0;
          color: #f8fafc;
          font-size: 20px;
        }

        .tutorial-progress {
          font-size: 12px;
          color: rgba(226, 232, 240, 0.7);
          background: rgba(255, 255, 255, 0.1);
          padding: 4px 8px;
          border-radius: 12px;
          white-space: nowrap;
        }

        .tutorial-content {
          margin-bottom: 20px;
        }

        .tutorial-content p {
          color: rgba(226, 232, 240, 0.9);
          line-height: 1.6;
          margin: 0 0 12px 0;
        }

        .tutorial-action {
          background: rgba(59, 130, 246, 0.1);
          border: 1px solid rgba(59, 130, 246, 0.3);
          border-radius: 12px;
          padding: 12px;
          margin-top: 12px;
        }

        .tutorial-action strong {
          color: #93c5fd;
          font-size: 14px;
        }

        .tutorial-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          gap: 12px;
        }

        .tutorial-nav {
          display: flex;
          gap: 8px;
        }

        .tutorial-btn {
          padding: 8px 16px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 1px solid transparent;
        }

        .tutorial-btn-primary {
          background: linear-gradient(180deg, #3b82f6, #1d4ed8);
          color: white;
          border-color: rgba(59, 130, 246, 0.3);
        }

        .tutorial-btn-primary:hover {
          background: linear-gradient(180deg, #2563eb, #1e40af);
          transform: translateY(-1px);
        }

        .tutorial-btn-secondary {
          background: rgba(255, 255, 255, 0.1);
          color: rgba(226, 232, 240, 0.8);
          border-color: rgba(148, 163, 184, 0.2);
        }

        .tutorial-btn-secondary:hover {
          background: rgba(255, 255, 255, 0.15);
          color: #f8fafc;
        }

        .tutorial-dots {
          display: flex;
          justify-content: center;
          gap: 8px;
        }

        .tutorial-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: rgba(148, 163, 184, 0.3);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .tutorial-dot.active {
          background: #3b82f6;
          transform: scale(1.2);
        }

        .tutorial-dot.completed {
          background: #22c55e;
        }

        .tutorial-dot:hover {
          background: rgba(148, 163, 184, 0.5);
        }

        @keyframes tutorialSlideIn {
          from {
            opacity: 0;
            transform: translateY(-20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .tutorial-position-top {
          align-self: flex-start;
          margin-top: 10vh;
        }

        .tutorial-position-bottom {
          align-self: flex-end;
          margin-bottom: 10vh;
        }

        .tutorial-position-left {
          align-self: center;
          margin-right: auto;
          margin-left: 5vw;
        }

        .tutorial-position-right {
          align-self: center;
          margin-left: auto;
          margin-right: 5vw;
        }

        @media (max-width: 640px) {
          .tutorial-modal {
            padding: 20px;
            margin: 20px;
          }

          .tutorial-controls {
            flex-direction: column;
          }

          .tutorial-nav {
            width: 100%;
            justify-content: space-between;
          }
        }
      `}</style>
    </div>
  );
}