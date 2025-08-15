
import React, { useState, useRef, useCallback } from 'react';
import { GeminiService } from '../services/geminiService';
import { blobToBase64 } from '../utils/audioUtils';
import { MicrophoneIcon, StopCircleIcon, ArrowPathIcon as LoadingIcon } from './Icons'; 
import Button from './Button';

interface AudioInputControlProps {
  geminiService: GeminiService | null;
  onTranscriptionComplete: (text: string) => void;
  inputTargetDescription: string; 
  className?: string;
}

const AudioInputControl: React.FC<AudioInputControlProps> = ({
  geminiService,
  onTranscriptionComplete,
  inputTargetDescription,
  className = '',
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleStartRecording = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Audio recording is not supported by your browser.');
      return;
    }
    if (!geminiService) {
      setError('AI Service not available for transcription.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setIsRecording(true);
      audioChunksRef.current = [];
      
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/ogg;codecs=opus';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
              mimeType = 'audio/wav';
               if (!MediaRecorder.isTypeSupported(mimeType)) {
                  mimeType = ''; 
               }
          }
      }
      
      const options = mimeType ? { mimeType } : {};
      mediaRecorderRef.current = new MediaRecorder(stream, options);
      
      console.log("Using MIME type for recording:", mediaRecorderRef.current.mimeType);

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        setIsRecording(false);
        setIsTranscribing(true);
        setError(null);

        if (audioChunksRef.current.length === 0) {
            console.warn("No audio data recorded.");
            setError("No audio data was captured. Please try again.");
            setIsTranscribing(false);
            stream.getTracks().forEach(track => track.stop());
            return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorderRef.current?.mimeType || 'audio/webm' });
        audioChunksRef.current = [];

        try {
          const base64AudioString = await blobToBase64(audioBlob);
          if (geminiService && typeof geminiService.transcribeAudio === 'function') {
            const transcription = await geminiService.transcribeAudio(base64AudioString, audioBlob.type);
            if (transcription !== null) {
              onTranscriptionComplete(transcription);
            } else {
              setError('Transcription failed or returned no text.');
            }
          } else {
             setError('Transcription service method is missing.');
          }
        } catch (e: any) {
          console.error('Error during audio processing or transcription:', e);
          setError(`Transcription error: ${e.message || 'Unknown error'}`);
        } finally {
          setIsTranscribing(false);
          stream.getTracks().forEach(track => track.stop()); 
        }
      };

      mediaRecorderRef.current.onerror = (event: Event) => {
        console.error('MediaRecorder error:', event);
        setError('An error occurred with the media recorder.');
        setIsRecording(false);
        setIsTranscribing(false);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
    } catch (err) {
      console.error('Error accessing microphone or starting recording:', err);
      setError(`Mic access failed: ${err instanceof Error ? err.message : String(err)}`);
      setIsRecording(false);
    }
  }, [geminiService, onTranscriptionComplete]);

  const handleStopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const toggleRecording = () => {
    if (isTranscribing) return; 
    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };
  
  let ButtonIconComponent = MicrophoneIcon;
  let iconClassName = "w-5 h-5";
  let titleText = `Start dictation for ${inputTargetDescription}`;

  if (isRecording) {
    ButtonIconComponent = StopCircleIcon;
    iconClassName = "w-5 h-5 text-red-400 animate-pulse";
    titleText = `Stop dictation for ${inputTargetDescription}`;
  } else if (isTranscribing) {
    ButtonIconComponent = LoadingIcon;
    iconClassName = "w-5 h-5 animate-spin";
    titleText = `Transcribing audio for ${inputTargetDescription}`;
  }

  return (
    <div className={`flex flex-col items-start ${className}`}>
      <Button
        onClick={toggleRecording}
        variant="secondary" 
        size="sm" // Consistent with other small action buttons
        disabled={isTranscribing || !geminiService}
        className="!p-2" // Adjusted padding for a more square/icon feel
        aria-label={titleText}
        title={titleText}
      >
        <ButtonIconComponent className={iconClassName} />
      </Button>
      {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
      {!geminiService && <p className="mt-1 text-xs text-yellow-400">AI Service not ready for STT.</p>}
    </div>
  );
};

export default AudioInputControl;