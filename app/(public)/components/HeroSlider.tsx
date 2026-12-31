"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import styles from "@/app/(public)/styles/HeroSlider.module.css";
import GetStartedCTA from "./GetStarted";
import { ShieldCheck } from "lucide-react";

const slides = [
  {
    title: "Institutional Infrastructure for Real-World Assets",
    highlight: "Real-World Assets",
    subtitle:
      "Connecting asset originators, licensed financial institutions, and eligible investors through integrated workflows and Islamic finance governance—starting with real estate.",
    image: "/slider/real-estate.jpg",
    badge: "Islamic Finance • RWA Infrastructure",
  },
  {
    title: "Structured Real Estate Investment Workflows",
    highlight: "Investment Workflows",
    subtitle:
      "End-to-end digital data rooms, institutional due diligence, tranche configuration, and compliant blockchain tokenization where legally permitted.",
    image: "/slider/global-assets.jpg",
    badge: "Institutional-Led B2B2C Platform",
  },
  {
    title: "Governed & Auditable Asset Administration",
    highlight: "Asset Administration",
    subtitle:
      "Built with multi-tenant institutional controls, role-based permissions, and transparent lifecycle reporting across global jurisdictions.",
    image: "/slider/secure.jpg",
    badge: "Multi-Jurisdictional Architecture",
  },
];

export default function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const handleNext = useCallback(() => {
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
      setIsTransitioning(false);
    }, 300);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      handleNext();
    }, 6000);
    return () => clearInterval(interval);
  }, [handleNext]);

  const goToSlide = (idx: number) => {
    if (idx === current) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrent(idx);
      setIsTransitioning(false);
    }, 300);
  };

  return (
    <section className={styles.hero}>
      {/* Background Images Layer */}
      <div className={styles.slider}>
        {slides.map((slide, idx) => (
          <div
            key={idx}
            className={`${styles.slideWrapper} ${
              idx === current ? styles.activeSlide : ""
            }`}
          >
            <Image
              src={slide.image}
              alt={slide.title}
              fill
              sizes="100vw"
              priority={idx === 0}
              className={styles.image}
            />
          </div>
        ))}
        <div className={styles.overlay} />
      </div>

      {/* Main Hero Content */}
      <div
        className={`${styles.content} ${isTransitioning ? styles.contentFadeOut : styles.contentFadeIn}`}
      >
        <div className={styles.badge}>
          <span className={styles.pulseDot} />
          <ShieldCheck size={14} color="#34d399" />
          <span>{slides[current].badge}</span>
        </div>

        <h1 className={styles.title}>
          {slides[current].title.split(slides[current].highlight)[0]}
          <span className={styles.accentText}>{slides[current].highlight}</span>
          {slides[current].title.split(slides[current].highlight)[1]}
        </h1>

        <p className={styles.subtitle}>{slides[current].subtitle}</p>

        <div className={styles.ctaWrapper}>
          <GetStartedCTA />
        </div>
      </div>

      {/* Institutional Progress Indicators */}
      <div className={styles.dots}>
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => goToSlide(idx)}
            className={`${styles.dotContainer} ${current === idx ? styles.activeDotContainer : ""}`}
            aria-label={`Go to slide ${idx + 1}`}
          >
            <span className={styles.dotBar}>
              {current === idx && <span className={styles.progressBarFill} />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
