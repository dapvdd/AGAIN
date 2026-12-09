"use client";

import { useState } from "react";

/**
 * Export is a download, not a page. Fetching the document here means a failed
 * request says so in a fixed status chip instead of navigating the tab to a
 * JSON error, and a success is a real file the browser saves.
 *
 * The chip is fixed so progress and errors never widen the header row, which
 * has no room to spare on a laptop.
 */
export function ExportButton() {
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");

  async function download() {
    if (working) {
      return;
    }
    setWorking(true);
    setMessage("Preparing export…");

    try {
      const response = await fetch("/api/export", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (response.status === 401) {
        setMessage("Sign in again to export.");
        return;
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || !contentType.includes("application/json")) {
        setMessage("The archive could not be exported. Try again.");
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const filename =
        /filename="([^"]+)"/.exec(disposition)?.[1] ?? "again-archive.json";

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);

      setMessage("Archive downloaded.");
    } catch {
      setMessage("The archive could not be exported. Try again.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={download}
        disabled={working}
        aria-busy={working}
        className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline disabled:opacity-60 dark:text-zinc-400"
      >
        Export
      </button>
      {message ? (
        <span
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-md bg-zinc-900 px-3 py-2 text-xs text-zinc-50 shadow-lg dark:bg-zinc-50 dark:text-zinc-900"
        >
          {message}
        </span>
      ) : null}
    </>
  );
}
