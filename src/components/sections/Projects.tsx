'use client';

import { useState, useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';

interface Project {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  category: string;
  tags: string[];
  image: string;
  link?: string;
  github?: string;
  color: string;
  year: string;
  features?: string[];
}

// Animated Gradient Background Component
function AnimatedGradientBg({ color }: { color: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const animationRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const elements = containerRef.current.querySelectorAll('[data-gradient]');
    
    // Only create animation once, not on every hover change
    if (animationRef.current) {
      return; // Animation already running
    }

    // Create smooth liquid animation - runs continuously
    animationRef.current = animate(elements, {
      rotate: (el: Element) => {
        const index = Array.from(elements).indexOf(el);
        return index % 2 === 0 ? 180 : -180;
      },
      translateX: (_: Element, i: number) => {
        return (Math.sin(i * 0.5) * 40);
      },
      translateY: (_: Element, i: number) => {
        return (Math.cos(i * 0.5) * 40);
      },
      scale: (_: Element, i: number) => {
        return i % 2 === 0 ? [0.8, 1.3, 0.9] : [1.2, 0.9, 1.1];
      },
      opacity: (_: Element, i: number) => {
        // Keep opacity consistent on hover to maintain text readability
        const opacities = [0.15, 0.12, 0.20];
        return opacities[i % 3];
      },
      duration: 5000 + Math.random() * 3000,
      easing: 'easeInOutSine',
      loop: true,
      delay: stagger(200),
    } as any);

    return () => {
      if (animationRef.current) {
        animationRef.current.pause();
        animationRef.current = null;
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      <div
        data-gradient
        className={`absolute inset-0 bg-linear-to-br ${color}`}
        style={{ filter: 'blur(50px)', mixBlendMode: 'screen', opacity: 0.12 }}
      />
      <div
        data-gradient
        className={`absolute inset-0 bg-linear-to-tr ${color}`}
        style={{ filter: 'blur(50px)', mixBlendMode: 'lighten', opacity: 0.10 }}
      />
      <div
        data-gradient
        className={`absolute inset-0 bg-linear-to-bl ${color}`}
        style={{ filter: 'blur(50px)', mixBlendMode: 'soft-light', opacity: 0.18 }}
      />
    </div>
  );
}

const projects: Project[] = [
  {
    id: '1',
    title: 'My Gaming Library',
    description: 'Full-stack cloud gaming collection platform with social sharing',
    longDescription: `React app for managing game collections across all platforms. Features game search via RAWG API, wishlist management, barcode scanning, public sharing, and CSV/PDF export. Built with serverless architecture on Netlify.`,
    category: 'Full-Stack Project',
    tags: [
      'React 19.2',
      'Vite',
      'Netlify Functions',
      'Netlify Blobs',
      'RAWG API',
      'Netlify Identity',
      'Quagga2 Barcode'
    ],
    image: 'https://res.cloudinary.com/stegault/image/upload/f_auto,q_auto:eco/v1234567890/mygaminglibrary-hero.jpg',
    link: 'https://www.mygaminglibrary.com/',
    github: 'https://github.com/SG-DEV-FE/mygaminglibrary',
    color: 'from-purple-600 to-pink-500',
    year: '2024 - Present',
    features: [
      '🔍 Search 500k+ games',
      '❤️ Wishlist & tracking',
      '📸 Barcode scanning',
      '📤 Export to CSV/PDF',
      '🌐 Shareable collections',
    ]
  },
  {
    id: '2',
    title: 'SailGP Hospitality Simulator',
    description: 'Interactive sailing simulator with real-time leaderboards for premium events',
    longDescription: 'Led frontend development for an interactive sailing simulator used in SailGP hospitality events. Built responsive leaderboard UI with live driver rankings and smooth animations. Integrated 3D map generation, video processing, and coordinated PC specifications for worldwide deployment using Next.js, AWS, BabylonJS, and Rust.',
    category: 'Professional Project',
    tags: ['Next.js', 'React', 'BabylonJS', 'AWS', 'Contentful', 'Rust', 'Web3', 'UI/UX'],
    image: 'https://res.cloudinary.com/stegault/image/upload/f_auto,q_auto:eco/sailgp-simulator.jpg',
    link: 'https://www.sailgp.com/',
    color: 'from-blue-600 to-cyan-500',
    year: '2023 - 2025',
    features: [
      '🏎️ Live leaderboards',
      '✨ Smooth animations',
      '🗺️ 3D map generation',
      '🎥 Video processing',
      '📱 Responsive UI'
    ]
  },
  {
    id: '3',
    title: 'AgePartnership - Content Platform',
    description: 'Senior Frontend Developer optimizing high-performance content delivery',
    longDescription: 'Senior Frontend Developer focused on achieving strict Lighthouse performance scores through image and video optimization. Built custom UI components and design assets with PHP/Twig backend. Specialized in web performance, accessibility, and responsive design.',
    category: 'Professional',
    tags: ['PHP', 'Twig', 'Web Performance', 'Lighthouse', 'UI/UX', 'Video Optimization', 'Accessibility'],
    image: 'https://res.cloudinary.com/stegault/image/upload/f_auto,q_auto:eco/agepartnership-preview.jpg',
    link: 'https://www.agepartnership.co.uk',
    color: 'from-orange-500 to-amber-500',
    year: '2022 - 2023',
    features: [
      '📊 Lighthouse optimization',
      '🚀 Video/image loading',
      '🎨 Custom UI components',
      '♿ Accessibility standards',
      '⚡ Web performance'
    ]
  },
  {
    id: '4',
    title: 'Sg Dev FE - Digital Agency',
    description: 'Founded & lead agency delivering modern web solutions and digital experiences',
    longDescription: 'Founded Sg Dev FE specializing in modern web technologies and user-centric development. Provide full-stack services: Next.js applications, TypeScript architecture, Tailwind design systems, and cloud infrastructure. Working with startups to established brands.',
    category: 'Founder & Lead Developer',
    tags: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Full Stack', 'AWS', 'Web3', 'Leadership'],
    image: 'https://res.cloudinary.com/stegault/image/upload/c_scale,h_400,w_400,f_auto,q_auto:eco/v1561378466/brandicon_xzpby6.png',
    link: 'https://github.com/sg-dev-fe',
    github: 'https://github.com/sg-dev-fe',
    color: 'from-green-500 to-emerald-500',
    year: '2020 - Present',
    features: [
      '🏢 Agency leadership',
      '🎯 Client management',
      '💻 Full-stack dev',
      '📐 Architecture design',
      '☁️ Cloud infrastructure'
    ]
  },
];

export default function Projects() {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <section id="projects" className="py-32 bg-white">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="mb-24 animate-fade-in">
          <h2 className="text-6xl md:text-7xl font-bold tracking-tight mb-6">
            Featured Work
          </h2>
          <p className="text-lg text-slate-700 max-w-2xl leading-relaxed">
            A selection of projects where I've applied design thinking and development expertise 
            to solve real-world problems and create meaningful user experiences.
          </p>
          <div className="w-24 h-1.5 bg-linear-to-r from-blue-600 to-cyan-500 rounded-full mt-8"></div>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {projects.map((project, idx) => (
            <div
              key={project.id}
              className="group animate-slide-up"
              style={{ animationDelay: `${idx * 150}ms` }}
              onMouseEnter={() => setHoveredId(project.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              {/* Card Container */}
              <div className="relative h-96 rounded-2xl overflow-hidden bg-slate-100 cursor-pointer transition-all duration-500 group-hover:shadow-2xl group-hover:-translate-y-2 shadow-lg group-hover:scale-105">
                
                {/* Image Background */}
                <div className="absolute inset-0 bg-linear-to-br from-slate-900 to-slate-800 opacity-60 group-hover:opacity-45 transition-opacity duration-500" />
                
                {/* Animated Liquid Gradient */}
                <AnimatedGradientBg color={project.color} />
                
                {/* Subtle animated shine effect */}
                <div className="absolute inset-0 bg-linear-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transition-opacity duration-500" style={{
                  animation: 'shimmer 3s infinite',
                  backgroundSize: '200% 100%'
                }} />

                {/* Content */}
                <div className="absolute inset-0 p-8 flex flex-col justify-between transform transition-transform duration-500 group-hover:translate-y-0">
                  {/* Top Section */}
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-sm text-white text-sm font-semibold rounded-full border border-white/30 group-hover:bg-white/30 transition-all duration-300">
                        {project.category}
                      </span>
                    </div>
                    <h3 className="text-3xl md:text-4xl font-bold text-white mb-3 leading-tight group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-linear-to-r group-hover:from-blue-200 group-hover:to-cyan-200 transition-all duration-300">
                      {project.title}
                    </h3>
                  </div>

                  {/* Bottom Section - Description (animated in on hover) */}
                  <div className="space-y-4">
                    <p className={`text-sm text-white/90 leading-relaxed transition-all duration-500 transform ${
                      hoveredId === project.id ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}>
                      {project.longDescription}
                    </p>
                    
                    <div className={`text-sm text-white/90 font-medium flex items-center gap-2 transition-all duration-500 transform ${
                      hoveredId === project.id ? 'opacity-100 translate-y-0' : 'opacity-60 translate-y-0'
                    }`}>
                      <span className="text-blue-300 font-bold">📅</span>
                      {project.year}
                    </div>
                    
                    {/* Tags - Always visible but enhanced on hover */}
                    <div className={`flex flex-wrap gap-2 transition-all duration-500 transform ${
                      hoveredId === project.id ? 'opacity-100 translate-y-0' : 'opacity-70 translate-y-0'
                    }`}>
                      {project.tags.slice(0, hoveredId === project.id ? project.tags.length : 2).map((tag, tagIdx) => (
                        <span 
                          key={tag} 
                          className="text-xs px-2.5 py-1 bg-linear-to-r from-white/20 to-white/10 text-white rounded-full font-medium border border-white/20 transition-all duration-300 hover:border-white/40 hover:bg-linear-to-r hover:from-white/30 hover:to-white/20"
                          style={{ animation: `fadeInUp 0.5s ease-out ${tagIdx * 50}ms backwards` }}
                        >
                          {tag}
                        </span>
                      ))}
                      {hoveredId !== project.id && project.tags.length > 2 && (
                        <span className="text-xs px-2.5 py-1 text-white/60 font-medium">
                          +{project.tags.length - 2} more
                        </span>
                      )}
                    </div>

                    {/* CTA */}
                    <div className={`transition-all duration-500 transform ${
                      hoveredId === project.id ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}>
                      <a 
                        href={project.link || '#'}
                        className="inline-flex items-center gap-2 text-white font-semibold hover:gap-4 transition-all duration-300"
                        {...(project.link?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      >
                        {project.link?.startsWith('http') ? 'Visit Project' : 'View Case Study'}
                        <span className="text-xl">→</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Number (bottom right) - Enhanced styling */}
              <div className="mt-4 flex justify-between items-center">
                <div className="relative">
                  <div className="relative text-6xl font-black text-slate-300 group-hover:text-blue-400 transition-all duration-500">
                    0{idx + 1}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* CTA Section */}
        <div className="mt-24 pt-16 border-t border-slate-200 animate-slide-up" style={{ animationDelay: '450ms' }}>
          <p className="text-slate-700 text-lg mb-6">
            Interested in working together or seeing more of my work?
          </p>
          <a 
            href="#contact" 
            className="inline-flex items-center gap-3 px-8 py-4 bg-black text-white font-bold rounded-xl hover:bg-slate-900 hover:shadow-2xl transition-all duration-300 group"
          >
            Let's Talk
            <span className="text-xl group-hover:translate-x-2 transition-transform duration-300">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
