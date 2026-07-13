'use client';

import React from 'react';

interface AdminCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  header?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminCard: React.FC<AdminCardProps> = ({ elevated = false, header, children, className, ...props }) => {
  const cardClass = elevated ? 'admin-card-elevated' : 'admin-card';

  return (
    <div className={`${cardClass} ${className || ''}`} {...props}>
      {header && <div className='admin-card-header'>{header}</div>}
      {children}
    </div>
  );
};

AdminCard.displayName = 'AdminCard';
