
import React from 'react';

interface NumberInputProps {
  label: string;
  value: number; 
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

const NumberInput: React.FC<NumberInputProps> = ({ label, value, onChange, min = 1, max = 100, step = 1, disabled = false }) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value;
    if (rawValue === '') {
      onChange(NaN); 
      return;
    }
    const numValue = parseInt(rawValue, 10);
    if (!isNaN(numValue)) {
      let validatedValue = numValue;
      if (typeof min === 'number') {
        validatedValue = Math.max(min, validatedValue);
      }
      if (typeof max === 'number') {
        validatedValue = Math.min(max, validatedValue);
      }
      onChange(validatedValue);
    } else {
      onChange(NaN);
    }
  };

  return (
    <div className="w-full">
      <label htmlFor="number-input" className={`block text-sm font-medium mb-1 ${disabled ? 'text-slate-500' : 'text-slate-300'}`}>
        {label}
      </label>
      <input
        type="number"
        id="number-input"
        value={isNaN(value) ? '' : value} 
        onChange={handleChange}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className="form-input w-full rounded-lg text-white border border-[#314d68] bg-[#101a23] focus:border-[#0c7ff2] focus:ring focus:ring-[#0c7ff2]/50 h-12 px-4 placeholder:text-[#90adcb] text-sm
                   disabled:bg-[#182634] disabled:text-slate-500 disabled:border-[#223649] disabled:shadow-none disabled:cursor-not-allowed"
        aria-disabled={disabled}
      />
    </div>
  );
};

export default NumberInput;