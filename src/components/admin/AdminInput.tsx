'use client';

import React from 'react';

interface AdminInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  required?: boolean;
  helperText?: string;
  icon?: React.ReactNode;
  containerClassName?: string;
}

export const AdminInput = React.forwardRef<HTMLInputElement, AdminInputProps>(({ label, error, required, helperText, icon, containerClassName, className, ...props }, ref) => {
  return (
    <div className={containerClassName || 'admin-form-group'}>
      {label && <label className={`admin-label ${required ? 'required' : ''}`}>{label}</label>}
      <div className='relative'>
        {icon && <div className='absolute left-3 top-1/2 -translate-y-1/2 text-admin-text-secondary'>{icon}</div>}
        <input ref={ref} className={`admin-input ${error ? 'error' : ''} ${icon ? 'pl-10' : ''} ${className || ''}`} {...props} />
      </div>
      {error && <span className='form-error'>{error}</span>}
      {helperText && !error && <span className='text-xs text-admin-text-muted mt-1'>{helperText}</span>}
    </div>
  );
});

AdminInput.displayName = 'AdminInput';
