"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Loader from "@/components/Loader";
import Alert from "@/components/Alert";
import FileUpload from "@/components/FileUpload";
import ProgressBar from "@/components/ProgressBar";
import { startBulkJob, getBulkProgress } from "@/lib/api";

export default function BulkUploadPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [parsedData, setParsedData] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [alert, setAlert] = useState<any>(null);
  const [jobId, setJobId] = useState<string | null>(null);

  const pollRef = useRef<NodeJS.Timeout | null>(null);

  // Redirect on unauthenticated
  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;

    const savedJobId = localStorage.getItem("bulkJobId");
    if (!savedJobId) return;

    (async () => {
      try {
        const progressData = await getBulkProgress(
          savedJobId,
          (session as any).jwt
        );

        // If job is not processing → DO NOT restore
        if (!progressData || progressData.status !== "processing") {
          localStorage.removeItem("bulkJobId");
          return;
        }

        setJobId(savedJobId);
        setUploading(true);
        setProgress(progressData.percentage);

        // Start polling again
        pollRef.current = setInterval(async () => {
          const data = await getBulkProgress(savedJobId, (session as any).jwt);

          setProgress(data.percentage);

          if (["completed", "failed"].includes(data.status)) {
            clearInterval(pollRef.current as any);
            localStorage.removeItem("bulkJobId");
            setUploading(false);
          }
        }, 3000);
      } catch (err) {
        localStorage.removeItem("bulkJobId");
      }
    })();
  }, [status]);

  const handleUpload = async () => {
    try {
      setUploading(true);
      setAlert(null);

      // Start backend job
      const res = await startBulkJob(parsedData, (session as any).jwt);
      setJobId(res.jobId);
      localStorage.setItem("bulkJobId", res.jobId);

      // Start polling backend
      pollRef.current = setInterval(async () => {
        const progressData = await getBulkProgress(
          res.jobId,
          (session as any).jwt
        );

        setProgress(progressData.percentage);

        if (progressData.status === "completed") {
          clearInterval(pollRef.current as any);
          setUploading(false);
          setAlert({ type: "success", message: "Bulk upload completed!" });
        }

        if (progressData.status === "failed") {
          clearInterval(pollRef.current as any);
          setUploading(false);
          setAlert({ type: "error", message: progressData.error });
        }
      }, 3000);
    } catch (err: any) {
      console.error("UPLOAD ERROR:", err);
      setAlert({ type: "error", message: "Upload failed!" });
      setUploading(false);
    }
  };

  if (status === "loading") {
    return <Loader />;
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          Bulk Product Upload
        </h1>
        <p className="text-gray-600 mb-6">
          Upload multiple products at once using CSV or Excel files
        </p>

        {alert && (
          <div className="mb-6">
            <Alert type={alert.type} message={alert.message} />
          </div>
        )}

        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <FileUpload onData={setParsedData} />
        </div>

        {parsedData.length > 0 && (
          <div className="flex items-center justify-between bg-blue-50 rounded-lg p-4 mb-6">
            <div>
              <p className="font-semibold text-blue-800">
                {parsedData.length} records ready to upload
              </p>
              <p className="text-sm text-blue-600 mt-1">
                Click the button below to start the bulk upload process
              </p>
            </div>
            <button
              disabled={uploading}
              onClick={handleUpload}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 disabled:cursor-not-allowed"
            >
              {uploading
                ? "Uploading..."
                : `Upload ${parsedData.length} Records`}
            </button>
          </div>
        )}

        {uploading && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Upload Progress</span>
              <span className="font-medium">{progress.toFixed(1)}%</span>
            </div>
            <ProgressBar value={progress} />
            <p className="text-xs text-gray-500 text-center">
              Processing... Please don't close this window
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
