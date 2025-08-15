
import React, { useState, useCallback } from 'react';
import { DocumentArrowUpIcon, TrashIcon as ClearAllIcon } from './Icons';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;


interface FileUploadProps {
  onFilesAdded: (files: Array<{ name: string; content: string }>) => void;
  onClearAllFiles: () => void;
  hasExistingFiles: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFilesAdded, onClearAllFiles, hasExistingFiles }) => {
  const [error, setError] = useState<string | null>(null);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const extractTextFromPdf = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      fullText += textContent.items.map(item => ('str' in item ? item.str : '')).join(' ') + '\n';
    }
    return fullText;
  };

  const extractTextFromDocx = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  };

  const processFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) {
      setError(null);
      return;
    }

    setIsProcessingFiles(true);
    setError(null);

    const newlyProcessedFilesData: Array<{ name: string; content: string }> = [];
    const fileProcessingErrors: string[] = [];

    const filePromises = Array.from(files).map(async (file): Promise<{ name: string; content: string } | null> => {
      const acceptedMimeTypes = [
        'text/plain', 'text/markdown', 'application/json', 'application/pdf', 'text/html',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      const acceptedNameEndings = ['.txt', '.md', '.json', '.pdf', '.html', '.htm', '.docx'];
      const fileType = file.type;
      const fileNameLower = file.name.toLowerCase();
      const isValidMime = acceptedMimeTypes.includes(fileType);
      const isValidEnding = acceptedNameEndings.some(ending => fileNameLower.endsWith(ending));
      const isDocxByName = fileNameLower.endsWith('.docx');
      const isHtmlByName = fileNameLower.endsWith('.html') || fileNameLower.endsWith('.htm');
      const isPdfByName = fileNameLower.endsWith('.pdf');

      if (!isValidMime && !isValidEnding && !isDocxByName && !isHtmlByName && !isPdfByName) {
        fileProcessingErrors.push(`Invalid file type: ${file.name}. Please upload .txt, .md, .json, .pdf, .html, or .docx files.`);
        return null;
      }

      try {
        if (isDocxByName || fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          const textContent = await extractTextFromDocx(file);
          return { name: file.name, content: textContent };
        } else if (isPdfByName || fileType === 'application/pdf') {
          const textContent = await extractTextFromPdf(file);
          return { name: file.name, content: textContent };
        } else {
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
              const content = e.target?.result as string;
              resolve({ name: file.name, content });
            };
            reader.onerror = () => {
              fileProcessingErrors.push(`Error reading file: ${file.name}.`);
              reject(new Error(`Error reading file: ${file.name}.`));
            };
            reader.readAsText(file);
          });
        }
      } catch (e: any) {
        console.error(`Error processing file ${file.name}:`, e);
        fileProcessingErrors.push(`Error processing ${file.name}: ${e.message || 'Unknown error'}.`);
        return null;
      }
    });

    const results = await Promise.allSettled(filePromises);

    results.forEach((result: PromiseSettledResult<{ name: string; content: string } | null>) => {
      if (result.status === 'fulfilled') {
        const fileData = result.value;
        if (fileData) {
          newlyProcessedFilesData.push(fileData);
        }
      }
    });

    if (fileProcessingErrors.length > 0) {
      setError(fileProcessingErrors.join('\n'));
    }

    if (newlyProcessedFilesData.length > 0) {
      onFilesAdded(newlyProcessedFilesData);
    }
    setIsProcessingFiles(false);
  }, [onFilesAdded]);


  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    await processFiles(event.target.files);
    if (event.target) {
        event.target.value = '';
    }
  }, [processFiles]);

  const handleDragEnter = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer.items && event.dataTransfer.items.length > 0) {
        setIsDraggingOver(true);
    }
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
     if (!isDraggingOver) setIsDraggingOver(true);
  }, [isDraggingOver]);

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const dropZone = event.currentTarget;
    if (event.relatedTarget === null || (event.relatedTarget instanceof Node && !dropZone.contains(event.relatedTarget))) {
        setIsDraggingOver(false);
    }
  }, []);

  const handleDrop = useCallback(async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingOver(false);
    await processFiles(event.dataTransfer.files);
  }, [processFiles]);
  
  const processingMessage = 'Processing files...';
  const uploadButtonText = isProcessingFiles ? processingMessage : (hasExistingFiles ? 'Add more files' : 'Upload file(s)');

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-1">
        <label htmlFor="file-upload-input" className="block text-sm font-medium text-slate-300">
          Upload Data File(s) (.txt, .md, .json, .pdf, .html, .htm, .docx)
        </label>
        {hasExistingFiles && !isProcessingFiles && (
          <button
            type="button"
            onClick={onClearAllFiles}
            className="text-xs text-[#0c7ff2] hover:text-blue-400 flex items-center"
            aria-label="Clear all uploaded files"
          >
            <ClearAllIcon className="w-3.5 h-3.5 mr-1" /> Clear All
          </button>
        )}
      </div>
      <div
        className={`mt-1 flex flex-col items-center justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors
          ${isDraggingOver ? 'border-[#0c7ff2] bg-[#182634]/50' : 'border-[#314d68] hover:border-[#0c7ff2]/70 bg-[#101a23]/50'}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-live="polite"
      >
        <DocumentArrowUpIcon className="mx-auto h-10 w-10 text-slate-500 mb-2" />
        <div className="text-center">
          <label
            htmlFor="file-upload-input"
            className={`relative cursor-pointer rounded-md font-medium text-[#0c7ff2] hover:text-blue-400 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-offset-[#101a23] focus-within:ring-[#0c7ff2] px-2 py-1 ${isProcessingFiles ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <span>{uploadButtonText}</span>
            <input 
              id="file-upload-input" 
              name="file-upload" 
              type="file" 
              multiple={true}
              className="sr-only" 
              onChange={handleFileChange} 
              accept=".txt,.md,.json,.pdf,.html,.htm,.docx,text/plain,text/markdown,application/json,application/pdf,text/html,application/vnd.openxmlformats-officedocument.wordprocessingml.document" 
              disabled={isProcessingFiles} 
            />
          </label>
          {!isProcessingFiles && <span className="text-sm text-slate-400 pl-1">or drag and drop</span>}
        </div>
        {!isProcessingFiles && <p className="text-xs text-slate-500 mt-1">PDF/DOCX: Large files may take time.</p>}
        {isDraggingOver && !isProcessingFiles && <p className="text-sm text-[#0c7ff2] mt-1">Drop files here!</p>}
      </div>
      {error && <p className="mt-2 text-sm text-red-400 whitespace-pre-wrap">{error}</p>}
    </div>
  );
};

export default FileUpload;