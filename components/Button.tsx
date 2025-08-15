
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode; // Made children optional for icon-only buttons
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  Icon?: React.ElementType;
}

const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  Icon,
  className = '',
  ...props
}) => {
  const baseStyles = "inline-flex items-center justify-center font-medium rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#101a23] transition-colors duration-150 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed";

  const variantStyles = {
    primary: "bg-[#0c7ff2] hover:bg-blue-600 focus:ring-[#0c7ff2] text-white",
    secondary: "bg-[#182634] hover:bg-[#223649] focus:ring-[#0c7ff2] text-slate-200 border border-[#314d68] hover:border-[#0c7ff2]",
    danger: "bg-red-600 hover:bg-red-500 focus:ring-red-500 text-white", // Kept existing danger, can be themed later
  };

  const sizeStyles = {
    sm: "px-3 py-2 text-xs min-h-[36px]", // Min height for consistent icon button size
    md: "px-4 py-2.5 text-sm min-h-[40px]",
    lg: "px-6 py-3 text-base min-h-[48px]",
  };
  
  const iconSizeClass = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const iconMarginClass = children ? (size === 'sm' ? 'mr-1.5' : 'mr-2') : '';


  return (
    <button
      type="button"
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon className={`${iconSizeClass} ${iconMarginClass}`} />}
      {children}
    </button>
  );
};

export default Button;