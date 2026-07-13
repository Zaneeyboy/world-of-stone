'use client';

import React, { useState } from 'react';
import { HiDownload } from 'react-icons/hi';

interface ExportButtonProps {
  data: Record<string, any>[];
  filename?: string;
  format?: 'csv' | 'json';
  className?: string;
}

export function ExportButton({ data, filename = 'export', format = 'csv', className = '' }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const downloadCSV = () => {
    if (!data || data.length === 0) {
      alert('No data to export');
      return;
    }

    setIsExporting(true);

    try {
      // Get all unique keys
      const keys = Array.from(new Set(data.flatMap((item) => Object.keys(item))));

      // Create CSV header
      const header = keys.map((key) => `"${key}"`).join(',');

      // Create CSV rows
      const rows = data.map((item) =>
        keys
          .map((key) => {
            const value = item[key];
            if (value === null || value === undefined) return '';
            if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return typeof value === 'object' ? `"${JSON.stringify(value)}"` : `"${value}"`;
          })
          .join(','),
      );

      // Combine
      const csv = [header, ...rows].join('\n');

      // Create blob and download
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.setAttribute('href', URL.createObjectURL(blob));
      link.setAttribute('download', `${filename}-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsExporting(false);
    }
  };

  const downloadJSON = () => {
    if (!data || data.length === 0) {
      alert('No data to export');
      return;
    }

    setIsExporting(true);

    try {
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
      const link = document.createElement('a');
      link.setAttribute('href', URL.createObjectURL(blob));
      link.setAttribute('download', `${filename}-${new Date().toISOString().split('T')[0]}.json`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExport = () => {
    if (format === 'csv') {
      downloadCSV();
    } else {
      downloadJSON();
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={isExporting || !data || data.length === 0}
      className={`inline-flex items-center gap-2 px-4 py-2 bg-admin-accent-primary text-white rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity ${className}`}
    >
      <HiDownload size={16} />
      <span className='text-sm font-medium'>{isExporting ? 'Exporting...' : `Export ${format.toUpperCase()}`}</span>
    </button>
  );
}
