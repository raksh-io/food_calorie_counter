import React, { useState, useRef, useEffect } from 'react';
import { Camera, UploadCloud, X, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CalorieAnalyzer() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [portionGrams, setPortionGrams] = useState(100);
  const [resultPortion, setResultPortion] = useState(100);
  const [stream, setStream] = useState(null);
  
  const [classes, setClasses] = useState([]);
  const [isFeedbackMode, setIsFeedbackMode] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState(null);
  const [selectedCorrection, setSelectedCorrection] = useState("");
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const startCamera = async () => {
    setCameraError(null);
    setPreviewUrl(null);
    setFile(null);
    setResult(null);
    setIsLoading(true);

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" },
        audio: false 
      });
      setStream(mediaStream);
      setIsCameraActive(true);
    } catch (err) {
      console.error("Error accessing camera:", err);
      setCameraError("Camera access denied or unavailable.");
      setIsCameraActive(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const bindStream = async () => {
      if (isCameraActive && stream && videoRef.current) {
        try {
          videoRef.current.srcObject = stream;
          await new Promise((resolve) => {
            if (!videoRef.current) return resolve();
            videoRef.current.onloadedmetadata = resolve;
          });
          if (isMounted && videoRef.current) {
            await videoRef.current.play();
          }
        } catch (err) {
          console.error("Playback failed:", err);
        }
      }
    };
    bindStream();
    return () => { isMounted = false; };
  }, [isCameraActive, stream]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsCameraActive(false);
  };

  useEffect(() => {
    fetch('http://127.0.0.1:8000/classes')
      .then(res => res.json())
      .then(data => {
        if(data.classes) {
          setClasses(data.classes);
          setSelectedCorrection(data.classes[0] || "");
        }
      })
      .catch(err => console.error("Could not fetch classes", err));
    return () => stopCamera();
  }, []);

  const captureFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const imageFile = new File([blob], "camera_capture.jpg", { type: "image/jpeg" });
          setFile(imageFile);
          setPreviewUrl(URL.createObjectURL(imageFile));
          stopCamera();
          setResult(null);
          setError(null);
          setPortionGrams(100);
          setIsFeedbackMode(false);
          setFeedbackStatus(null);
        }
      }, "image/jpeg", 0.9);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setResult(null);
      setError(null);
      setPortionGrams(100);
      setIsFeedbackMode(false);
      setFeedbackStatus(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Please select an image first.");
      return;
    }
    setError(null);
    setResult(null);
    setIsLoading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("portion", portionGrams);

    try {
      const response = await fetch(`http://127.0.0.1:8000/predict?portion=${portionGrams}`, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("Network response was not ok");
      const data = await response.json();
      setResult(data);
      setResultPortion(portionGrams);
    } catch (err) {
      setError("Error connecting to the backend. Is it running?");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedbackSubmit = async () => {
    if(!result?.filename) return;
    setFeedbackStatus("submitting");
    try {
      const res = await fetch("http://127.0.0.1:8000/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: result.filename, correct_label: selectedCorrection })
      });
      if (!res.ok) throw new Error("Failed to submit feedback");
      setFeedbackStatus("success");
      setIsFeedbackMode(false);
    } catch(err) {
      setFeedbackStatus("error");
      console.error(err);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white/80 backdrop-blur-md border border-gray-100 shadow-2xl rounded-2xl overflow-hidden my-8">
      <div className="p-8 md:p-12">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 mb-3 tracking-tight">Analyze your meal</h2>
          <p className="text-gray-500 font-medium">Upload or capture a photo to get started</p>
        </div>

        {cameraError && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-6 flex items-center gap-3 border border-red-100">
            <AlertCircle size={20} /> {cameraError}
          </div>
        )}

        <AnimatePresence mode="wait">
          {isCameraActive ? (
            <motion.div 
              key="camera"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-2xl overflow-hidden mb-8 bg-black shadow-inner relative"
            >
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-[400px] object-cover" />
              <canvas ref={canvasRef} className="hidden" />
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent flex gap-4">
                <button onClick={captureFrame} type="button" className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 px-6 rounded-full flex items-center justify-center gap-2 transition-colors">
                  <Camera size={20} /> Capture
                </button>
                <button onClick={stopCamera} type="button" className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white py-3 px-4 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
            </motion.div>
          ) : previewUrl ? (
            <motion.div 
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative mb-8 rounded-2xl overflow-hidden shadow-md group"
            >
              <img src={previewUrl} alt="Preview" className="w-full h-[350px] object-cover block" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <button 
                  onClick={() => { setPreviewUrl(null); setFile(null); setResult(null); }}
                  className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white border-2 border-white/50 rounded-full p-4 transition-all hover:scale-110"
                >
                  <X size={24} />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.form 
              key="upload"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onSubmit={handleSubmit} 
              className="mb-8"
            >
              <div className="relative mb-6">
                <input type="file" accept="image/*" onChange={handleFileChange} id="file-input" className="hidden" />
                <label htmlFor="file-input" className="border-2 border-dashed border-gray-300 rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 bg-gray-50 hover:border-emerald-500 hover:bg-emerald-50/50 flex flex-col items-center justify-center gap-4 group">
                  <div className="bg-white p-5 rounded-2xl shadow-sm group-hover:shadow-md transition-shadow group-hover:scale-110 duration-300">
                    <UploadCloud size={32} className="text-emerald-500" />
                  </div>
                  <div className="font-semibold text-gray-700 text-lg">Drag & Drop or click to browse</div>
                  <div className="text-sm text-gray-500 font-medium">Supports JPG, PNG, HEIC</div>
                </label>
              </div>
              
              <button type="button" onClick={startCamera} className="w-full bg-white border border-gray-200 hover:border-gray-300 text-gray-800 font-semibold py-4 px-6 rounded-2xl flex items-center justify-center gap-2 transition-all hover:bg-gray-50 shadow-sm">
                <Camera size={20} className="text-gray-500" /> Use Camera
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {previewUrl && !isCameraActive && (
          <button 
            onClick={handleSubmit} 
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-4 px-6 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            disabled={isLoading}
          >
            {isLoading ? <><RefreshCw size={20} className="animate-spin" /> Analyzing Image...</> : "Analyze Food"}
          </button>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl mt-6 flex items-center gap-3 border border-red-100 font-medium">
            <AlertCircle size={20} /> {error}
          </div>
        )}

        {/* Results Section */}
        {isLoading && (
          <div className="mt-10 flex flex-col gap-5">
            <div className="skeleton h-16 w-full"></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="skeleton h-24 rounded-2xl"></div>
              <div className="skeleton h-24 rounded-2xl"></div>
              <div className="skeleton h-24 rounded-2xl"></div>
            </div>
            <div className="skeleton h-24 w-full rounded-2xl mt-4"></div>
          </div>
        )}

        {!isLoading && result && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 pt-10 border-t border-gray-100"
          >
            {result.message && !result.food ? (
              <div className="text-center text-amber-600 font-semibold bg-amber-50 p-6 rounded-2xl">{result.message}</div>
            ) : (
              <div>
                {result.confidence < 0.6 && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-sm mb-8 flex items-center gap-3 font-medium">
                    <AlertCircle size={18} /> Confidence is low, this might be {result.food.replace(/_/g, ' ')}.
                  </div>
                )}

                <div className="flex justify-between items-start mb-10">
                  <div>
                    <h3 className="text-3xl font-extrabold capitalize text-gray-900 mb-1 tracking-tight">{result.food.replace(/_/g, ' ')}</h3>
                    <div className="text-sm font-medium text-emerald-600 flex items-center gap-1.5">
                       <CheckCircle2 size={14} /> {Math.round(result.confidence * 100)}% Match
                    </div>
                  </div>
                  {result.calories !== null && (
                    <div className="text-right bg-emerald-50 px-5 py-3 rounded-2xl border border-emerald-100">
                      <div className="text-4xl font-extrabold text-emerald-600 leading-none mb-1">
                        {Math.round(result.calories * (portionGrams / resultPortion))}
                      </div>
                      <div className="text-xs font-bold text-emerald-700/70 uppercase tracking-widest">Calories</div>
                    </div>
                  )}
                </div>

                {result.protein !== null && (
                  <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="bg-gray-50 p-5 rounded-2xl text-center border border-gray-100">
                      <div className="text-2xl font-bold text-gray-900 mb-1">{Math.round(result.protein * (portionGrams / resultPortion))}g</div>
                      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Protein</div>
                    </div>
                    <div className="bg-gray-50 p-5 rounded-2xl text-center border border-gray-100">
                      <div className="text-2xl font-bold text-gray-900 mb-1">{Math.round(result.carbs * (portionGrams / resultPortion))}g</div>
                      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Carbs</div>
                    </div>
                    <div className="bg-gray-50 p-5 rounded-2xl text-center border border-gray-100">
                      <div className="text-2xl font-bold text-gray-900 mb-1">{Math.round(result.fat * (portionGrams / resultPortion))}g</div>
                      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Fat</div>
                    </div>
                  </div>
                )}

                <div className="bg-gray-50 p-6 md:p-8 rounded-3xl border border-gray-100 mb-8">
                  <div className="flex justify-between items-center mb-6">
                    <span className="font-bold text-gray-700">Portion Size</span>
                    <span className="text-emerald-600 font-extrabold bg-emerald-100/50 px-4 py-1.5 rounded-full">{portionGrams}g</span>
                  </div>
                  <input type="range" min="50" max="1000" step="10" value={portionGrams} onChange={(e) => setPortionGrams(Number(e.target.value))} className="range-slider w-full" />
                  {result.calories_range && (
                     <div className="text-xs font-medium text-gray-500 mt-5 text-center bg-white py-2 rounded-lg shadow-sm border border-gray-100">
                       Estimated range: <span className="font-bold text-gray-700">{Math.round(result.calories_range.min * (portionGrams / resultPortion))} - {Math.round(result.calories_range.max * (portionGrams / resultPortion))} kcal</span>
                     </div>
                  )}
                </div>

                <div className="text-center pt-4">
                  {feedbackStatus === 'success' ? (
                    <div className="text-emerald-600 text-sm font-semibold flex items-center justify-center gap-2 bg-emerald-50 py-3 rounded-xl border border-emerald-100">
                      <CheckCircle2 size={16} /> Thanks for helping us improve!
                    </div>
                  ) : isFeedbackMode ? (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }} 
                      animate={{ opacity: 1, height: 'auto' }} 
                      className="bg-gray-50 p-6 rounded-2xl border border-gray-100"
                    >
                      <p className="text-sm font-medium text-gray-600 mb-4">Correct the food name:</p>
                      <div className="flex flex-col sm:flex-row gap-3 justify-center items-stretch">
                        <select 
                          value={selectedCorrection} 
                          onChange={e => setSelectedCorrection(e.target.value)}
                          className="px-4 py-3 rounded-xl border border-gray-200 outline-none bg-white font-medium text-gray-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all shadow-sm flex-1"
                        >
                          {classes.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                        </select>
                        <button 
                          className="bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 px-6 rounded-xl transition-colors shadow-sm disabled:opacity-50" 
                          onClick={handleFeedbackSubmit} 
                          disabled={feedbackStatus === 'submitting'}
                        >
                          {feedbackStatus === 'submitting' ? '...' : 'Save'}
                        </button>
                      </div>
                      <button onClick={() => setIsFeedbackMode(false)} className="text-sm font-medium text-gray-500 hover:text-gray-800 mt-4 underline-offset-4 hover:underline">Cancel</button>
                    </motion.div>
                  ) : (
                    <button onClick={() => setIsFeedbackMode(true)} className="text-sm font-medium text-gray-500 hover:text-gray-800 underline-offset-4 hover:underline transition-colors">
                      Not accurate? Suggest a correction
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
