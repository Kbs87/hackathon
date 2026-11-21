'use client';

import React, { useRef } from 'react';
import { FileCheck2, Upload, FileText } from 'lucide-react';

function sampleDocument(label: string, ownerName: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="320" height="200" rx="14" fill="#f8fafc"/><rect x="10" y="10" width="300" height="34" rx="8" fill="#0f766e"/><text x="20" y="33" font-family="Arial" font-size="15" fill="#fff" font-weight="bold">${label}</text><text x="20" y="80" font-family="Arial" font-size="13" fill="#334155">Name: ${ownerName || 'Applicant'}</text><text x="20" y="105" font-family="Arial" font-size="13" fill="#334155">Issued: Addis Ababa</text><text x="20" y="130" font-family="Arial" font-size="13" fill="#334155">Ref: ${Math.floor(100000 + Math.random() * 900000)}</text><text x="20" y="180" font-family="Arial" font-size="11" fill="#94a3b8">SAMPLE DOCUMENT FOR DEMO</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Downscale photos so they fit in localStorage. */
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      resolve(`file:${file.name}`);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 480 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
      img.onerror = () => resolve(`file:${file.name}`);
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function DocumentPreview({ value, label }: { value?: string; label: string }) {
  if (!value) return <div className="text-[11px] text-red-300">Missing: {label}</div>;
  if (value.startsWith('data:image')) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={value} alt={label} className="h-24 rounded-lg border border-slate-700 object-cover" />;
  }
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
      <FileText className="w-4 h-4" /> {value.replace(/^file:/, '')}
    </div>
  );
}

interface DocumentUploadProps {
  label: string;
  value?: string;
  ownerName: string;
  onChange: (value: string) => void;
  error?: string;
}

export function DocumentUpload({ label, value, ownerName, onChange, error }: DocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className={`rounded-2xl border p-3 space-y-2 ${error ? 'border-red-500/60' : 'border-slate-800'} bg-charcoal-950`}>
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
          {value ? <FileCheck2 className="w-4 h-4 text-escrow-400" /> : <Upload className="w-4 h-4 text-slate-500" />}
          {label}
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => inputRef.current?.click()} className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700">
            Upload
          </button>
          <button type="button" onClick={() => onChange(sampleDocument(label, ownerName))} className="text-[11px] px-2 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white">
            Use sample
          </button>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) onChange(await readImage(f));
        }}
      />
      {value && <DocumentPreview value={value} label={label} />}
      {error && <div className="text-[11px] text-red-400">{error}</div>}
    </div>
  );
}
