"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import Link from "next/link";

export default function Home() {
  const { data: session, status } = useSession();

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100 text-black ">
      <h1 className="text-4xl font-bold mb-6">Welcome to Bulk Upload System</h1>

      {status === "loading" && <p>Checking authentication...</p>}

      {status === "unauthenticated" && (
        <>
          <p className="mb-4 text-gray-700">Please login to continue</p>
          <button
            onClick={() => signIn()}
            className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700"
          >
            Login
          </button>
        </>
      )}

      {status === "authenticated" && (
        <>
          <p className="mb-4 text-gray-700">
            Logged in as <b>{session.user?.email}</b>
          </p>

          <Link
            href="/bulk-upload"
            className="bg-green-600 text-white px-6 py-3 rounded hover:bg-green-700 mb-3"
          >
            Go to Bulk Upload
          </Link>

          <button
            onClick={() => signOut()}
            className="bg-red-600 text-white px-6 py-3 rounded hover:bg-red-700"
          >
            Logout
          </button>
        </>
      )}
    </div>
  );
}
