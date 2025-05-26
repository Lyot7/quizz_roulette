import React, { useRef, useState, useCallback, useEffect } from 'react';

interface CameraCaptureProps {
  onCapture: (photo: string) => void;
  autoStart?: boolean;
}

export default function CameraCapture({ onCapture, autoStart = true }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamAttempts, setStreamAttempts] = useState(0);
  const hasAutoStartedRef = useRef(false);

  const startCamera = useCallback(async () => {
    try {
      setIsCameraActive(true);
      console.log('Requesting camera access...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });

      console.log('Camera access granted, setting up video stream');
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          console.log('Video metadata loaded, playing video');
          videoRef.current?.play().catch(e => {
            console.error('Error playing video:', e);
            setError(`Error playing video: ${e.message}`);
          });
        };
        
        // Add onplaying event listener to confirm stream is actually playing
        videoRef.current.onplaying = () => {
          console.log('Video is now playing');
          setIsStreaming(true);
          setError(null);
        };
      }
    } catch (err: any) {
      setIsCameraActive(false);
      console.error('Error accessing camera:', err);
      setError(`Failed to access camera: ${err.message || 'Unknown error'}. Please allow camera access and try again.`);
      // Increment attempt counter to potentially try again
      setStreamAttempts(prev => prev + 1);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      try {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(track => track.stop());
        videoRef.current.srcObject = null;
        setIsStreaming(false);
        setIsCameraActive(false);
      } catch (err) {
        console.error('Error stopping camera:', err);
      }
    } else {
      setIsCameraActive(false);
    }
  }, []);

  // Auto-start camera when component mounts if autoStart is true
  useEffect(() => {
    if (autoStart && !hasAutoStartedRef.current) {
      hasAutoStartedRef.current = true;
      startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [autoStart, startCamera, stopCamera]);

  const takePhoto = useCallback(() => {
    if (!canvasRef.current || !videoRef.current) {
      console.error('Canvas or video ref is null');
      return;
    }

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (!context) {
        console.error('Could not get 2D context from canvas');
        return;
      }

      // Make sure video is actually playing and has dimensions
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        console.error('Video stream has no dimensions', video);
        setError('Video stream not ready. Please try again.');
        return;
      }

      console.log(`Taking photo with dimensions: ${video.videoWidth}x${video.videoHeight}`);
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Draw current video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert canvas to data URL (base64 encoded image)
      const photoData = canvas.toDataURL('image/jpeg', 0.8);
      
      // Stop camera
      stopCamera();
      
      // Send photo data to parent component
      onCapture(photoData);
    } catch (err) {
      console.error('Error taking photo:', err);
      setError('Failed to take photo. Please try again.');
    }
  }, [onCapture, stopCamera]);

  return (
    <div className="flex flex-col gap-4">
      {error && <div className="bg-red-100 text-red-700 p-3 rounded-md">{error}</div>}
      {!isCameraActive ? (
        <button
          onClick={startCamera}
          className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
        >
          {streamAttempts > 0 ? 'Retry Camera Access' : 'Start Camera'}
        </button>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="relative border-2 border-gray-300 rounded-md overflow-hidden bg-black">
            <video
              ref={videoRef}
              className="w-full max-h-[300px] object-cover bg-black"
              autoPlay
              playsInline
              muted
            />
          </div>
          <div className="flex gap-2 justify-center mt-2">
            <button
              onClick={takePhoto}
              className="bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors"
              disabled={!isStreaming}
            >
              Take Photo
            </button>
            <button
              onClick={stopCamera}
              className="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
            >
              Cancel
            </button>
          </div>
          {!isStreaming && (
            <div className="text-center text-gray-500 mt-2">Loading camera...</div>
          )}
        </div>
      )}
      {/* Hidden canvas for photo capture */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
} 