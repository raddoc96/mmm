
import React from 'react';
import { AvailableModel } from '../types';
import { CogIcon } from './Icons'; // Example, can be any relevant icon

interface ModelSelectorProps {
  selectedModel: AvailableModel;
  onModelChange: (model: AvailableModel) => void;
  availableModels: AvailableModel[];
  id?: string;
  label?: string;
  className?: string;
  labelClassName?: string;
  selectClassName?: string;
  descriptionClassName?: string;
  Icon?: React.ElementType;
}

const ModelSelector: React.FC<ModelSelectorProps> = ({
  selectedModel,
  onModelChange,
  availableModels,
  id = "model-select",
  label = "Select AI Model:",
  className = "bg-[#182634] rounded-xl border border-[#223649] p-6",
  labelClassName = "block text-sm font-medium text-slate-300 mb-1",
  selectClassName = "form-select mt-1 block w-full rounded-lg text-white border border-[#314d68] bg-[#101a23] focus:border-[#0c7ff2] focus:ring focus:ring-[#0c7ff2]/50 h-12 px-4 placeholder:text-[#90adcb] text-sm",
  descriptionClassName = "mt-2 text-xs text-slate-400",
  Icon = CogIcon 
}) => {
  return (
    <div className={className}>
      <label htmlFor={id} className={`${labelClassName} flex items-center`}>
        {Icon && <Icon className="w-5 h-5 mr-2 text-[#0c7ff2]" />}
        {label}
      </label>
      <select
        id={id}
        value={selectedModel}
        onChange={(e) => onModelChange(e.target.value as AvailableModel)}
        className={selectClassName}
        aria-label={label}
      >
        {availableModels.map(modelName => (
          <option key={modelName} value={modelName}>
            {modelName}
          </option>
        ))}
      </select>
      <p className={descriptionClassName}>
        Choose an AI model. 'pro' models are generally more capable, while 'flash' models are typically faster.
      </p>
    </div>
  );
};

export default ModelSelector;