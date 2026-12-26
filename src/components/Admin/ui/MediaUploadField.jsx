import React, { useRef, useState } from 'react';
import { Upload, Link as LinkIcon, Loader2, X, FileText } from 'lucide-react';
import { uploadApi } from '../../../services/api';
import { useToast } from './ToastProvider';

const MediaUploadField = ({
  label,
  value = '',
  onChange,
  folder = 'uploads',
  accept = 'image/*',
  isPdf = false,
  placeholder = 'https://... or /image.png',
  helperText,
}) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      toast.error('File is larger than 4MB limit.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const res = await uploadApi.uploadFile(file, folder);
      onChange(res.url);
      toast.success('File uploaded successfully');
    } catch (err) {
      toast.error(err.message || 'Upload failed. You can still paste an external URL directly.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="block text-sm font-medium text-slate-300">{label}</label>}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <LinkIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-xl bg-slate-950 border border-slate-700/80 pl-9 pr-9 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Clear URL"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-xs font-medium text-slate-200 transition disabled:opacity-60 whitespace-nowrap cursor-pointer"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 text-sky-400" />
              Upload {isPdf ? 'PDF' : 'Image'}
            </>
          )}
        </button>
      </div>

      {helperText && <p className="text-xs text-slate-500">{helperText}</p>}

      {value && !isPdf && (
        <div className="mt-2 inline-flex items-center gap-3 p-2 rounded-xl bg-slate-950/70 border border-slate-800">
          <img
            src={value}
            alt="Preview"
            className="w-14 h-14 rounded-lg object-cover bg-slate-900"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <span className="text-xs text-slate-400 max-w-xs truncate">{value}</span>
        </div>
      )}

      {value && isPdf && (
        <div className="mt-1 inline-flex items-center gap-2 text-xs text-sky-400">
          <FileText className="w-3.5 h-3.5" />
          <a href={value} target="_blank" rel="noopener noreferrer" className="hover:underline truncate max-w-sm">
            {value}
          </a>
        </div>
      )}
    </div>
  );
};

export default MediaUploadField;
