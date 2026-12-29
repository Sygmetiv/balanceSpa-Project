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

const getYouTubeEmbedUrl = (url) => {
  if (!url || typeof url !== "string") return null;
  const patterns = [
    /youtube\.com\/embed\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]+)/,
    /youtu\.be\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.trim().match(pattern);
    if (match?.[1]) {
      const params = new URLSearchParams({
        playsinline: "1",
        rel: "0",
        controls: "1",
        fs: "1",
        enablejsapi: "1",
        origin: window.location.origin,
      });
      return `https://www.youtube.com/embed/${match[1]}?${params.toString()}`;
    }
  }
  return null;
};

let youtubeIframeApiPromise;
const loadYouTubeIframeApi = () => {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeIframeApiPromise) return youtubeIframeApiPromise;

  youtubeIframeApiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === "function") previousCallback();
      resolve(window.YT);
    };
    let script = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => reject(new Error("Could not load YouTube Player API"));
      document.head.appendChild(script);
    }
  });
  return youtubeIframeApiPromise;
};

const YouTubeTour = ({ url, title }) => {
  const shellRef = useRef(null);
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const dragRef = useRef(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [rotationAvailable, setRotationAvailable] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const embedUrl = getYouTubeEmbedUrl(url);

  useEffect(() => {
    if (!embedUrl || !hostRef.current) return undefined;

    let cancelled = false;
    const videoId = embedUrl.match(/\/embed\/([a-zA-Z0-9_-]+)/)?.[1];
    if (!videoId) return undefined;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current || !YT?.Player) return;

        playerRef.current = new YT.Player(hostRef.current, {
          width: "100%",
          height: "100%",
          videoId,
          playerVars: {
            playsinline: 1,
            controls: 1,
            rel: 0,
            // Use the wrapper's fullscreen button so the drag layer remains
            // inside the fullscreen element. YouTube's native fullscreen
            // would fullscreen only the iframe and remove the drag layer.
            fs: 0,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const iframe = event.target.getIframe();
              if (iframe) {
                iframe.style.width = "100%";
                iframe.style.height = "100%";
                iframe.style.border = "0";
                iframe.setAttribute("allowfullscreen", "true");
                iframe.setAttribute(
                  "allow",
                  "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; xr-spatial-tracking; fullscreen"
                );
                iframe.allowFullscreen = true;
                iframe.title = title || "Balance Spa 360 degree facility tour";
              }
              setPlayerReady(true);
            },
            onError: (event) => console.error("YouTube player error:", event.data),
          },
        });
      })
      .catch((error) => console.error("YouTube API error:", error));

    return () => {
      cancelled = true;
      if (playerRef.current?.destroy) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [embedUrl, title]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === shellRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const readSphericalView = () => {
    try {
      return playerRef.current?.getSphericalProperties?.() || {};
    } catch (error) {
      console.warn("Could not read YouTube 360 properties:", error);
      return {};
    }
  };

  const handlePointerDown = (event) => {
    if (!playerReady || !playerRef.current) return;
    // Only the primary mouse button should start a drag.
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const spherical = readSphericalView();
    const canRotate =
      Object.keys(spherical).length > 0 &&
      Number.isFinite(spherical.yaw) &&
      Number.isFinite(spherical.pitch);

    setRotationAvailable(canRotate);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      yaw: Number.isFinite(spherical.yaw) ? spherical.yaw : 0,
      pitch: Number.isFinite(spherical.pitch) ? spherical.pitch : 0,
      fov: Number.isFinite(spherical.fov) ? spherical.fov : 100,
      moved: false,
      canRotate,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    const player = playerRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !player) return;

    const deltaX = event.clientX - drag.lastX;
    const deltaY = event.clientY - drag.lastY;
    if (
      Math.abs(event.clientX - drag.startX) > 3 ||
      Math.abs(event.clientY - drag.startY) > 3
    ) {
      drag.moved = true;
    }
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;

    if (!drag.canRotate || !drag.moved) return;

    drag.yaw = ((drag.yaw - deltaX * 0.25) % 360 + 360) % 360;
    drag.pitch = Math.max(-90, Math.min(90, drag.pitch - deltaY * 0.25));

    try {
      player.setSphericalProperties({
        yaw: drag.yaw,
        pitch: drag.pitch,
        fov: drag.fov,
      });
    } catch (error) {
      console.warn("360 degree view could not be updated:", error);
    }
  };

  const finishPointer = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    // A simple click starts/pauses playback. A real drag only rotates the view
    // and must never pause or restart the video.
    if (!drag.moved && event.type === "pointerup" && playerRef.current) {
      try {
        const state = playerRef.current.getPlayerState?.();
        if (state === window.YT?.PlayerState?.PLAYING || state === 1) {
          playerRef.current.pauseVideo?.();
        } else {
          playerRef.current.playVideo?.();
        }
      } catch (error) {
        console.warn("Could not toggle YouTube playback:", error);
      }
    }

    dragRef.current = null;
  };

  const toggleFullscreen = async () => {
    const shell = shellRef.current;
    if (!shell) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (shell.requestFullscreen) {
        // Fullscreen the complete wrapper, not only the iframe. This keeps
        // the transparent drag surface and YouTube controls together.
        await shell.requestFullscreen();
      } else if (shell.webkitRequestFullscreen) {
        shell.webkitRequestFullscreen();
      } else {
        console.error("Fullscreen is not supported by this browser.");
      }
    } catch (error) {
      console.error("Could not change fullscreen mode:", error);
    }
  };

  if (!embedUrl) return null;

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
          display: block !important;
        }
        .balance-youtube-tour:fullscreen .balance-youtube-host,
        .balance-youtube-tour:fullscreen .balance-youtube-host > iframe {
          width: 100% !important;
          height: 100% !important;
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

        {/*
          This drag surface is a child of the fullscreen wrapper. It therefore
          remains active in both normal and fullscreen modes. It stops above
          YouTube's bottom control bar so playback/settings controls stay usable.
        */}
        <div
          className="absolute inset-x-0 top-0 bottom-[90px] z-10 cursor-grab active:cursor-grabbing"
          style={{ touchAction: "none" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointer}
          onPointerCancel={finishPointer}
          aria-label="Drag to look around the 360 degree video"
          title="Drag to look around"
        />

        <button
          type="button"
          onClick={toggleFullscreen}
          disabled={!playerReady}
          className="absolute right-3 top-3 z-30 rounded-md bg-black/80 px-3 py-2 text-sm font-semibold text-white shadow-lg hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={isFullscreen ? "Exit fullscreen" : "Open video fullscreen"}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? "Exit full screen" : "Full screen"}
        </button>

        {!rotationAvailable && playerReady && (
          <div className="absolute left-2 top-2 z-20 rounded bg-black/70 px-2 py-1 text-xs text-white pointer-events-none">
            360 degree rotation is not available for this video or browser.
          </div>
        )}
      </div>
    </>
  );
};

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
    facilitiesParam ? facilitiesParam.split(",").filter(Boolean) : []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchFacilities = async () => {
      try {
        const res = await axios.get("/api/facilities");
        if (isMounted) setFacilities(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Failed to load facilities:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchFacilities();
    return () => { isMounted = false; };
  }, []);

  const toggleFacility = (id) => {
    const idStr = String(id);
    setSelectedFacilities((prev) => prev.includes(idStr)
      ? prev.filter((item) => item !== idStr)
      : [...prev, idStr]);
  };

  const goToFood = () => {
    const query = new URLSearchParams({ lang });
    if (services) query.set("services", services);
    if (treatments) query.set("treatments", treatments);
    if (durations) query.set("durations", durations);
    if (products) query.set("products", products);
    if (selectedFacilities.length) query.set("facilities", selectedFacilities.join(","));
    navigate(`/food-beverages?${query.toString()}`);
  };

  const videoFacilities = facilities.filter((f) =>
    (f.video_url && f.video_url.trim()) || (f.tour_url && f.tour_url.trim())
  );
  const youtubeFacilities = facilities.filter((f) => f.tour_url && getYouTubeEmbedUrl(f.tour_url));
  const showDefaultTour = youtubeFacilities.length === 0;
  const nonYouTubeTours = videoFacilities.filter((item) =>
    item.video_url || (item.tour_url && !getYouTubeEmbedUrl(item.tour_url))
  );

  return (
    <div className={`min-h-screen bg-black text-white flex flex-col ${lang === "ar" ? "rtl" : "ltr"}`} dir={lang === "ar" ? "rtl" : "ltr"}>
      <div className="py-4 px-6 border-b border-zinc-800 flex items-center justify-between sticky top-0 z-30 bg-black/95 backdrop-blur">
        <div>
          <button onClick={() => navigate(-1)} className="text-white hover:text-blue-400 flex gap-2 items-center text-sm font-medium">
            <svg width="22" height="22" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" className={lang === "ar" ? "rotate-180" : ""}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            <span>{lang === "ar" ? "الرجوع" : "Back"}</span>
          </button>
        </div>
        <div className="text-center">
          <h1 className="text-xl sm:text-2xl font-bold">{lang === "ar" ? "المرفق والتجهيزات" : "Our Facilities"}</h1>
          <p className="text-xs sm:text-sm text-gray-400">{lang === "ar" ? "استكشف مرافق وتجهيزات سبا بالانس" : "Explore Balance Spa rooms & amenities"}</p>
        </div>
        <div>
          <button onClick={goToFood} className="bg-white text-black px-6 py-2.5 rounded-full shadow hover:bg-gray-100 text-sm font-bold flex items-center gap-2 border border-gray-300 transition-transform active:scale-95 whitespace-nowrap">
            <span>{lang === "ar" ? "التالي" : "Continue"}</span>
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" className={lang === "ar" ? "rotate-180" : ""}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center p-6 max-w-6xl mx-auto w-full">
        {loading ? (
          <div className="flex justify-center items-center py-24"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-white" /></div>
        ) : (
          <>
            {facilities.length > 0 && (
              <div className="w-full mb-8">
                <h2 className="text-xl font-bold text-white mb-6 border-b border-zinc-800 pb-3 flex items-center gap-2">{lang === "ar" ? "غرف ومرافق السبا" : "Spa Rooms & Suites"}</h2>
                <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8">
                  {facilities.map((item) => {
                    const isSelected = selectedFacilities.includes(String(item.id));
                    const itemName = lang === "ar" ? item.name_ar || item.name : item.name;
                    return (
                      <div key={item.id} onClick={() => toggleFacility(item.id)} className={`bg-zinc-900 border rounded-2xl overflow-hidden shadow-xl transition-all duration-300 flex flex-col cursor-pointer ${isSelected ? "border-emerald-500 ring-2 ring-emerald-500/50" : "border-zinc-800 hover:border-zinc-700"}`}>
                        {item.image_url ? (
                          <div className="w-full h-56 overflow-hidden bg-zinc-800 relative">
                            <img src={getMediaUrl(item.image_url)} alt={itemName || "Spa facility"} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
                            {isSelected && <div className="absolute top-3 right-3 bg-emerald-600 text-white rounded-full p-1.5 shadow-lg"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg></div>}
                          </div>
                        ) : (
                          <div className="w-full h-44 bg-zinc-800 flex items-center justify-center text-zinc-500 text-sm relative">{lang === "ar" ? "سبا بالانس" : "Balance Spa Facility"}{isSelected && <div className="absolute top-3 right-3 bg-emerald-600 text-white rounded-full p-1.5 shadow-lg"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg></div>}</div>
                        )}
                        <div className="p-6 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start gap-4 mb-2">
                              <h3 className="text-xl font-bold text-white">{itemName}</h3>
                              {item.price !== null && item.price !== undefined && Number(item.price) > 0 && <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800 text-sm font-semibold px-3 py-1 rounded-full whitespace-nowrap">{Number(item.price).toFixed(2)} {lang === "ar" ? "ريال" : "QAR"}</span>}
                            </div>
                            <p className="text-gray-300 text-sm leading-relaxed mt-2">{lang === "ar" ? item.description_ar || item.description : item.description}</p>
                          </div>
                          <div className="mt-5 pt-4 border-t border-zinc-800/80">
                            <button type="button" onClick={(e) => { e.stopPropagation(); toggleFacility(item.id); }} className={`w-full py-2.5 px-4 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all ${isSelected ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/30" : "bg-white hover:bg-zinc-200 text-black font-semibold"}`}>
                              {isSelected ? <><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg><span>{lang === "ar" ? "تم الاختيار" : "Selected"}</span></> : <span>{lang === "ar" ? "اختيار المرفق" : "Select Facility"}</span>}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-center mt-10 mb-4">
                  <button onClick={goToFood} className="bg-white text-black px-10 py-3 rounded-full shadow hover:bg-gray-100 text-base font-bold flex items-center gap-3 border border-gray-300 transition-transform active:scale-95"><span>{lang === "ar" ? "التالي" : "Continue"}</span><svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" className={lang === "ar" ? "rotate-180" : ""}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg></button>
                </div>
              </div>
            )}

            <div className="w-full">
              <div className="border-t border-zinc-800 pt-8 mb-8 text-center">
                <h2 className="text-2xl font-bold text-white">{lang === "ar" ? "جولة في مرافقنا" : "Facility Video Tours"}</h2>
                <p className="text-sm text-gray-400 mt-1">{lang === "ar" ? "شاهد جولات تفصيلية من داخل غرف ومرافق السبا" : "Take a closer look inside our luxury spa suites and facilities"}</p>
              </div>

              {nonYouTubeTours.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full mb-8">
                  {nonYouTubeTours.map((item) => (
                    <div key={`tour-${item.id}`} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
                      <div className="p-4 border-b border-zinc-800 flex justify-between items-center"><h3 className="text-lg font-semibold text-white">{lang === "ar" ? item.name_ar || item.name : item.name}</h3><span className="text-xs text-blue-400 bg-blue-950/60 border border-blue-800 px-2.5 py-0.5 rounded-full">{item.video_url ? (lang === "ar" ? "فيديو جولة" : "Room Tour") : (lang === "ar" ? "جولة ٣٦٠" : "3D Virtual Tour")}</span></div>
                      <div className="w-full aspect-video bg-black relative">
                        {item.video_url ? <video src={getMediaUrl(item.video_url)} controls playsInline className="w-full h-full object-cover" /> : <iframe src={getMediaUrl(item.tour_url)} title={item.name || "Facility virtual tour"} className="w-full h-full border-0" allowFullScreen allow="accelerometer; gyroscope; xr-spatial-tracking; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {youtubeFacilities.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full mb-8">
                  {youtubeFacilities.map((item) => (
                    <div key={`youtube-${item.id}`} className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
                      <div className="p-4 border-b border-zinc-800"><h3 className="text-lg font-semibold text-white">{lang === "ar" ? item.name_ar || item.name : item.name}</h3></div>
                      <div className="w-full aspect-video bg-black"><YouTubeTour url={item.tour_url} title={item.name || "Balance Spa Facility Tour"} /></div>
                    </div>
                  ))}
                </div>
              )}

              {showDefaultTour && (
                <div className="w-full flex flex-col items-center">
                  <div className="w-full max-w-4xl bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
                    <div className="p-4 border-b border-zinc-800"><h3 className="text-lg font-semibold text-white">{lang === "ar" ? DEFAULT_TOUR.name_ar : DEFAULT_TOUR.name}</h3></div>
                    <div className="w-full aspect-video bg-black"><YouTubeTour url={DEFAULT_TOUR.url} title={DEFAULT_TOUR.name} /></div>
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
