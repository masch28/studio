
'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { UploadCloud, X, Loader2, Camera } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { useStorage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface PhotoUploadProps {
  onUrlsChange: (urls: string[]) => void;
  initialUrls?: string[];
}

export function PhotoUpload({ onUrlsChange, initialUrls = [] }: PhotoUploadProps) {
  const [previews, setPreviews] = useState<string[]>(initialUrls);
  const [isUploading, setIsUploading] = useState<boolean[]>(initialUrls.map(() => false));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const storage = useStorage();

  const handleFileChange = useCallback(async (files: FileList | null) => {
    if (!files || !storage) return;

    const newPreviews = [...previews];
    const newIsUploading = [...isUploading];

    const uploadPromises = Array.from(files).map(async (file, index) => {
        const localIndex = previews.length + index;
        const tempUrl = URL.createObjectURL(file);
        
        newPreviews[localIndex] = tempUrl;
        newIsUploading[localIndex] = true;
        setPreviews([...newPreviews]);
        setIsUploading([...newIsUploading]);

        if (file.size > 15 * 1024 * 1024) { // 15MB limit
            alert("File size exceeds 15MB. Please choose a smaller image.");
            newIsUploading[localIndex] = false;
            setIsUploading(newIsUploading);
            return null;
        }

        const storageRef = ref(storage, `begehungen/${Date.now()}-${file.name}`);

        try {
            const snapshot = await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(snapshot.ref);
            URL.revokeObjectURL(tempUrl);
            return downloadURL;
        } catch (error) {
            console.error("Upload failed:", error);
            alert("Image upload failed. Please try again.");
            return null;
        } finally {
            newIsUploading[localIndex] = false;
            setIsUploading(newIsUploading);
        }
    });

    const settledUrls = await Promise.all(uploadPromises);
    const successfulUrls = settledUrls.filter((url): url is string => url !== null);
    
    if (successfulUrls.length > 0) {
        const finalUrls = [...initialUrls, ...successfulUrls];
        onUrlsChange(finalUrls);
    }
  }, [storage, onUrlsChange, previews, isUploading, initialUrls]);


  const handleRemoveImage = (index: number) => {
    const newPreviews = [...previews];
    newPreviews.splice(index, 1);
    setPreviews(newPreviews);
    onUrlsChange(newPreviews);
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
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
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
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
            </div>
          </div>
        ))}
         <button
            type="button"
            onClick={onButtonClick}
            className={cn(
                'flex flex-col items-center justify-center w-full aspect-square border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50 transition-colors',
                 isUploading.some(u => u) && 'cursor-not-allowed opacity-60'
            )}
            disabled={isUploading.some(u => u)}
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
        </button>
      </div>
    </div>
  );
}
