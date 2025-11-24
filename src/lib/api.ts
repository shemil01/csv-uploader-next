import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Start Job
export const startBulkJob = async (data: any[], jwt: string) => {
  const res = await axios.post(
    `${API_URL}/products/bulk-start`,
    data,
    {
      headers: {
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
    }
  );

  return res.data; 
};

// Poll Job Progress
export const getBulkProgress = async (jobId: string,jwt: string) => {
  const res = await axios.get(`${API_URL}/products/bulk-progress`, {
    params: { jobId },
     headers: {
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
      },
  });

  return res.data;
};
