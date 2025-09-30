
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { FileText, UploadCloud, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

interface PdfDropzoneProps {
  onFileChange: (url: string) => void;
  initialFileUrl?: string | null;
}

export function PdfDropzone({ onFileChange, initialFileUrl }: PdfDropzoneProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getFileNameFromUrl = (url: string) => {
    try {
      const decodedUrl = decodeURIComponent(url);
      const urlObject = new URL(decodedUrl, window.location.origin);
      const path = urlObject.pathname;
      const lastPart = path.substring(path.lastIndexOf('/') + 1);
      // Remove timestamp prefix
      const name = lastPart.split('-').slice(1).join('-') || "Uploaded PDF";
      return name;
    } catch (e) {
      return "Certificate PDF";
    }
  }

  useEffect(() => {
    if (initialFileUrl) {
      setFileName(getFileNameFromUrl(initialFileUrl));
    } else {
      setFileName(null);
    }
  }, [initialFileUrl]);


  const handleFileChange = useCallback(async (file: File | null) => {
    if (file) {
      if (file.type !== 'application/pdf') {
        alert("Invalid file type. Please upload a PDF.");
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        alert("File size exceeds 10MB. Please choose a smaller file.");
        return;
      }
      setIsUploading(true);
      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();
        
        if (response.ok && result.success && result.url) {
            setFileName(file.name);
            onFileChange(result.url);
        } else {
            throw new Error(result.message || 'Upload failed');
        }
      } catch (error) {
        console.error("Upload failed:", error);
        alert("PDF upload failed. Please try again.");
      } finally {
        setIsUploading(false);
      }
    }
  }, [onFileChange]);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!isUploading && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveFile = () => {
    setFileName(null);
    onFileChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onButtonClick = () => {
    if (!isUploading) {
        fileInputRef.current?.click();
    }
  };

  return (
    <div className="flex items-center justify-center w-full">
      {fileName ? (
        <div className="relative group w-full flex items-center justify-between rounded-md border p-3 bg-muted/50">
            <div className='flex items-center gap-3 overflow-hidden'>
                <FileText className="h-6 w-6 text-primary flex-shrink-0" />
                <span className='text-sm font-medium truncate'>{fileName}</span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleRemoveFile}
              aria-label="Remove file"
              className="h-7 w-7 flex-shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={onButtonClick}
          className={cn(
            'flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50 transition-colors',
            isDragging && !isUploading ? 'border-primary bg-primary/10' : 'border-input',
            isUploading && 'cursor-not-allowed opacity-60'
          )}
        >
          {isUploading ? (
             <div className="flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 mb-4 text-muted-foreground animate-spin" />
                <p className="text-sm text-muted-foreground">Uploading...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <UploadCloud className="w-8 h-8 mb-4 text-muted-foreground" />
                <p className="mb-2 text-sm text-muted-foreground">
                <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-muted-foreground">PDF (MAX. 10MB)</p>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="application/pdf"
            onChange={(e) => handleFileChange(e.target.files ? e.target.files[0] : null)}
            disabled={isUploading}
          />
        </div>
      )}
    </div>
  );
}
