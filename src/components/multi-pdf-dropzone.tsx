
'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { FileText, UploadCloud, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import type { Document } from '@/lib/types';

interface MultiPdfDropzoneProps {
  onDocumentsChange: (documents: Document[]) => void;
  initialDocuments?: Document[] | null;
}

export function MultiPdfDropzone({ onDocumentsChange, initialDocuments }: MultiPdfDropzoneProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [namingDialogOpen, setNamingDialogOpen] = useState(false);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [documentName, setDocumentName] = useState('');

  useEffect(() => {
    setDocuments(initialDocuments || []);
  }, [initialDocuments]);

  const handleFileSelect = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    // For simplicity, we handle one file at a time for naming.
    // The input can still accept multiple, but we'll process the first one.
    const file = files[0];
    
    if (file.type !== 'application/pdf') {
        alert(`Invalid file type: ${file.name}. Only PDFs are allowed.`);
        return;
    }
    if (file.size > 10 * 1024 * 1024) { // 10MB limit
        alert(`File size exceeds 10MB: ${file.name}.`);
        return;
    }

    setCurrentFile(file);
    setDocumentName(file.name.replace(/\.pdf$/i, ''));
    setNamingDialogOpen(true);

  }, []);
  
  const handleNameSubmit = async () => {
    if (!currentFile || !documentName) return;

    setNamingDialogOpen(false);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', currentFile);
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.success && result.url) {
        const newDocument: Document = { 
            url: result.url, 
            name: documentName,
            uploadedAt: new Date().toISOString(),
            uploadedBy: "Admin" // Mocked user
        };
        const updatedDocuments = [...documents, newDocument];
        setDocuments(updatedDocuments);
        onDocumentsChange(updatedDocuments);
      } else {
        throw new Error(result.message || `Upload failed for ${currentFile.name}`);
      }
    } catch (error) {
      console.error("Upload failed:", error);
      alert(`Upload failed for ${currentFile.name}. Please try again.`);
    } finally {
      setIsUploading(false);
      setCurrentFile(null);
      setDocumentName('');
    }
  };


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
      handleFileSelect(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (urlToRemove: string) => {
    const updatedDocs = documents.filter(doc => doc.url !== urlToRemove);
    setDocuments(updatedDocs);
    onDocumentsChange(updatedDocs);
  };

  const onButtonClick = () => {
    if (!isUploading) {
        fileInputRef.current?.click();
    }
  };

  return (
    <div className="w-full space-y-2">
      {documents.length > 0 && (
        <ScrollArea className="h-32 w-full rounded-md border p-2">
            <div className="space-y-2">
              {documents.map((doc) => (
                <div key={doc.url} className="relative group w-full flex items-center justify-between rounded-md p-2 bg-muted/50">
                    <div className='flex items-center gap-3 overflow-hidden'>
                        <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                        <span className='text-sm font-medium truncate'>{doc.name}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveFile(doc.url)}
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
          'flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-accent/50 transition-colors',
          isDragging && !isUploading ? 'border-primary bg-primary/10' : 'border-input',
          isUploading && 'cursor-not-allowed opacity-60'
        )}
      >
        {isUploading ? (
          <div className="flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 text-muted-foreground animate-spin" />
              <p className="text-sm text-muted-foreground">Uploading...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
              <UploadCloud className="w-6 h-6 mb-2 text-muted-foreground" />
              <p className="mb-1 text-sm text-muted-foreground">
              <span className="font-semibold">Klicken zum Hochladen</span> oder per Drag & Drop
              </p>
              <p className="text-xs text-muted-foreground">PDFs (MAX 10MB pro Datei)</p>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="application/pdf"
          onChange={(e) => handleFileSelect(e.target.files)}
          disabled={isUploading}
          multiple
        />
      </div>
      
       <Dialog open={namingDialogOpen} onOpenChange={setNamingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dokument benennen</DialogTitle>
          </DialogHeader>
          <div className="px-4 py-4 space-y-2">
            <Label htmlFor="doc-name">Name des Dokuments</Label>
            <Input
              id="doc-name"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="z.B. Servicevertrag 2024"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNamingDialogOpen(false)}>Abbrechen</Button>
            <Button onClick={handleNameSubmit}>Speichern und Hochladen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
