import React from "react";
import useScrollAnimation from '../../lib/useScrollAnimation';
import usePauseOffscreen from '../../lib/usePauseOffscreen';
import useSiteMedia from '../../lib/useSiteMedia';


function LogoItem({ logo }) {
  return (
    <div
      className="shrink-0 px-10 flex items-center justify-center opacity-60 grayscale hover:grayscale-0 hover:opacity-100 transition duration-500"
    >
      <img decoding="async" src={logo.logo} alt={logo.name} loading="lazy" className="h-12 w-auto object-contain" />
    </div>
  );
}

export default function PartnerLogos() {
  const [ref, visible] = useScrollAnimation();
  const marqueeRef = usePauseOffscreen();
  const { partnerLogos } = useSiteMedia();
  const loop = [...partnerLogos, ...partnerLogos];

  return (
    <div className="mt-24 text-center overflow-hidden">
      <p
        ref={ref}
        className={`font-bold text-dark-bg mb-8 px-6 ${visible ? 'slide-from-left' : 'slide-from-left-init'}`}
      >
        Our Technology &amp; Equipment Partners
      </p>
      <div ref={marqueeRef} className="logo-marquee overflow-hidden">
        <div className="logo-marquee-track flex w-max items-center">
          {loop.map((logo, index) => (
            <LogoItem key={`${logo.logo}-${index}`} logo={logo} />
          ))}
        </div>
      </div>
    </div>
  );
}
