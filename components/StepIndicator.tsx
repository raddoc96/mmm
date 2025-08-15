
import React from 'react';
import { AppStep } from '../types';
import { CheckIcon } from './Icons'; // Using CheckIcon for completed steps

interface StepIndicatorProps {
  currentStep: AppStep;
  onStepClick?: (stepId: AppStep) => void;
}

// Define the main visible steps in the indicator
const VISIBLE_STEPS_CONFIG = [
  { id: AppStep.SETUP, label: 'Setup' },
  { id: AppStep.INITIAL_HTML_READY, label: 'Initial Draft' },
  { id: AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT, label: 'Refine' },
  { id: AppStep.ENHANCED_HTML_READY, label: 'Enhanced' },
  { id: AppStep.PPT_TEXT_READY, label: 'Text Output' }
];

// Map actual AppSteps to the main visible step they belong to for highlighting
const getEffectiveStepForIndicator = (currentActualStep: AppStep): AppStep => {
  switch (currentActualStep) {
    case AppStep.SETUP:
    case AppStep.GENERATING_INITIAL:
      return AppStep.SETUP;
    case AppStep.INITIAL_HTML_READY:
    case AppStep.GENERATING_INTERACTIVE_SPEC:
    case AppStep.AWAITING_INTERACTIVE_SLIDE_DECISION:
    case AppStep.GENERATING_INTERACTIVE_SLIDE_CONTENT:
      return AppStep.INITIAL_HTML_READY;
    case AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT:
    case AppStep.GENERATING_ENHANCED:
      return AppStep.AWAITING_USER_IMAGE_ENHANCEMENT_INPUT;
    case AppStep.ENHANCED_HTML_READY:
      return AppStep.ENHANCED_HTML_READY;
    case AppStep.PPT_TEXT_READY:
    case AppStep.GENERATING_PPT_TEXT:
      return AppStep.PPT_TEXT_READY;
    default:
      return currentActualStep; // Should not happen if all steps are mapped
  }
};


const getStepStatus = (stepConfigId: AppStep, currentActualStep: AppStep): 'completed' | 'current' | 'upcoming' => {
  const effectiveCurrentStep = getEffectiveStepForIndicator(currentActualStep);
  
  const order = VISIBLE_STEPS_CONFIG.map(s => s.id);
  const effectiveCurrentIndex = order.indexOf(effectiveCurrentStep);
  const stepIndex = order.indexOf(stepConfigId);

  if (effectiveCurrentIndex === -1 || stepIndex === -1) { // Should not happen if VISIBLE_STEPS_CONFIG is correct
      console.warn("StepIndicator: Could not determine step index for", stepConfigId, "or", currentActualStep);
      return 'upcoming';
  }
  
  if (stepIndex < effectiveCurrentIndex) return 'completed';
  if (stepIndex === effectiveCurrentIndex) return 'current';
  return 'upcoming';
};

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep, onStepClick }) => {
  return (
    <nav aria-label="Progress" className="mb-6 md:mb-8 w-full">
      <ol role="list" className="flex items-center border border-[#223649] rounded-lg p-1 bg-[#101a23]/50">
        {VISIBLE_STEPS_CONFIG.map((step, stepIdx) => {
          const status = getStepStatus(step.id, currentStep);
          // Navigation is allowed to completed main steps.
          // currentStep refers to the actual current step of the app.
          // step.id refers to the ID of the visible step in the indicator.
          const isClickable = status === 'completed' && onStepClick !== undefined && getEffectiveStepForIndicator(currentStep) !== step.id;

          const stepClasses = `
            relative flex flex-col items-center justify-center flex-1 min-w-0 p-2 rounded-md transition-all duration-200 ease-in-out group
            ${isClickable ? 'cursor-pointer hover:bg-[#223649]/70' : 'cursor-default'}
            ${status === 'current' ? 'bg-[#0c7ff2]/30 ring-1 ring-[#0c7ff2]' : ''}
            ${status === 'completed' ? 'bg-[#182634]/50' : ''}
            ${status === 'upcoming' ? 'opacity-60 bg-[#182634]/30' : ''}
          `;
          
          const textClasses = `
            text-xs font-medium text-center truncate block
            ${status === 'current' ? 'text-[#0c7ff2]' : (isClickable ? 'text-sky-300 group-hover:text-sky-200' : 'text-slate-400 group-hover:text-slate-300')}
          `;

          const stepVisual = (
            <div className={`flex items-center justify-center h-6 w-6 rounded-full mb-1 mx-auto
              ${status === 'completed' ? 'bg-[#0c7ff2]' : ''}
              ${status === 'current' ? 'border-2 border-[#0c7ff2] bg-transparent' : ''}
              ${status === 'upcoming' ? 'border-2 border-[#314d68] bg-transparent' : ''}
            `}>
              {status === 'completed' ? (
                <CheckIcon className="h-3.5 w-3.5 text-white" />
              ) : (
                <span className={`h-2 w-2 rounded-full 
                  ${status === 'current' ? 'bg-[#0c7ff2] animate-pulse' : 'bg-[#314d68]'}
                `}></span>
              )}
            </div>
          );

          return (
            <li key={step.label} className={`flex-1 min-w-0 ${stepIdx > 0 ? 'border-l border-[#223649]' : ''}`}>
              {isClickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick!(step.id)}
                  className={`${stepClasses} w-full`}
                  aria-label={`Go to step: ${step.label}`}
                  disabled={!isClickable} 
                >
                  {stepVisual}
                  <span className={textClasses}>{step.label}</span>
                </button>
              ) : (
                <div className={stepClasses}>
                  {stepVisual}
                  <span className={textClasses}>{step.label}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default StepIndicator;
