import axios from "axios";
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const startBulkJob = async (data, jwt, uploadSessionId) => {
  const res = await axios.post(
    `${API_URL}/products/bulk-start`,
    { data, uploadSessionId },
    {
      headers: {
        Authorization: `Bearer ${jwt}`,
      },
    } 
  );

  return res.data;
};

export const getBulkProgress = async (jobId, jwt, uploadSessionId) => {
  const res = await axios.get(`${API_URL}/products/bulk-progress`, {
    params: { jobId, uploadSessionId },
    headers: {
      Authorization: `Bearer ${jwt}`,
    },
  });

  return res.data;
};
