
'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { UploadCloud, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

interface ImageDropzoneProps {
  currentImageUrl?: string | null;
  onImageChange: (url: string) => void;
}

export function ImageDropzone({ currentImageUrl, onImageChange }: ImageDropzoneProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPreview(currentImageUrl || null);
  }, [currentImageUrl]);

  const handleFileChange = useCallback(async (file: File | null) => {
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      alert("File size exceeds 2MB. Please choose a smaller image.");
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
        setPreview(result.url);
        onImageChange(result.url);
      } else {
        throw new Error(result.message || 'Upload failed');
      }
    } catch (error) {
      console.error("Upload failed:", error);
      alert("Image upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }, [onImageChange]);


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

  const handleRemoveImage = () => {
    setPreview(null);
    onImageChange('');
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
      {preview ? (
        <div className="relative group w-full max-w-[200px]">
          <div className="aspect-[4/3] relative">
            <Image
              src={preview}
              alt="Gauge preview"
              fill
              className="rounded-md object-contain"
            />
          </div>
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
            <Button
              type="button"
              variant="destructive"
              size="icon"
              onClick={handleRemoveImage}
              aria-label="Remove image"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={onButtonClick}
          className={cn(
            'flex flex-col items-center justify-center w-full h-full min-h-[150px] aspect-[4/3] border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50 transition-colors',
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
                <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-muted-foreground">SVG, PNG, JPG or GIF (MAX. 2MB)</p>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={(e) => handleFileChange(e.target.files ? e.target.files[0] : null)}
            disabled={isUploading}
          />
        </div>
      )}
    </div>
  );
}
