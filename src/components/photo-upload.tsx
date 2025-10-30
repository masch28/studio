'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { UploadCloud, X, Loader2, Camera } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

interface PhotoUploadProps {
  onUrlsChange: (urls: string[]) => void;
  initialUrls?: string[];
}

export function PhotoUpload({ onUrlsChange, initialUrls = [] }: PhotoUploadProps) {
  const [previews, setPreviews] = useState<string[]>(initialUrls);
  const [isUploading, setIsUploading] = useState<boolean[]>(initialUrls.map(() => false));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);


  const handleFileChange = useCallback(async (files: FileList | null) => {
    if (!files) return;

    const newFiles = Array.from(files);
    const newPreviews = newFiles.map(file => ({ file, tempUrl: URL.createObjectURL(file) }));

    setPreviews(prev => [...prev, ...newPreviews.map(p => p.tempUrl)]);
    setIsUploading(prev => [...prev, ...new Array(newFiles.length).fill(true)]);
    
    const uploadPromises = newFiles.map(async (file, index) => {
      try {
        if (file.size > 15 * 1024 * 1024) { // 15MB limit
            alert(`File ${file.name} exceeds 15MB limit.`);
            return { tempUrl: newPreviews[index].tempUrl, finalUrl: null };
        }
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData,
        });

        const result = await response.json();
        
        if (response.ok && result.success) {
            return { tempUrl: newPreviews[index].tempUrl, finalUrl: result.url };
        } else {
             throw new Error(result.message || `Upload failed for ${file.name}`);
        }
      } catch (error) {
        console.error("Upload failed:", error);
        alert(`Upload failed for ${file.name}.`);
        return { tempUrl: newPreviews[index].tempUrl, finalUrl: null };
      }
    });

    const results = await Promise.all(uploadPromises);
    
    setPreviews(currentPreviews => {
        const updatedPreviews = [...currentPreviews];
        results.forEach(result => {
            const tempUrlIndex = updatedPreviews.indexOf(result.tempUrl);
            if (tempUrlIndex !== -1) {
                if (result.finalUrl) {
                    updatedPreviews[tempUrlIndex] = result.finalUrl;
                } else {
                    // Remove if upload failed
                    updatedPreviews.splice(tempUrlIndex, 1);
                }
            }
        });
        onUrlsChange(updatedPreviews);
        return updatedPreviews;
    });

    setIsUploading(prev => prev.slice(0, prev.length - newFiles.length));


  }, [onUrlsChange]);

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
    if (!isUploading.some(u=>u) && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files);
    }
  };


  const handleRemoveImage = (index: number) => {
    const newPreviews = [...previews];
    newPreviews.splice(index, 1);
    setPreviews(newPreviews);
    onUrlsChange(newPreviews);
  };

  const onButtonClick = () => {
    if (!isUploading.some(u=>u)) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {previews.map((preview, index) => (
          <div key={index} className="relative group w-full aspect-square">
             <Image
                src={preview}
                alt={`Preview ${index + 1}`}
                fill
                className="rounded-md object-cover"
              />
              {isUploading[index] && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-md">
                      <Loader2 className="h-6 w-6 animate-spin text-white" />
                  </div>
              )}
            {!isUploading[index] && <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={() => handleRemoveImage(index)}
                aria-label="Remove image"
                className="h-7 w-7"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>}
          </div>
        ))}
         <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={onButtonClick}
            className={cn(
                'flex flex-col items-center justify-center w-full aspect-square border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50 transition-colors',
                 isUploading.some(u => u) && 'cursor-not-allowed opacity-60',
                 isDragging && 'border-primary bg-primary/10'
            )}
        >
            <div className="flex flex-col items-center justify-center text-center">
                <Camera className="w-8 h-8 mb-2 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Foto hinzufügen</p>
            </div>
             <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => handleFileChange(e.target.files)}
                disabled={isUploading.some(u => u)}
                multiple
            />
        </div>
      </div>
    </div>
  );
}