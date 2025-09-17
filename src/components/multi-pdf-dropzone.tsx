
'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { FileText, UploadCloud, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { uploadFileAction } from '@/lib/actions';
import { ScrollArea } from './ui/scroll-area';

interface MultiPdfDropzoneProps {
  onFileUrlsChange: (urls: string[]) => void;
  initialFileUrls?: string[] | null;
}

export function MultiPdfDropzone({ onFileUrlsChange, initialFileUrls }: MultiPdfDropzoneProps) {
  const [fileUrls, setFileUrls] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFileUrls(initialFileUrls || []);
  }, [initialFileUrls]);

  const getFileNameFromUrl = (url: string) => {
    try {
      const decodedUrl = decodeURIComponent(url);
      const urlObject = new URL(decodedUrl, window.location.origin);
      const path = urlObject.pathname;
      const lastPart = path.substring(path.lastIndexOf('/') + 1);
      return lastPart.split('-').slice(1).join('-') || "Uploaded PDF";
    } catch (e) {
      return "Document";
    }
  }

  const handleFilesChange = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newUrls: string[] = [];
    
    for (const file of Array.from(files)) {
      if (file.type !== 'application/pdf') {
        alert(`Invalid file type: ${file.name}. Only PDFs are allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB limit per file
        alert(`File size exceeds 5MB: ${file.name}.`);
        continue;
      }

      try {
        const formData = new FormData();
        formData.append('file', file);
        const result = await uploadFileAction(formData);
        
        if (result.success && result.url) {
          newUrls.push(result.url);
        } else {
          throw new Error(result.message || `Upload failed for ${file.name}`);
        }
      } catch (error) {
        console.error("Upload failed:", error);
        alert(`Upload failed for ${file.name}. Please try again.`);
      }
    }
    
    const updatedUrls = [...fileUrls, ...newUrls];
    setFileUrls(updatedUrls);
    onFileUrlsChange(updatedUrls);
    setIsUploading(false);
  }, [fileUrls, onFileUrlsChange]);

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
    if (!isUploading && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesChange(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (urlToRemove: string) => {
    const updatedUrls = fileUrls.filter(url => url !== urlToRemove);
    setFileUrls(updatedUrls);
    onFileUrlsChange(updatedUrls);
  };

  const onButtonClick = () => {
    if (!isUploading) {
        fileInputRef.current?.click();
    }
  };

  return (
    <div className="w-full space-y-2">
      {fileUrls.length > 0 && (
        <ScrollArea className="h-32 w-full rounded-md border p-2">
            <div className="space-y-2">
              {fileUrls.map((url) => (
                <div key={url} className="relative group w-full flex items-center justify-between rounded-md p-2 bg-muted/50">
                    <div className='flex items-center gap-3 overflow-hidden'>
                        <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                        <span className='text-sm font-medium truncate'>{getFileNameFromUrl(url)}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveFile(url)}
                      aria-label="Remove file"
                      className="h-6 w-6 flex-shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                </div>
              ))}
            </div>
        </ScrollArea>
      )}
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
          <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
              <UploadCloud className="w-8 h-8 mb-4 text-muted-foreground" />
              <p className="mb-2 text-sm text-muted-foreground">
              <span className="font-semibold">Klicken zum Hochladen</span> oder per Drag & Drop
              </p>
              <p className="text-xs text-muted-foreground">PDFs (MAX 5MB pro Datei)</p>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="application/pdf"
          onChange={(e) => handleFilesChange(e.target.files)}
          disabled={isUploading}
          multiple
        />
      </div>
    </div>
  );
}
