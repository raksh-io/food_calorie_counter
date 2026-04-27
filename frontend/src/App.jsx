import { useState, useRef, useEffect } from 'react'
import './index.css'

function App() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [portionGrams, setPortionGrams] = useState(100)
  const [resultPortion, setResultPortion] = useState(100)
  const [stream, setStream] = useState(null)
  
  const [classes, setClasses] = useState([])
  const [isFeedbackMode, setIsFeedbackMode] = useState(false)
  const [feedbackStatus, setFeedbackStatus] = useState(null)
  const [selectedCorrection, setSelectedCorrection] = useState("")
  
  const videoRef = useRef(null)
  const canvasRef = useRef(null)

  const startCamera = async () => {
    setCameraError(null);
    setPreviewUrl(null);
    setFile(null);
    setResult(null);
    setIsLoading(true); // Re-use loading state for transition

    try {
      console.log("Requesting camera access...");
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false 
      });
      
      console.log("Stream acquired:", mediaStream.id);
      setStream(mediaStream);
      setIsCameraActive(true);
    } catch (err) {
      console.error("Error accessing camera:", err);
      if (err.name === 'NotAllowedError') {
        setCameraError("Camera access denied. Please click the camera icon in your address bar to allow permissions.");
      } else if (err.name === 'NotFoundError') {
        setCameraError("No camera hardware found. Please check your connection.");
      } else {
        setCameraError("Camera failed to start. Check if another app (Zoom, Teams) is using it.");
      }
      setIsCameraActive(false);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    const bindStream = async () => {
      if (isCameraActive && stream && videoRef.current) {
        try {
          // Reset srcObject to be sure
          videoRef.current.srcObject = stream;
          
          // Wait for metadata to ensure video dimensions are known
          await new Promise((resolve) => {
            if (!videoRef.current) return resolve();
            videoRef.current.onloadedmetadata = resolve;
          });

          if (isMounted && videoRef.current) {
            await videoRef.current.play();
            console.log("Playback started");
          }
        } catch (err) {
          console.error("Playback failed inside effect:", err);
        }
      }
    };

    bindStream();
    return () => { isMounted = false; };
  }, [isCameraActive, stream])

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => {
        track.stop();
        console.log("Track stopped:", track.label);
      });
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }

  // Cleanup on unmount
  useEffect(() => {
    // Fetch classes
    fetch('http://127.0.0.1:8000/classes')
      .then(res => res.json())
      .then(data => {
        if(data.classes) {
          setClasses(data.classes)
          setSelectedCorrection(data.classes[0] || "")
        }
      })
      .catch(err => console.error("Could not fetch classes", err))
      
    return () => stopCamera()
  }, [])

  const captureFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current
      const canvas = canvasRef.current
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      canvas.toBlob((blob) => {
        if (blob) {
          const imageFile = new File([blob], "camera_capture.jpg", { type: "image/jpeg" })
          setFile(imageFile)
          setPreviewUrl(URL.createObjectURL(imageFile))
          stopCamera()
          setResult(null)
          setError(null)
          setPortionGrams(100)
          setIsFeedbackMode(false)
          setFeedbackStatus(null)
        }
      }, "image/jpeg", 0.9)
    }
  }


  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile)
      setPreviewUrl(URL.createObjectURL(selectedFile))
      setResult(null) // clear previous
      setError(null)
      setPortionGrams(100)
      setIsFeedbackMode(false)
      setFeedbackStatus(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) {
      setError("Please select an image first.")
      return
    }
    setError(null)
    setResult(null)
    setIsLoading(true)

    const formData = new FormData()
    formData.append("file", file)
    formData.append("portion", portionGrams)

    try {
      const response = await fetch(`http://127.0.0.1:8000/predict?portion=${portionGrams}`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Network response was not ok")
      }

      const data = await response.json()
      setResult(data)
      setResultPortion(portionGrams)
    } catch (err) {
      setError("Error connecting to the backend. Is it running?")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFeedbackSubmit = async () => {
    if(!result?.filename) return;
    setFeedbackStatus("submitting")
    try {
      const res = await fetch("http://127.0.0.1:8000/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          filename: result.filename,
          correct_label: selectedCorrection
        })
      });
      if (!res.ok) throw new Error("Failed to submit feedback")
      setFeedbackStatus("success")
      setIsFeedbackMode(false) // Optionally keep open to show success, but it's handled in render
    } catch(err) {
      setFeedbackStatus("error")
      console.error(err)
    }
  }

  const SkeletonLoader = () => (
    <div className="loading-container">
      <div className="skeleton" style={{ height: '80px', width: '100%' }}></div>
      <div className="macro-grid">
        <div className="skeleton" style={{ height: '80px' }}></div>
        <div className="skeleton" style={{ height: '80px' }}></div>
        <div className="skeleton" style={{ height: '80px' }}></div>
      </div>
      <div className="skeleton" style={{ height: '100px', width: '100%' }}></div>
    </div>
  )

  return (
    <div className="container">
      <div className="card">
        <header>
          <h1>AI Food Calorie Estimator</h1>
          <p className="subtitle">Discover the nutritional profile of your meal</p>
        </header>
        
        {cameraError && <div className="error-message">{cameraError}</div>}

        {isCameraActive ? (
          <div className="image-preview-container" style={{ background: '#000', marginBottom: '20px' }}>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="camera-preview"
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <div style={{ display: 'flex', gap: '12px', padding: '16px', background: 'var(--card-bg)' }}>
              <button onClick={captureFrame} type="button" className="submit-btn" style={{ flex: 2}}>
                <span>📸</span> Capture Photo
              </button>
              <button onClick={stopCamera} type="button" className="submit-btn secondary" style={{ flex: 1 }}>
                Cancel
              </button>
            </div>
          </div>
        ) : previewUrl && (
          <div className="image-preview-container">
            <img src={previewUrl} alt="Preview" className="image-preview" />
          </div>
        )}
        
        {!isCameraActive && (
          <form onSubmit={handleSubmit} className="upload-form">
            <div className="file-input-wrapper">
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange}
                id="file-input"
                className="file-input"
              />
              <label htmlFor="file-input" className="file-input-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                </svg>
                <span>{file ? file.name : "Drag & Drop or Choose Image"}</span>
              </label>
            </div>
            
            <div className="button-group">
              <button type="button" onClick={startCamera} className="submit-btn secondary" style={{ flex: 1 }}>
                <span>📷</span> Use Camera
              </button>
              <button type="submit" className="submit-btn" disabled={!file || isLoading} style={{ flex: 2 }}>
                {isLoading ? "Analyzing..." : "Analyze Food"}
              </button>
            </div>
          </form>
        )}

        {error && <div className="error-message">{error}</div>}

        <div className="results-section">
          <h2>Analysis Results</h2>
          
          {isLoading && <SkeletonLoader />}

          {!isLoading && result ? (
            <div className="result-card-container">
              {result.message && !result.food ? (
                 <div className="empty-result">
                    <p style={{color: 'var(--accent-warm)', fontWeight: '600'}}>{result.message}</p>
                 </div>
              ) : (
                <div className="analysis-content">
                  {result.confidence < 0.6 && (
                    <div className="warning-note">
                      <span>💡</span> Note: This looks like it might be {result.food.replace(/_/g, ' ')}. Confidence is a bit low.
                    </div>
                  )}

                  <div className="prediction-header">
                    <div className="prediction-main">
                      <span className="prediction-food">{result.food.replace(/_/g, ' ')}</span>
                      <span className="prediction-confidence">
                        Confidence: {Math.round(result.confidence * 100)}%
                      </span>
                    </div>
                    
                    {result.calories !== null && (
                      <div className="calorie-display">
                        <div className="calorie-value">
                          {Math.round(result.calories * (portionGrams / resultPortion))}
                        </div>
                        <div className="calorie-label">Calories (kcal)</div>
                      </div>
                    )}
                  </div>

                  {result.calories_range && (
                    <div className="range-info">
                      Estimated range: {Math.round(result.calories_range.min * (portionGrams / resultPortion))} - {Math.round(result.calories_range.max * (portionGrams / resultPortion))} kcal
                    </div>
                  )}

                  {result.protein !== null && (
                    <div className="macro-grid">
                      <div className="macro-item">
                        <span className="macro-val">{Math.round(result.protein * (portionGrams / resultPortion))}g</span>
                        <span className="macro-name">Protein</span>
                      </div>
                      <div className="macro-item">
                        <span className="macro-val">{Math.round(result.carbs * (portionGrams / resultPortion))}g</span>
                        <span className="macro-name">Carbs</span>
                      </div>
                      <div className="macro-item">
                        <span className="macro-val">{Math.round(result.fat * (portionGrams / resultPortion))}g</span>
                        <span className="macro-name">Fat</span>
                      </div>
                    </div>
                  )}

                  <div className="slider-section">
                    <div className="slider-header">
                      <span>Adjust Portion Size</span>
                      <span className="slider-value">{portionGrams}g</span>
                    </div>
                    <input 
                      type="range" 
                      min="50" 
                      max="1000" 
                      step="10" 
                      value={portionGrams} 
                      onChange={(e) => setPortionGrams(Number(e.target.value))}
                      className="slider" 
                    />
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '12px', fontStyle: 'italic' }}>
                      * Nutritional values are estimates based on your selected portion.
                    </p>
                  </div>

                  {/* Feedback UI */}
                  <div style={{ marginTop: '32px', textAlign: 'center' }}>
                    {feedbackStatus === 'success' ? (
                      <div style={{ color: 'var(--accent-olive)', fontSize: '14px', fontWeight: 'bold' }}>✓ Thanks for your feedback!</div>
                    ) : isFeedbackMode ? (
                      <div className="feedback-container">
                        <p style={{fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px'}}>Correct the food name:</p>
                        <div style={{display: 'flex', gap: '8px', justifyContent: 'center'}}>
                          <select 
                            className="feedback-select"
                            value={selectedCorrection} 
                            onChange={e => setSelectedCorrection(e.target.value)}
                            style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border-soft)' }}
                          >
                            {classes.map(c => (
                              <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                            ))}
                          </select>
                          <button className="submit-btn" style={{padding: '8px 16px', fontSize: '13px'}} onClick={handleFeedbackSubmit} disabled={feedbackStatus === 'submitting'}>
                            {feedbackStatus === 'submitting' ? '...' : 'Save'}
                          </button>
                        </div>
                        <button onClick={() => setIsFeedbackMode(false)} style={{background: 'none', border: 'none', color: '#991b1b', fontSize: '12px', marginTop: '12px', cursor: 'pointer'}}>Cancel</button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setIsFeedbackMode(true)} 
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline'}}
                      >
                        Not accurate? Help us improve
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : !isLoading && !result ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              <p>Your nutritional breakdown will appear here.</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default App
