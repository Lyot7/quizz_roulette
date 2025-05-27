import React, { useRef, useState } from 'react';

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

  const startWebcam = async () => {
    setError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
    } catch (err) {
      setError("Impossible d'accéder à la webcam");
    }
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
      stopWebcam();
    }
  };

  const stopWebcam = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const reset = () => {
    setCaptured(null);
    setError(null);
    stopWebcam();
  };

  return (
    <div className="flex flex-col items-center gap-2">
      {!captured && !stream && (
        <Button type="button" onClick={startWebcam} className="w-full">Prendre une photo</Button>
      )}
      {error && <div className="text-red-500 text-sm">{error}</div>}
      {stream && !captured && (
        <div className="flex flex-col items-center gap-2">
          <video ref={videoRef} className="rounded-lg w-40 h-40 object-cover bg-black" autoPlay playsInline />
          <Button type="button" onClick={capturePhoto} className="w-full mt-2">Capturer</Button>
          <Button type="button" onClick={reset} className="w-full mt-1">Annuler</Button>
        </div>
      )}
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      {captured && (
        <div className="flex flex-col items-center gap-2">
          <img src={captured} alt="Aperçu" className="w-20 h-20 rounded-full object-cover mx-auto mt-2" />
          <Button type="button" onClick={reset} className="w-full mt-2">Refaire la photo</Button>
          {onSkip && <Button type="button" onClick={onSkip} className="w-full mt-1">Utiliser sans photo</Button>}
        </div>
      )}
    </div>
  );
};

import { Button } from './Button'; 