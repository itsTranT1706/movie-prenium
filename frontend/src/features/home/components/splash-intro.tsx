"use client";

import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useAuth } from "@/features/auth/hooks";

export function SplashIntro({ children }: { children: React.ReactNode }) {
  const { isActivated: isPremium } = useAuth();
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (!isPremium) return;

    // Phát âm thanh Ta-dum đặc trưng
    const audio = new Audio("/netflix-tudum-sfx-n-c.mp3");
    audio.volume = 0.6;
    
    const playAudio = async () => {
      try {
        await audio.play();
      } catch (err) {
        console.warn("Autoplay audio blocked: ", err);
      }
    };

    playAudio();

    return () => {
      audio.pause();
      audio.src = ""; 
    };
  }, [isPremium]);

  if (!isPremium) {
    return <>{children}</>;
  }

  return (
    <>
      {/* 
        TRANG CHỦ BẮT ĐẦU HIỆN LÊN TỪ GIÂY THỨ 2.47 (Mốc 75%)
      */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ 
          duration: 1.2, 
          ease: "easeInOut",
          delay: 1.8 
        }}
        className={isVisible ? "fixed inset-0 z-0 pointer-events-none overflow-hidden" : "relative z-10"}
      >
        {children}
      </motion.div>

      <AnimatePresence>
        {isVisible && (
          <motion.div
            key="splash-intro-container"
            initial={{ backgroundColor: "#0a0a0a" }}
            animate={{ 
              backgroundColor: ["#0a0a0a", "#0a0a0a", "rgba(10, 10, 10, 0)"] 
            }}
            exit={{ 
              opacity: 0,
              transition: { duration: 0.4 } 
            }}
            transition={{ 
              duration: 2.6,
              times: [0, 0.7, 1] 
            }}
            className="fixed inset-0 z-[99999] flex flex-col items-center justify-center overflow-hidden"
          >
            <div className="relative flex items-center justify-center">
              
              {/* Single Synchronized Trail */}
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ 
                  scale: [0, 1.4, 1, 1.05, 70], 
                  opacity: [0, 0, 0, 0.4, 0],
                }}
                transition={{ 
                  duration: 2.6,
                  times: [0, 0.05, 0.08, 0.85, 1],
                  ease: ["easeOut", "easeInOut", "linear", [0.9, 0, 0.1, 1]] 
                }}
                className="absolute inset-0 z-0 pointer-events-none flex items-center justify-center"
              >
                <Image
                  src="/logo-phephim-remake.webp"
                  alt="Trail"
                  width={600}
                  height={180}
                  className="w-full h-auto object-contain brightness-200 contrast-125 opacity-50"
                />
              </motion.div>

              {/* Logo Animation Chính - Kích thước lớn hơn và Cú đập mạnh hơn */}
              <motion.div
                initial={{ scale: 0, opacity: 0, filter: "brightness(5) blur(10px)" }}
                animate={{ 
                  scale: [0, 1.4, 1, 1.05, 50], 
                  opacity: [0, 1, 1, 1, 0],
                  filter: [
                    "brightness(5) blur(10px)", 
                    "brightness(1) blur(0px)", 
                    "brightness(1) blur(0px)", 
                    "brightness(1) blur(0px)", 
                    "brightness(1.5) blur(5px)" 
                  ],
                }}
                transition={{ 
                  duration: 2.6,
                  times: [0, 0.05, 0.08, 0.85, 1],
                  ease: [
                    "easeOut",           
                    "easeInOut",         
                    "linear",            
                    [0.9, 0, 0.1, 1] 
                  ]
                }}
                onAnimationComplete={() => setIsVisible(false)}
                className="relative z-10 w-[300px] md:w-[480px] h-auto flex justify-center items-center"
              >
                <Image
                  src="/logo-phephim-remake.webp"
                  alt="PhePhim Logo"
                  width={600}
                  height={180}
                  className="w-full h-auto object-contain"
                  priority
                />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
