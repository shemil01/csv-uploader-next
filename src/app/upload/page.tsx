"use client";

import React, { useState } from "react";
import axios from "axios";

export default function VideoUploader() {
  const [progress, setProgress] = useState<number>(0);
  const [file, setFile] = useState<File | null>(null);
  const [uploaded, setUploaded] = useState<string>("");

  function formatBytes(bytes: number, decimals = 2) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];

    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
  };

  const uploadFile = async () => {
    if (!file) return alert("Please select a file first");

    const formData = new FormData();
    formData.append("video", file);

    try {
      await axios.post("http://localhost:1337/api/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (event) => {
          if (!event.total) return;
          const percent = Math.round((event.loaded * 100) / event.total);
          setProgress(percent);
          setUploaded(formatBytes(event.loaded));
        },
      });

      alert("Upload complete!");
    } catch (error) {
      console.error(error);
      alert("Upload failed!");
    }
  };

  return (
    <div style={{ width: "400px", margin: "20px auto" }}>
      <h3>Upload File</h3>

      <input type="file" onChange={handleFileChange} />

      <button onClick={uploadFile} style={{ marginTop: "10px" }}>
        Upload
      </button>

      {progress > 0 && (
        <div style={{ marginTop: "15px" }}>
          <div
            style={{
              height: "10px",
              width: "100%",
              background: "#ddd",
              borderRadius: "3px",
            }}
          >
            <div
              style={{
                height: "10px",
                width: `${progress}%`,
                background: "green",
                transition: "width 0.2s",
                borderRadius: "3px",
              }}
            />
          </div>
          <p>{progress}%</p>
          <p>{uploaded}</p>
        </div>
      )}
    </div>
  );
}
