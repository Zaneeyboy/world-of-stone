'use client';

import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  children?: React.ReactNode;
}

export const AdminButton = React.forwardRef<HTMLButtonElement, AdminButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading = false, icon, iconPosition = 'left', fullWidth = false, disabled, children, className, ...props }, ref) => {
    const variantClass = `admin-button-${variant}`;
    const sizeClass = size !== 'md' ? `admin-button-${size}` : '';
    const baseClass = 'admin-button';
    const widthClass = fullWidth ? 'w-full' : '';
    const disabledClass = disabled || isLoading ? 'opacity-50 cursor-not-allowed' : '';

    return (
      <button ref={ref} disabled={disabled || isLoading} className={`${baseClass} ${variantClass} ${sizeClass} ${widthClass} ${disabledClass} ${className || ''}`} {...props}>
        <span className='flex items-center justify-center gap-2'>
          {icon && iconPosition === 'left' && !isLoading && <span className='inline-flex'>{icon}</span>}
          {isLoading && (
            <span className='inline-flex animate-spin'>
              <svg className='w-4 h-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                <circle cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='2' opacity='0.25' />
                <path fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z' />
              </svg>
            </span>
          )}
          {children}
          {icon && iconPosition === 'right' && !isLoading && <span className='inline-flex'>{icon}</span>}
        </span>
      </button>
    );
  },
);

AdminButton.displayName = 'AdminButton';
