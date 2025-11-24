"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import Loader from "@/components/Loader";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async () => {
    setLoading(true);
    setErrorMsg("");

    const res = await signIn("credentials", {
      redirect: false,
      identifier,
      password,
    });

    if (res?.error) {
      setErrorMsg("Invalid credentials");
      setLoading(false);
      return;
    }

    router.push("/bulk-upload");
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100 text-black">
      <div className="w-full max-w-md bg-white p-8 shadow-lg rounded-lg">
        <h2 className="text-2xl font-bold mb-6 text-center">Login</h2>

        {errorMsg && <p className="text-red-600 mb-3">{errorMsg}</p>}

        <input
          type="text"
          placeholder="Email"
          className="w-full p-3 border rounded mb-3"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full p-3 border rounded mb-4"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {loading ? (
          <Loader />
        ) : (
          <button
            onClick={handleLogin}
            className="w-full bg-blue-600 text-white py-3 rounded hover:bg-blue-700"
          >
            Login
          </button>
        )}
      </div>
    </div>
  );
}
