
import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "../api/axios";
import { getMediaUrl } from "../utils/media";

const DEFAULT_TOUR = {
  id: "main-tour",
  name: "Balance Spa Facility Tour",
  name_ar: "جولة مرافق سبا بالانس",
  url: "https://www.youtube.com/embed/MdcrZFpNjTA",
};

// --------------------------------------------------
// YOUTUBE HELPERS
// --------------------------------------------------

const getYouTubeVideoId = (url) => {
  if (!url || typeof url !== "string") return null;

  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, "");
    let videoId = null;

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0];
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/")[2];
      } else if (parsed.pathname.startsWith("/shorts/")) {
        videoId = parsed.pathname.split("/")[2];
      } else {
        videoId = parsed.searchParams.get("v");
      }
    }

    return videoId && /^[a-zA-Z0-9_-]{11}$/.test(videoId)
      ? videoId
      : null;
  } catch {
    return null;
  }
};

const getYouTubeEmbedUrl = (url) => {
  const videoId = getYouTubeVideoId(url);

  if (!videoId) return null;

  const params = new URLSearchParams({
    playsinline: "1",
    rel: "0",
    controls: "1",
    fs: "1",
    enablejsapi: "1",
    origin: window.location.origin,
  });

  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
};

// --------------------------------------------------
// YOUTUBE IFRAME API
// --------------------------------------------------

let youtubeIframeApiPromise;

const loadYouTubeIframeApi = () => {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (youtubeIframeApiPromise) {
    return youtubeIframeApiPromise;
  }

  youtubeIframeApiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === "function") {
        previousCallback();
      }

      resolve(window.YT);
    };

    let script = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    if (!script) {
      script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;

      script.onerror = () => {
        youtubeIframeApiPromise = null;
        reject(new Error("Could not load YouTube Player API"));
      };

      document.head.appendChild(script);
    }
  });

  return youtubeIframeApiPromise;
};

// --------------------------------------------------
// YOUTUBE 360 TOUR COMPONENT
// --------------------------------------------------

const YouTubeTour = ({ url, title }) => {
  const shellRef = useRef(null);
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const dragRef = useRef(null);

  // Sensor refs
  const motionEnabledRef = useRef(false);
  const orientationStartRef = useRef(null);
  const orientationHandlerRef = useRef(null);
  const lastOrientationUpdateRef = useRef(0);

  const [playerReady, setPlayerReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(false);
  const [sensorStatus, setSensorStatus] = useState(
    "Phone movement is not enabled."
  );
  const [sphericalStatus, setSphericalStatus] = useState(
    "Checking YouTube 360 support..."
  );

  const videoId = getYouTubeVideoId(url);
  const embedUrl = getYouTubeEmbedUrl(url);

  const isMobile =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 &&
      /Macintosh/i.test(navigator.userAgent));

  const isIOS =
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 &&
      /Macintosh/i.test(navigator.userAgent));

  // --------------------------------------------------
  // PLAYER INITIALIZATION
  // --------------------------------------------------

  useEffect(() => {
    if (!embedUrl || !hostRef.current) return undefined;

    let cancelled = false;

    setPlayerReady(false);
    setSphericalStatus("Checking YouTube 360 support...");

    const initializePlayer = async () => {
      try {
        const YT = await loadYouTubeIframeApi();

        if (cancelled || !hostRef.current || !YT?.Player) {
          return;
        }

        const iframe = document.createElement("iframe");

        iframe.src = embedUrl;
        iframe.title = title || "Balance Spa 360 Degree Tour";

        iframe.setAttribute(
          "allow",
          "accelerometer; gyroscope; magnetometer; encrypted-media; picture-in-picture; fullscreen"
        );

        iframe.setAttribute("allowfullscreen", "true");

        iframe.setAttribute(
          "referrerpolicy",
          "strict-origin-when-cross-origin"
        );

        iframe.style.width = "100%";
        iframe.style.height = "100%";
        iframe.style.border = "0";

        hostRef.current.innerHTML = "";
        hostRef.current.appendChild(iframe);

        playerRef.current = new YT.Player(iframe, {
          events: {
            onReady: (event) => {
              if (cancelled) return;

              try {
                event.target.setSphericalProperties({
                  enableOrientationSensor: true,
                });

                const spherical =
                  event.target.getSphericalProperties();

                console.log("BALANCE 360 SUPPORT:", spherical);

                setSphericalStatus(
                  spherical &&
                    Object.keys(spherical).length > 0
                    ? "YouTube 360 player is ready."
                    : "360 support could not be confirmed."
                );
              } catch (error) {
                console.error("360 initialization error:", error);
                setSphericalStatus(
                  "Could not initialize YouTube 360."
                );
              }

              setPlayerReady(true);
            },

            onError: (event) => {
              console.error("YouTube player error:", event.data);
              setSphericalStatus("YouTube player error.");
            },
          },
        });
      } catch (error) {
        console.error("YouTube initialization failed:", error);
        setSphericalStatus("Could not load YouTube player.");
      }
    };

    initializePlayer();

    return () => {
      cancelled = true;

      motionEnabledRef.current = false;

      if (orientationHandlerRef.current) {
        window.removeEventListener(
          "deviceorientation",
          orientationHandlerRef.current,
          true
        );
      }

      if (playerRef.current?.destroy) {
        playerRef.current.destroy();
        playerRef.current = null;
      }

      if (hostRef.current) {
        hostRef.current.innerHTML = "";
      }
    };
  }, [embedUrl, title]);

  // --------------------------------------------------
  // PHONE ORIENTATION HANDLER
  // --------------------------------------------------

  const handleDeviceOrientation = (event) => {
    if (!motionEnabledRef.current) return;

    const player = playerRef.current;

    if (!player) return;

    if (
      event.alpha === null ||
      event.beta === null ||
      event.gamma === null
    ) {
      setSensorStatus("No phone orientation data received.");
      return;
    }

    const now = Date.now();

    // Limit updates to avoid unnecessary player calls.
    if (now - lastOrientationUpdateRef.current < 30) {
      return;
    }

    lastOrientationUpdateRef.current = now;

    const current = {
      alpha: event.alpha,
      beta: event.beta,
      gamma: event.gamma,
    };

    // Store the phone's initial position.
    if (!orientationStartRef.current) {
      orientationStartRef.current = current;

      setSensorStatus(
        "Sensor connected. Move your phone to rotate."
      );

      return;
    }

    const start = orientationStartRef.current;

    const angleDifference = (value, initial) => {
      return ((value - initial + 540) % 360) - 180;
    };

    // Convert phone movement into YouTube spherical coordinates.
    const yawDifference = angleDifference(
      current.alpha,
      start.alpha
    );

    const pitchDifference = angleDifference(
      current.beta,
      start.beta
    );

    const yaw = ((yawDifference % 360) + 360) % 360;

    const pitch = Math.max(
      -90,
      Math.min(90, pitchDifference)
    );

    try {
      player.setSphericalProperties({
        yaw,
        pitch,
      });

      setSensorStatus(
        "Phone sensor connected. Move your phone to rotate."
      );
    } catch (error) {
      console.error("360 orientation update failed:", error);
      setSensorStatus("Could not update the 360 view.");
    }
  };

  // --------------------------------------------------
  // ENABLE PHONE MOVEMENT
  // --------------------------------------------------

  const enablePhoneMovement = async () => {
    try {
      if (!playerReady || !playerRef.current) {
        setSensorStatus("Please wait for the video to load.");
        return;
      }

      if (!window.DeviceOrientationEvent) {
        setSensorStatus(
          "This browser does not support device orientation."
        );
        return;
      }

      // iPhone permission must be requested from a button click.
      if (
        isIOS &&
        typeof DeviceOrientationEvent.requestPermission ===
          "function"
      ) {
        const permission =
          await DeviceOrientationEvent.requestPermission();

        if (permission !== "granted") {
          setSensorStatus(
            "Motion permission was not granted."
          );
          return;
        }
      }

      // Remove an earlier listener before enabling again.
      if (orientationHandlerRef.current) {
        window.removeEventListener(
          "deviceorientation",
          orientationHandlerRef.current,
          true
        );
      }

      orientationStartRef.current = null;
      lastOrientationUpdateRef.current = 0;

      motionEnabledRef.current = true;

      playerRef.current.setSphericalProperties({
        enableOrientationSensor: true,
      });

      orientationHandlerRef.current =
        handleDeviceOrientation;

      window.addEventListener(
        "deviceorientation",
        orientationHandlerRef.current,
        true
      );

      setMotionEnabled(true);

      setSensorStatus(
        window.isSecureContext
          ? "Waiting for phone movement..."
          : "Waiting for sensor data. HTTP may block access."
      );

      console.log("BALANCE MOTION ENABLED", {
        secureContext: window.isSecureContext,
        deviceOrientationAvailable:
          typeof DeviceOrientationEvent !== "undefined",
        userAgent: navigator.userAgent,
      });
    } catch (error) {
      console.error("Phone movement permission error:", error);

      setSensorStatus(
        "Could not enable phone movement. Check browser permissions."
      );
    }
  };

  // --------------------------------------------------
  // DESKTOP MOUSE ROTATION
  // --------------------------------------------------

  const handlePointerDown = (event) => {
    if (isMobile || !playerReady || !playerRef.current) return;

    if (event.button !== 0) return;

    const spherical =
      playerRef.current.getSphericalProperties?.() || {};

    dragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      yaw: spherical.yaw ?? 0,
      pitch: spherical.pitch ?? 0,
      fov: spherical.fov ?? 100,
    };

    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.lastX;
    const deltaY = event.clientY - drag.lastY;

    drag.lastX = event.clientX;
    drag.lastY = event.clientY;

    drag.yaw =
      ((drag.yaw - deltaX * 0.25) % 360 + 360) % 360;

    drag.pitch = Math.max(
      -90,
      Math.min(90, drag.pitch - deltaY * 0.25)
    );

    playerRef.current?.setSphericalProperties({
      yaw: drag.yaw,
      pitch: drag.pitch,
      fov: drag.fov,
    });
  };

  const finishPointer = () => {
    dragRef.current = null;
  };

  // --------------------------------------------------
  // FULLSCREEN
  // --------------------------------------------------

  const toggleFullscreen = async () => {
    const shell = shellRef.current;

    if (!shell) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (shell.requestFullscreen) {
        await shell.requestFullscreen();
      } else if (shell.webkitRequestFullscreen) {
        shell.webkitRequestFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        document.fullscreenElement === shellRef.current
      );
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  if (!embedUrl) return null;

  // --------------------------------------------------
  // PLAYER UI
  // --------------------------------------------------

  return (
    <>
      <style>{`
        .balance-youtube-tour:fullscreen {
          width: 100vw !important;
          height: 100vh !important;
          max-width: none !important;
          aspect-ratio: auto !important;
          border-radius: 0 !important;
          background: #000 !important;
        }

        .balance-youtube-tour:fullscreen .balance-youtube-host,
        .balance-youtube-tour:fullscreen .balance-youtube-host iframe {
          width: 100% !important;
          height: 100% !important;
        }

        .balance-youtube-drag-layer {
          touch-action: none;
          -webkit-user-select: none;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }
      `}</style>

      <div
        ref={shellRef}
        className="balance-youtube-tour relative w-full h-full min-h-0 overflow-hidden bg-black"
      >
        <div
          ref={hostRef}
          className="balance-youtube-host absolute inset-0 w-full h-full"
        />

        {/* DESKTOP MOUSE ROTATION */}
        {!isMobile && (
          <div
            className="balance-youtube-drag-layer absolute inset-x-0 top-0 bottom-[70px] z-10 cursor-grab active:cursor-grabbing"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointer}
            onPointerCancel={finishPointer}
            aria-label="Drag to rotate the 360 degree video"
            title="Drag to look around"
          />
        )}

        {/* MOBILE SENSOR BUTTON */}
        {isMobile && (
          <div className="absolute bottom-3 left-3 z-30 flex max-w-[75%] flex-col gap-2">
            <button
              type="button"
              onClick={enablePhoneMovement}
              disabled={!playerReady || motionEnabled}
              className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg disabled:opacity-50"
            >
              {motionEnabled
                ? "Phone Movement Enabled"
                : "Enable Phone Movement"}
            </button>

            <div className="rounded-lg bg-black/85 p-2 text-xs text-white">
              {sensorStatus}

              <div className="mt-1 text-gray-300">
                {sphericalStatus}
              </div>

              {!window.isSecureContext && (
                <div className="mt-1 text-yellow-300">
                  HTTP may block phone sensor access.
                </div>
              )}
            </div>
          </div>
        )}

        {/* FULLSCREEN */}
        <button
          type="button"
          onClick={toggleFullscreen}
          disabled={!playerReady}
          className="absolute right-3 top-3 z-30 rounded-md bg-black/80 px-3 py-2 text-sm font-semibold text-white shadow-lg disabled:opacity-50"
          aria-label={
            isFullscreen ? "Exit fullscreen" : "Open fullscreen"
          }
        >
          {isFullscreen ? "Exit Full Screen" : "Full Screen"}
        </button>

        {/* OPEN YOUTUBE */}
        {isMobile && (
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute right-3 bottom-3 z-30 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white shadow-lg"
          >
            Open in YouTube
          </a>
        )}
      </div>
    </>
  );
};

// --------------------------------------------------
// FACILITY PAGE
// --------------------------------------------------

const Facility = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);

  const lang = params.get("lang") || "en";
  const services = params.get("services");
  const treatments = params.get("treatments");
  const durations = params.get("durations");
  const products = params.get("products");
  const facilitiesParam = params.get("facilities");

  const [facilities, setFacilities] = useState([]);

  const [selectedFacilities, setSelectedFacilities] = useState(
    facilitiesParam
      ? facilitiesParam.split(",").filter(Boolean)
      : []
  );

  const [loading, setLoading] = useState(true);

  // --------------------------------------------------
  // FETCH FACILITIES
  // --------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const fetchFacilities = async () => {
      try {
        const res = await axios.get("/api/facilities");

        if (isMounted) {
          setFacilities(
            Array.isArray(res.data) ? res.data : []
          );
        }
      } catch (err) {
        console.error("Failed to load facilities:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchFacilities();

    return () => {
      isMounted = false;
    };
  }, []);

  // --------------------------------------------------
  // FACILITY SELECTION
  // --------------------------------------------------

  const toggleFacility = (id) => {
    const idStr = String(id);

    setSelectedFacilities((prev) =>
      prev.includes(idStr)
        ? prev.filter((item) => item !== idStr)
        : [...prev, idStr]
    );
  };

  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------

  const goToFood = () => {
    const query = new URLSearchParams({ lang });

    if (services) query.set("services", services);
    if (treatments) query.set("treatments", treatments);
    if (durations) query.set("durations", durations);
    if (products) query.set("products", products);

    if (selectedFacilities.length) {
      query.set("facilities", selectedFacilities.join(","));
    }

    navigate(`/food-beverages?${query.toString()}`);
  };

  // --------------------------------------------------
  // VIDEO FILTERS
  // --------------------------------------------------

  const videoFacilities = facilities.filter(
    (f) =>
      (f.video_url && f.video_url.trim()) ||
      (f.tour_url && f.tour_url.trim())
  );

  const youtubeFacilities = facilities.filter(
    (f) => f.tour_url && getYouTubeEmbedUrl(f.tour_url)
  );

  const showDefaultTour = youtubeFacilities.length === 0;

  const nonYouTubeTours = videoFacilities.filter(
    (item) =>
      item.video_url ||
      (item.tour_url && !getYouTubeEmbedUrl(item.tour_url))
  );

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------

  return (
    <div
      className={`min-h-screen bg-black text-white flex flex-col ${
        lang === "ar" ? "rtl" : "ltr"
      }`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* HEADER */}
      <div className="py-4 px-6 border-b border-zinc-800 flex items-center justify-between sticky top-0 z-30 bg-black/95 backdrop-blur">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="text-white hover:text-blue-400 flex gap-2 items-center text-sm font-medium"
          >
            <svg
              width="22"
              height="22"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              className={lang === "ar" ? "rotate-180" : ""}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>

            <span>
              {lang === "ar" ? "الرجوع" : "Back"}
            </span>
          </button>
        </div>

        <div className="text-center">
          <h1 className="text-xl sm:text-2xl font-bold">
            {lang === "ar"
              ? "المرفق والتجهيزات"
              : "Our Facilities"}
          </h1>

          <p className="text-xs sm:text-sm text-gray-400">
            {lang === "ar"
              ? "استكشف مرافق وتجهيزات سبا بالانس"
              : "Explore Balance Spa rooms & amenities"}
          </p>
        </div>

        <div>
          <button
            onClick={goToFood}
            className="bg-white text-black px-6 py-2.5 rounded-full shadow hover:bg-gray-100 text-sm font-bold flex items-center gap-2 border border-gray-300 transition-transform active:scale-95 whitespace-nowrap"
          >
            <span>
              {lang === "ar" ? "التالي" : "Continue"}
            </span>

            <svg
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
              className={lang === "ar" ? "rotate-180" : ""}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col items-center p-6 max-w-6xl mx-auto w-full">
        {loading ? (
          <div className="flex justify-center items-center py-24">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-white" />
          </div>
        ) : (
          <>
            {/* FACILITY CARDS */}
            {facilities.length > 0 && (
              <div className="w-full mb-8">
                <h2 className="text-xl font-bold text-white mb-6 border-b border-zinc-800 pb-3 flex items-center gap-2">
                  {lang === "ar"
                    ? "غرف ومرافق السبا"
                    : "Spa Rooms & Suites"}
                </h2>

                <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8">
                  {facilities.map((item) => {
                    const isSelected = selectedFacilities.includes(
                      String(item.id)
                    );

                    const itemName =
                      lang === "ar"
                        ? item.name_ar || item.name
                        : item.name;

                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleFacility(item.id)}
                        className={`bg-zinc-900 border rounded-2xl overflow-hidden shadow-xl transition-all duration-300 flex flex-col cursor-pointer ${
                          isSelected
                            ? "border-emerald-500 ring-2 ring-emerald-500/50"
                            : "border-zinc-800 hover:border-zinc-700"
                        }`}
                      >
                        {item.image_url ? (
                          <div className="w-full h-56 overflow-hidden bg-zinc-800 relative">
                            <img
                              src={getMediaUrl(item.image_url)}
                              alt={itemName || "Spa facility"}
                              className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                            />

                            {isSelected && (
                              <div className="absolute top-3 right-3 bg-emerald-600 text-white rounded-full p-1.5 shadow-lg">
                                <svg
                                  width="18"
                                  height="18"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="w-full h-44 bg-zinc-800 flex items-center justify-center text-zinc-500 text-sm relative">
                            {lang === "ar"
                              ? "سبا بالانس"
                              : "Balance Spa Facility"}

                            {isSelected && (
                              <div className="absolute top-3 right-3 bg-emerald-600 text-white rounded-full p-1.5 shadow-lg">
                                <svg
                                  width="18"
                                  height="18"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="p-6 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start gap-4 mb-2">
                              <h3 className="text-xl font-bold text-white">
                                {itemName}
                              </h3>

                              {item.price !== null &&
                                item.price !== undefined &&
                                Number(item.price) > 0 && (
                                  <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800 text-sm font-semibold px-3 py-1 rounded-full whitespace-nowrap">
                                    {Number(item.price).toFixed(2)}{" "}
                                    {lang === "ar" ? "ريال" : "QAR"}
                                  </span>
                                )}
                            </div>

                            <p className="text-gray-300 text-sm leading-relaxed mt-2">
                              {lang === "ar"
                                ? item.description_ar || item.description
                                : item.description}
                            </p>
                          </div>

                          <div className="mt-5 pt-4 border-t border-zinc-800/80">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFacility(item.id);
                              }}
                              className={`w-full py-2.5 px-4 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all ${
                                isSelected
                                  ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/30"
                                  : "bg-white hover:bg-zinc-200 text-black font-semibold"
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <svg
                                    width="18"
                                    height="18"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>

                                  <span>
                                    {lang === "ar"
                                      ? "تم الاختيار"
                                      : "Selected"}
                                  </span>
                                </>
                              ) : (
                                <span>
                                  {lang === "ar"
                                    ? "اختيار المرفق"
                                    : "Select Facility"}
                                </span>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-center mt-10 mb-4">
                  <button
                    onClick={goToFood}
                    className="bg-white text-black px-10 py-3 rounded-full shadow hover:bg-gray-100 text-base font-bold flex items-center gap-3 border border-gray-300 transition-transform active:scale-95"
                  >
                    <span>
                      {lang === "ar" ? "التالي" : "Continue"}
                    </span>

                    <svg
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      viewBox="0 0 24 24"
                      className={lang === "ar" ? "rotate-180" : ""}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* FACILITY VIDEO TOURS */}
            <div className="w-full">
              <div className="border-t border-zinc-800 pt-8 mb-8 text-center">
                <h2 className="text-2xl font-bold text-white">
                  {lang === "ar"
                    ? "جولة في مرافقنا"
                    : "Facility Video Tours"}
                </h2>

                <p className="text-sm text-gray-400 mt-1">
                  {lang === "ar"
                    ? "شاهد جولات تفصيلية من داخل غرف ومرافق السبا"
                    : "Take a closer look inside our luxury spa suites and facilities"}
                </p>
              </div>

              {/* NON-YOUTUBE VIDEOS */}
              {nonYouTubeTours.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full mb-8">
                  {nonYouTubeTours.map((item) => (
                    <div
                      key={`tour-${item.id}`}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
                    >
                      <div className="p-4 border-b border-zinc-800 flex justify-between items-center">
                        <h3 className="text-lg font-semibold text-white">
                          {lang === "ar"
                            ? item.name_ar || item.name
                            : item.name}
                        </h3>

                        <span className="text-xs text-blue-400 bg-blue-950/60 border border-blue-800 px-2.5 py-0.5 rounded-full">
                          {item.video_url
                            ? lang === "ar"
                              ? "فيديو جولة"
                              : "Room Tour"
                            : lang === "ar"
                              ? "جولة ٣٦٠"
                              : "3D Virtual Tour"}
                        </span>
                      </div>

                      <div className="w-full aspect-video bg-black relative">
                        {item.video_url ? (
                          <video
                            src={getMediaUrl(item.video_url)}
                            controls
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <iframe
                            src={getMediaUrl(item.tour_url)}
                            title={item.name || "Facility virtual tour"}
                            className="w-full h-full border-0"
                            allowFullScreen
                            allow="accelerometer; gyroscope; xr-spatial-tracking; fullscreen"
                            referrerPolicy="strict-origin-when-cross-origin"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* YOUTUBE FACILITY TOURS */}
              {youtubeFacilities.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full mb-8">
                  {youtubeFacilities.map((item) => (
                    <div
                      key={`youtube-${item.id}`}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl"
                    >
                      <div className="p-4 border-b border-zinc-800">
                        <h3 className="text-lg font-semibold text-white">
                          {lang === "ar"
                            ? item.name_ar || item.name
                            : item.name}
                        </h3>
                      </div>

                      <div className="w-full aspect-video bg-black">
                        <YouTubeTour
                          url={item.tour_url}
                          title={item.name || "Balance Spa Facility Tour"}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* DEFAULT TOUR */}
              {showDefaultTour && (
                <div className="w-full flex flex-col items-center">
                  <div className="w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
                    <div className="p-4 border-b border-zinc-800">
                      <h3 className="text-lg font-semibold text-white">
                        {lang === "ar"
                          ? DEFAULT_TOUR.name_ar
                          : DEFAULT_TOUR.name}
                      </h3>
                    </div>

                    <div className="w-full aspect-video bg-black">
                      <YouTubeTour
                        url={DEFAULT_TOUR.url}
                        title={DEFAULT_TOUR.name}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Facility;
