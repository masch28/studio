
'use client';

import { useState, useRef, useEffect } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

interface PdfDropzoneProps {
  onFileChange: (dataUrl: string) => void;
  initialFileUrl?: string | null;
}

export function PdfDropzone({ onFileChange, initialFileUrl }: PdfDropzoneProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialFileUrl) {
      if (initialFileUrl.startsWith('data:application/pdf;base64,')) {
         setFileName('Uploaded PDF'); // Cannot infer name from data URL
      } else {
        // Assuming it's a regular URL, extract the file name
        try {
          const url = new URL(initialFileUrl);
          const path = url.pathname;
          setFileName(path.substring(path.lastIndexOf('/') + 1));
        } catch (e) {
            setFileName("Certificate PDF"); // Fallback
        }
      }
    } else {
      setFileName(null);
    }
  }, [initialFileUrl]);


  const handleFileChange = (file: File | null) => {
    if (file) {
      if (file.type !== 'application/pdf') {
        alert("Invalid file type. Please upload a PDF.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert("File size exceeds 5MB. Please choose a smaller file.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setFileName(file.name);
        onFileChange(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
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
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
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
    fileInputRef.current?.click();
  };

  return (
    <div className="flex items-center justify-center w-full">
      {fileName ? (
        <div className="relative group w-full flex items-center justify-between rounded-md border p-3 bg-muted/50">
            <div className='flex items-center gap-3'>
                <FileText className="h-6 w-6 text-primary" />
                <span className='text-sm font-medium truncate'>{fileName}</span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleRemoveFile}
              aria-label="Remove file"
              className="h-7 w-7"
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
            isDragging ? 'border-primary bg-primary/10' : 'border-input'
          )}
        >
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <UploadCloud className="w-8 h-8 mb-4 text-muted-foreground" />
            <p className="mb-2 text-sm text-muted-foreground">
              <span className="font-semibold">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-muted-foreground">PDF (MAX. 5MB)</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="application/pdf"
            onChange={(e) => handleFileChange(e.target.files ? e.target.files[0] : null)}
          />
        </div>
      )}
    </div>
  );
}
