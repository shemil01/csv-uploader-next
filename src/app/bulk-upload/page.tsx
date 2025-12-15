"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Loader from "@/components/Loader";
import Alert from "@/components/Alert";
import FileUpload from "@/components/FileUpload";
import ProgressBar from "@/components/ProgressBar";
import { startBulkJob, getBulkProgress } from "@/lib/api";
import { getOrCreateDeviceId } from "@/lib/device";

export default function BulkUploadPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [parsedData, setParsedData] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [alert, setAlert] = useState<{ type: string; message: string } | null>(null);

  const deviceId = useRef<string | null>(null);
  const uploadSessionId = useRef<string | null>(null);
  const jobId = useRef<string | null>(null);
  const pollRef = useRef<number | null>(null);

  // helper to clear polling
  const stopPolling = (clearStorage = false) => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    if (clearStorage) {
      localStorage.removeItem("bulkJobId");
      localStorage.removeItem("bulkUploadSessionId");
    }
  };

  // initialize deviceId once (per browser)
  useEffect(() => {
    deviceId.current = getOrCreateDeviceId();
  }, []);

  // redirect when not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // cleanup on unmount
  useEffect(() => {
    return () => {
      stopPolling(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore previous upload (after refresh)
  useEffect(() => {
    if (status !== "authenticated") return;

    const savedJobId = localStorage.getItem("bulkJobId");
    const savedUploadSessionId = localStorage.getItem("bulkUploadSessionId");

    if (!savedJobId || !savedUploadSessionId) return;

    // avoid double polling
    if (pollRef.current) return;

    jobId.current = savedJobId;
    uploadSessionId.current = savedUploadSessionId;

    (async () => {
      try {
        // initial fetch
        const progressData = await getBulkProgress(
          savedJobId,
          (session as any).jwt,
          savedUploadSessionId
        );

        if (!progressData) {
          // unknown response — clear storage to avoid stuck state
          stopPolling(true);
          return;
        }

        // handle special statuses
        if (progressData.status === "not_found_for_session") {
          // job doesn't belong to this upload session — clear stored data
          stopPolling(true);
          setAlert({ type: "error", message: "This upload session is not valid on this device." });
          return;
        }

        if (progressData.status === "unauthorized") {
          // server says token/user mismatch
          stopPolling(true);
          setAlert({ type: "error", message: "Session unauthorized. Please login." });
          return;
        }

        // set UI state
        setUploading(progressData.status === "processing");
        setProgress(Number(progressData.percentage) || 0);

        // start polling
        pollRef.current = window.setInterval(async () => {
          try {
            const data = await getBulkProgress(
              savedJobId,
              (session as any).jwt,
              savedUploadSessionId
            );

            if (!data) {
              // unexpected; stop to prevent infinite loop
              stopPolling(true);
              setUploading(false);
              return;
            }

            // handle statuses
            if (data.status === "not_found_for_session") {
              stopPolling(true);
              setUploading(false);
              setAlert({ type: "error", message: "Upload session not found on this device." });
              return;
            }

            if (data.status === "unauthorized") {
              stopPolling(true);
              setUploading(false);
              setAlert({ type: "error", message: "Unauthorized. Please login." });
              return;
            }

            setProgress(Number(data.percentage) || 0);

            if (data.status === "completed") {
              stopPolling(true);
              setUploading(false);
              setAlert({ type: "success", message: "Bulk upload completed!" });
            } else if (data.status === "failed") {
              stopPolling(true);
              setUploading(false);
              setAlert({ type: "error", message: data.error || "Upload failed" });
            }
          } catch (err) {
            // If polling fails due to network, keep trying; but if unauthorized, server should return 401/unauthorized
            console.error("Poll error:", err);
          }
        }, 3000);
      } catch (err) {
        console.error("Restore error:", err);
        stopPolling(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Start upload handler
  const handleUpload = async () => {
    // prevent starting if already polling
    if (pollRef.current) {
      setAlert({ type: "info", message: "Another upload is in progress on this tab." });
      return;
    }

    if (!parsedData || parsedData.length === 0) {
      setAlert({ type: "error", message: "No data to upload." });
      return;
    }

    try {
      setAlert(null);
      setUploading(true);
      setProgress(0);

      // create a unique upload session id for this upload instance
      uploadSessionId.current = (typeof crypto !== "undefined" && (crypto as any).randomUUID)
        ? (crypto as any).randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        
      const res = await startBulkJob(
        parsedData,
        (session as any).jwt,
        uploadSessionId.current!
      );


      // persist identifiers so we can restore after refresh
      jobId.current = res.jobId;
      localStorage.setItem("bulkJobId", res.jobId);
      localStorage.setItem("bulkUploadSessionId", uploadSessionId.current!);

      // start polling
      pollRef.current = window.setInterval(async () => {
        try {
          const progressData = await getBulkProgress(
            res.jobId,
            (session as any).jwt,
            uploadSessionId.current!
          );


          if (!progressData) {
            stopPolling(true);
            setUploading(false);
            setAlert({ type: "error", message: "No progress data from server." });
            return;
          }

          if (progressData.status === "not_found_for_session") {
            stopPolling(true);
            setUploading(false);
            setAlert({ type: "error", message: "This upload session is not valid on this device." });
            return;
          }

          if (progressData.status === "unauthorized") {
            stopPolling(true);
            setUploading(false);
            setAlert({ type: "error", message: "Unauthorized. Please login." });
            return;
          }

          setProgress(Number(progressData.percentage) || 0);

          if (progressData.status === "completed") {
            stopPolling(true);
            setUploading(false);
            setAlert({ type: "success", message: "Bulk upload completed!" });
            localStorage.removeItem("bulkJobId");
            localStorage.removeItem("bulkUploadSessionId");
          }

          if (progressData.status === "failed") {
            stopPolling(true);
            setUploading(false);
            setAlert({ type: "error", message: progressData.error || "Upload failed" });
            localStorage.removeItem("bulkJobId");
            localStorage.removeItem("bulkUploadSessionId");
          }
        } catch (err) {
          console.error("Polling error:", err);
        }
      }, 3000);
    } catch (err) {
      console.error("UPLOAD ERROR:", err);
      setAlert({ type: "error", message: "Upload failed!" });
      setUploading(false);
      stopPolling(true);
    }
  };

  if (status === "loading") return <Loader />;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Bulk Product Upload</h1>
        <p className="text-gray-600 mb-6">Upload multiple products at once using CSV or Excel files</p>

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
              <p className="font-semibold text-blue-800">{parsedData.length} records ready to upload</p>
              <p className="text-sm text-blue-600 mt-1">Click the button below to start the bulk upload process</p>
            </div>
            <button
              disabled={uploading}
              onClick={handleUpload}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 disabled:cursor-not-allowed"
            >
              {uploading ? "Uploading..." : `Upload ${parsedData.length} Records`}
            </button>
          </div>
        )}

        {uploading && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Upload Progress</span>
              <span className="font-medium">{Number(progress || 0).toFixed(1)}%</span>
            </div>
            <ProgressBar value={progress} />
            <p className="text-xs text-gray-500 text-center">Processing... Please don't close this window</p>
          </div>
        )}
      </div>
    </div>
  );
}
