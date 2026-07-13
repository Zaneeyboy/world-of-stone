'use client';

import React from 'react';

type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'slate';

interface AdminBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminBadge: React.FC<AdminBadgeProps> = ({ variant = 'slate', icon, children, className, ...props }) => {
  const variantClass = `admin-badge-${variant}`;

  return (
    <div className={`admin-badge ${variantClass} ${className || ''}`} {...props}>
      {icon && <span className='mr-1'>{icon}</span>}
      {children}
    </div>
  );
};

AdminBadge.displayName = 'AdminBadge';
