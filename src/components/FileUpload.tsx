"use client";

import { useState } from "react";
import Papa from "papaparse";
import Loader from "./Loader";

type Props = {
  onData: (data: any[]) => void;
};

export default function FileUpload({ onData }: Props) {
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      processFile(files[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = async (file: File) => {
    console.log("Processing file:", file);
    setFileName(file.name);
    setLoading(true);

    const ext = file.name.split(".").pop()?.toLowerCase();

    try {
      if (ext === "csv") {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (result: any) => {
            onData(result.data);
            setLoading(false);
          },
          error: (error: any) => {
            console.error("CSV parsing error:", error);
            alert("Error parsing CSV file. Please check the format.");
            setLoading(false);
          }
        });
        return;
      }

      if (ext === "pdf") {
        const form = new FormData();
        form.append("file", file);

        const res = await fetch("/api/parse-pdf", {
          method: "POST",
          body: form,
        });

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const data = await res.json();

        if (!data.text) {
          alert("Unable to extract text from PDF. The file might be scanned or protected.");
          setLoading(false);
          return;
        }

        const rows = data.text.split("\n").filter((line: string) => line.trim() !== "");
        const jsonData = rows.map((line: string) => {
          const parts = line.split(",");
          return {
            name: parts[0] || "",
            si_number: parts[1] || "",
            category: Number(parts[2]) || 0,
            mrp: Number(parts[3]) || 0,
            mop: Number(parts[4]) || 0,
          };
        });

        onData(jsonData);
        setLoading(false);
        return;
      }

      alert("Unsupported file type. Please upload a CSV or PDF file.");
      setFileName("");
    } catch (error) {
      console.error("File processing error:", error);
      alert("Error processing file. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${
          dragActive 
            ? "border-blue-500 bg-blue-50" 
            : "border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".csv,.pdf"
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={loading}
        />
        
        <div className="pointer-events-none">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-blue-100 rounded-full">
              <svg 
                className="w-8 h-8 text-blue-600" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" 
                />
              </svg>
            </div>
          </div>
          
          <p className="text-lg font-semibold text-gray-700 mb-2">
            Upload your file
          </p>
          <p className="text-gray-500 mb-3">
            Drag & drop your CSV or PDF file here, or click to browse
          </p>
          <p className="text-sm text-gray-400">
            Supports: .csv, .pdf files
          </p>
        </div>
      </div>

      {/* File Info & Loading */}
      <div className="mt-4 space-y-3">
        {fileName && !loading && (
          <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="font-medium text-green-800">File selected</p>
                <p className="text-sm text-green-600">{fileName}</p>
              </div>
            </div>
            <button
              onClick={() => setFileName("")}
              className="text-green-600 hover:text-green-800 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <Loader />
              <div>
                <p className="font-medium text-blue-800">Processing file</p>
                <p className="text-sm text-blue-600">{fileName}</p>
              </div>
            </div>
            <div className="text-blue-600">
              <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Help Text */}
      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600">
          <strong>Expected format:</strong> CSV files should have headers. PDF files should contain comma-separated data with columns: name, si_number, category, mrp, mop
        </p>
      </div>
    </div>
  );
}