
'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Image from 'next/image';
import { UploadCloud, X, Loader2, Camera } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { useStorage } from '@/firebase';
import { ref, uploadBytes, getDownloadURL, type FirebaseStorage } from 'firebase/storage';

interface PhotoUploadProps {
  onUrlsChange: (urls: string[]) => void;
  initialUrls?: string[];
}

async function uploadFile(storage: FirebaseStorage, file: File): Promise<string | null> {
    if (file.size > 15 * 1024 * 1024) { // 15MB limit
        alert("File size exceeds 15MB. Please choose a smaller image.");
        return null;
    }

    const storageRef = ref(storage, `begehungen/${Date.now()}-${file.name}`);

    try {
        const snapshot = await uploadBytes(storageRef, file);
        return await getDownloadURL(snapshot.ref);
    } catch (error) {
        console.error("Upload failed:", error);
        alert("Image upload failed. Please try again.");
        return null;
    }
}


export function PhotoUpload({ onUrlsChange, initialUrls = [] }: PhotoUploadProps) {
  const [previews, setPreviews] = useState<string[]>(initialUrls);
  const [isUploading, setIsUploading] = useState<boolean[]>(initialUrls.map(() => false));
  const fileInputRef = useRef<HTMLInputElement>(null);
  const storage = useStorage();

  const handleFileChange = useCallback(async (files: FileList | null) => {
    if (!files || !storage) {
        if(!storage) console.error("Firebase Storage is not available.");
        return;
    }

    const newLocalPreviews = Array.from(files).map(file => ({ file, tempUrl: URL.createObjectURL(file) }));

    // Update UI instantly with local previews
    setPreviews(prev => [...prev, ...newLocalPreviews.map(p => p.tempUrl)]);
    setIsUploading(prev => [...prev, ...new Array(files.length).fill(true)]);

    const uploadPromises = newLocalPreviews.map(p => uploadFile(storage, p.file));
    const uploadedUrls = await Promise.all(uploadPromises);

    const finalUrls = [...previews];
    
    // Replace temp URLs with final URLs
    newLocalPreviews.forEach((p, index) => {
        const tempUrlIndex = finalUrls.indexOf(p.tempUrl);
        if (tempUrlIndex !== -1) {
            if (uploadedUrls[index]) {
                finalUrls[tempUrlIndex] = uploadedUrls[index] as string;
            } else {
                // If upload failed, remove the preview
                finalUrls.splice(tempUrlIndex, 1);
            }
        }
        URL.revokeObjectURL(p.tempUrl);
    });

    setPreviews(finalUrls);
    setIsUploading(new Array(finalUrls.length).fill(false));
    onUrlsChange(finalUrls);

  }, [storage, onUrlsChange, previews]);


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
