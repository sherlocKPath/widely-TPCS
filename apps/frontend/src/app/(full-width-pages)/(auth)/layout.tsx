import Image from "next/image";
import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen w-full bg-white overflow-hidden">
      {/* Left Side: Brand Panel */}
      <div className="hidden lg:flex lg:w-[45%] relative bg-gradient-to-b from-brand-500 to-brand-900 items-center justify-center p-12 overflow-hidden">
        {/* Decorative blur circles */}
        <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-blue-400/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-[-5%] left-[-5%] w-64 h-64 bg-blue-600/10 rounded-full blur-2xl"></div>

        <div className="relative z-10 flex flex-col items-center max-w-md">
          {/* Bouncing arrow decoration */}
          <div className="mb-6 animate-bounce">
            <Image
              src="https://www.thepvimol.co.th/wp-content/uploads/2025/07/thepvimol-home-h-pic-1.png"
              alt="Arrow Down Decor"
              width={80}
              height={80}
              className="w-20 h-auto opacity-80"
            />
          </div>

          {/* Product image in glassmorphism card */}
          <div className="bg-white/5 backdrop-blur-sm p-4 rounded-[3rem] border border-white/10 shadow-2xl">
            <Image
              src="https://www.thepvimol.co.th/wp-content/uploads/2025/08/thepvimol_home_h_side2_edit.png"
              alt="Thepvimol Product"
              width={400}
              height={400}
              className="w-full h-auto drop-shadow-[0_15px_40px_rgba(0,0,0,0.4)]"
            />
          </div>

          {/* Heading and tagline */}
          <div className="mt-10 text-center">
            <h2 className="text-3xl font-black text-white leading-tight tracking-tight uppercase">
              Thepvimol <br />
              <span className="text-blue-300">Production Management</span>
            </h2>
            <div className="mt-4 flex items-center justify-center space-x-3">
              <div className="h-0.5 w-8 bg-blue-400"></div>
              <p className="text-blue-100 font-bold text-sm uppercase tracking-[0.3em] opacity-90 italic">
                More than packaging
              </p>
              <div className="h-0.5 w-8 bg-blue-400"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Form */}
      <div className="w-full lg:w-[55%] flex items-center justify-center p-6 md:p-12 bg-slate-50">
        {children}
      </div>
    </div>
  );
}
