'use client';

import React from 'react';

interface Option {
  value: string | number;
  label: string;
}

interface AdminSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  required?: boolean;
  helperText?: string;
  options: Option[];
  placeholder?: string;
  containerClassName?: string;
}

export const AdminSelect = React.forwardRef<HTMLSelectElement, AdminSelectProps>(({ label, error, required, helperText, options, placeholder, containerClassName, className, ...props }, ref) => {
  return (
    <div className={containerClassName || 'admin-form-group'}>
      {label && <label className={`admin-label ${required ? 'required' : ''}`}>{label}</label>}
      <select ref={ref} className={`admin-select ${error ? 'error' : ''} ${className || ''}`} {...props}>
        {placeholder && (
          <option value='' disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <span className='form-error'>{error}</span>}
      {helperText && !error && <span className='text-xs text-admin-text-muted mt-1'>{helperText}</span>}
    </div>
  );
});

AdminSelect.displayName = 'AdminSelect';
