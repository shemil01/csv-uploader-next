# Bulk Upload Frontend (Next.js)

This is the frontend application for the Bulk Product Upload system.
It allows users to upload CSV files, start bulk uploads, and track upload progress reliably across refresh, tabs, and devices.

Built with Next.js (App Router) and integrated with Strapi backend.

# Tech Stack

Next.js (App Router)

React

NextAuth (Authentication)

Axios (API calls)

Tailwind CSS

UUID-based upload session tracking

# Key Features


📂 CSV  upload

🔄 Background bulk upload with progress tracking

🔁 Resume progress after page refresh

 Supports:

Multiple tabs

Multiple browsers

Multiple devices (same user)

🧠 Safe polling with cleanup

# Run the Project
npm install
npm run dev


App will start at:

http://localhost:3000

# How Progress Tracking Works

To avoid progress reset issues:

deviceId:

Generated once per browser

Stored in localStorage

uploadSessionId:

Generated per upload

Stored in localStorage

Used to uniquely identify each upload job

Polling:

Frontend polls backend every 3 seconds

Automatically stops on completion or failure

Restores correctly after refresh

This design prevents:

Multi-tab conflicts

Multi-device conflicts

Unauthorized job access

Progress loss

