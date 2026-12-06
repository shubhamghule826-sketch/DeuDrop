# DeuDrop


# DueDrop — Smart Academic Deadline & PDF Extractor

> **Track:** Smart Automation & Productivity  
> **Live Demo:** [View Interactive App](https://your-vercel-link.vercel.app) *(Replace with your `.vercel.app` link)*

## Overview
Students receive assignments, exam dates, and syllabus PDFs scattered across **WhatsApp**, **Telegram**, and **Email**—making it easy to miss critical deadlines buried inside long group chats. 

**DueDrop** solves this by acting as a unified inbox and AI parser that automatically extracts due dates, course codes, priority levels, and key bullet-point summaries from raw messages and PDF documents into a single actionable dashboard.

## Key Features
- **Multi-Channel Ingestion:** Connect and simulate incoming academic notices from WhatsApp, Telegram, and Email.
- **Smart AI Message & PDF Parser:** Paste any unstructured announcement or upload/select a document to extract the task title, course tag, due date, and urgency level.
- **Instant PDF Summaries:** Preview concise, 3-point takeaways of lengthy syllabus and lab documents without downloading or reading every page.
- **Student Dashboard & Filtering:** Filter tasks by status (All, Pending, High Priority, Completed), mark assignments done, and export batch summaries for study groups.

## Tech Stack
- **Frontend:** React 18, Vite
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Deployment:** Vercel

## Project Structure
```text
DeuDrop/
├── index.html        # Entry HTML with Tailwind CSS
├── package.json      # Dependencies and Vite build scripts
├── README.md         # Project documentation
└── src/
    ├── main.jsx      # React DOM root mount
    └── App.jsx       # Complete DueDrop Landing Page & Dashboard UI
