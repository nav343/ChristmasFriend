import { useState, useRef } from "react";
import { getAssignment } from "./lib/assignments.ts";
import { toBlob } from "html-to-image";

function App() {
  const [screen, setScreen] = useState<"welcome" | "access" | "reveal">("welcome");
  const [accessCode, setAccessCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recipient, setRecipient] = useState("");
  const [studentName, setStudentName] = useState("");
  const [giftOpened, setGiftOpened] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shareCardRef = useRef<HTMLDivElement>(null);

  async function handleShare() {
    if (!shareCardRef.current) return;

    setSharing(true);

    try {
      const blob = await toBlob(shareCardRef.current, {
        pixelRatio: 2,
        backgroundColor: "#0b1712",
      });

      if (!blob) throw new Error("Could not generate image.");

      const file = new File([blob], "secret-santa.png", {
        type: "image/png",
      });

      if (
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: "My Secret Santa Assignment",
          text: "Check out my Christmas Secret Santa card!",
        });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "secret-santa.png";
        link.click();

        URL.revokeObjectURL(url);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        console.error("Sharing failed:", error);
        alert("Unable to share the image. Please try again.");
      }
    } finally {
      setSharing(false);
    }
  }

  async function handleReveal() {
    setLoading(true);
    setError("");

    try {
      const result = await getAssignment(accessCode);

      setStudentName(result.studentName);
      setRecipient(result.recipientName);
      setGiftOpened(false);
      setScreen("reveal");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-[#0b1712] min-h-screen grid grid-cols-1 grid-rows-5">
      <main className="row-span-5 text-white flex items-center justify-center px-6">
        <div className="max-w-lg w-full text-center">
          {screen === "welcome" && (
            <>
              <p className="text-sm tracking-[0.4em] uppercase text-red-400 mb-5">
                Christmas 2026
              </p>

              <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
                Secret Santa
              </h1>

              <p className="mt-5 text-gray-300 text-lg">
                A little surprise is waiting for you.
              </p>

              <button
                onClick={() => setScreen("access")}
                className="cursor-pointer mt-10 rounded-full bg-red-600 px-8 py-4 font-semibold hover:bg-red-500 hover:scale-105 transition"
              >
                Get started
              </button>
            </>
          )}

          {screen === "access" && (
            <>
              <p className="text-sm tracking-[0.4em] uppercase text-red-400 mb-5">
                Christmas 2026
              </p>

              <h1 className="text-4xl font-bold">
                Enter your access code
              </h1>

              <p className="mt-4 text-gray-300">
                Enter the unique code you received to reveal your Secret Santa.
              </p>

              <input
                type="text"
                placeholder="Your access code"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                className="mt-8 w-full rounded-xl bg-white/10 border border-white/20 px-5 py-4 text-center text-lg tracking-widest outline-none focus:border-red-400"
              />

              <button
                onClick={handleReveal}
                disabled={loading}
                className="cursor-pointer mt-5 w-full rounded-full bg-red-600 px-8 py-4 font-semibold hover:bg-red-500 hover:scale-105 transition disabled:opacity-50"
              >
                {loading ? "Checking..." : "Reveal my person"}
              </button>

              {error && (
                <p className="mt-4 text-red-400 text-sm">{error}</p>
              )}

              <button
                onClick={() => setScreen("welcome")}
                className="cursor-pointer mt-5 text-sm text-gray-400 hover:text-white"
              >
                ← Back
              </button>
            </>
          )}


          {screen === "reveal" && (
            <>
              {!giftOpened ? (
                <>
                  <p className="text-sm tracking-[0.4em] uppercase text-red-400 mb-5">
                    Christmas 2026
                  </p>
                  <h1 className="text-4xl font-bold">
                    Merry Christmas, <br />{studentName}!
                  </h1>

                  <p className="mt-5 text-gray-300">
                    Someone special is waiting for a gift from you.
                  </p>

                  <button
                    onClick={() => setGiftOpened(true)}
                    className="mt-10 mx-auto flex flex-col items-center group"
                  >
                    <span className="cursor-pointer text-8xl transition duration-300 group-hover:scale-110">
                      🎁
                    </span>
                    <span className="mt-5 text-red-400 font-semibold">
                      Tap to open your gift
                    </span>
                  </button>
                </>
              ) : (
                <div
                  ref={shareCardRef}
                  className="rounded-2xl border border-red-500/30 bg-[#0b1712] p-10 text-center"
                >
                  <p className="text-red-400 tracking-[0.3em] uppercase text-sm">
                    Christmas 2026
                  </p>

                  <h1 className="mt-8 text-4xl font-bold text-white">
                    Secret Santa
                  </h1>

                  <p className="mt-3 text-gray-300">
                    I've got someone special to gift!
                  </p>

                  <h2 className="mt-5 text-4xl font-bold text-red-400">
                    {recipient}
                  </h2>

                  <p className="mt-10 text-sm text-gray-400">
                    Spread the Christmas cheer!
                  </p>

                  <button
                    onClick={handleShare}
                    disabled={sharing}
                    className="mt-6 w-full rounded-full bg-red-600 px-8 py-4 font-semibold hover:bg-red-500 transition disabled:opacity-50"
                  >
                    {sharing ? `By ${studentName}` : "Share 🎁"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>

      </main>
      <h1 className="text-center mb-2 text-xs font-thin text-gray-300">Made with ❤️️ by Navaneeth!</h1>
    </div>
  );
}

export default App;
