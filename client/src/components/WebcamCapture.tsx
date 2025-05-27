import React, { useRef, useState, useEffect } from 'react';
import { Button } from './Button';

interface WebcamCaptureProps {
  onCapture: (dataUrl: string) => void;
  onSkip?: () => void;
}

export const WebcamCapture: React.FC<WebcamCaptureProps> = ({ onCapture, onSkip }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);

  const startWebcam = async () => {
    setError(null);
    setVideoReady(false);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
    } catch (err) {
      setError("Impossible d'accéder à la webcam");
    }
  };

  // Attach stream to video element when stream changes
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play();
    }
  }, [stream]);

  // Detect when video is ready
  const handleCanPlay = () => {
    setVideoReady(true);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      setCaptured(dataUrl);
      onCapture(dataUrl);
      // Stop the webcam after capturing
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
    }
  };

  const reset = () => {
    setCaptured(null);
    setError(null);
    startWebcam(); // Restart webcam only when user wants to retake the photo
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {!captured && !stream && (
        <Button type="button" onClick={startWebcam} className="w-full">Prendre une photo</Button>
      )}
      {error && <div className="text-red-500 text-sm">{error}</div>}
      {stream && (
        <div className="flex flex-col items-center gap-2">
          <video
            ref={videoRef}
            className="rounded-lg w-40 h-40 object-cover bg-gray-200 border border-gray-400"
            autoPlay
            playsInline
            muted
            onCanPlay={handleCanPlay}
          />
          {!videoReady && (
            <div className="text-xs text-gray-500">Autorisez l'accès à la caméra et vérifiez qu'elle n'est pas utilisée ailleurs.</div>
          )}
          <div className="flex flex-row gap-2 w-full mt-2">
            <Button type="button" onClick={capturePhoto} className="w-full">Capturer</Button>
            <Button type="button" onClick={() => { setCaptured(null); setError(null); if (stream) { stream.getTracks().forEach(track => track.stop()); setStream(null); } }} className="w-full">Annuler</Button>
          </div>
        </div>
      )}
      {!stream && captured && (
        <div className="flex flex-col items-center gap-2">
          <img src={captured} alt="Aperçu" className="w-20 h-20 rounded-full object-cover mx-auto mt-2" />
          <div className={`flex ${onSkip ? 'flex-row gap-2' : 'flex-col gap-2'} w-full mt-2`}>
            <Button type="button" onClick={reset} className="w-full">Refaire la photo</Button>
            {onSkip && <Button type="button" onClick={onSkip} className="w-full">Utiliser sans photo</Button>}
          </div>
        </div>
      )}
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}; 