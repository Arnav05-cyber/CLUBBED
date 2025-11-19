import { useState } from 'react'
import { Github, Instagram, Sparkles, ArrowRight } from 'lucide-react'
import Aurora from './components/Aurora'
import './App.css'

function App() {
  const [showAuth, setShowAuth] = useState(false)

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0F0F0F] via-[#232D3F] to-[#0F0F0F] relative overflow-hidden flex flex-col">
      {/* Aurora Background Animation */}
      <div className="absolute inset-0 pointer-events-none">
        <Aurora 
          colorStops={["#005B41", "#008170", "#005B41"]}
          blend={0.6}
          amplitude={1.2}
          speed={0.5}
        />
      </div>

      {/* Header */}
      <header className="border-b border-[#008170]/30 bg-[#0F0F0F]/80 backdrop-blur-xl sticky top-0 z-50 animate-fadeIn shadow-lg">
        <div className="container mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowAuth(!showAuth)}
              className="text-3xl font-bold bg-gradient-to-r from-[#008170] to-[#005B41] bg-clip-text text-transparent hover:from-[#005B41] hover:to-[#008170] transition-all duration-300 hover:scale-105 flex items-center gap-2"
            >
              <Sparkles className="w-8 h-8 text-[#008170]" />
              CLUBBED
            </button>
            <div className="text-2xl text-[#008170] font-medium animate-fadeInUp hidden md:block" style={{ animationDelay: '0.2s', opacity: 0 }}>
              Club Management System
            </div>
            <button
              onClick={() => setShowAuth(!showAuth)}
              className="px-8 py-3 bg-gradient-to-r from-[#005B41] to-[#008170] text-white rounded-xl font-semibold transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-[#008170]/50 animate-fadeInUp flex items-center gap-2 group relative overflow-hidden"
              style={{ animationDelay: '0.4s', opacity: 0 }}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-[#005B41]/30 to-[#008170]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <span className="relative z-10">Join Now</span>
              <ArrowRight className="w-5 h-5 relative z-10" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-12 relative z-10 flex items-center justify-center flex-1">
        {/* Center Logo Section */}
        <div className="flex justify-center animate-fadeInUp" style={{ animationDelay: '0.2s', opacity: 0 }}>
          <button
            onClick={() => setShowAuth(!showAuth)}
            className="px-16 py-10 bg-[#232D3F]/70 backdrop-blur-xl rounded-3xl shadow-2xl border-2 border-[#008170]/40 hover:border-[#008170]/70 transition-all duration-500 hover:scale-110 group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#005B41]/30 to-[#008170]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <h1 className="text-7xl font-bold bg-gradient-to-r from-[#008170] via-[#005B41] to-[#008170] bg-clip-text text-transparent relative z-10">
              Clubbed
            </h1>
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#008170]/30 bg-[#0F0F0F]/80 backdrop-blur-xl animate-fadeIn relative z-10 shadow-lg" style={{ animationDelay: '0.8s', opacity: 0 }}>
        <div className="container mx-auto px-6 py-4">
          <div className="text-center space-y-3">
            <p className="text-[#008170] text-base font-medium">
              Created by Arnav
            </p>
            <div className="flex items-center justify-center gap-6">
              <a
                href="https://github.com/Arnav05-cyber"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#008170] hover:text-[#005B41] transition-all duration-300 hover:scale-110 group"
              >
                <div className="p-1.5 bg-[#232D3F] rounded-lg group-hover:bg-[#005B41]/30 transition-colors">
                  <Github className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium">Arnav05-cyber</span>
              </a>
              <span className="text-[#008170]/50">•</span>
              <a
                href="https://instagram.com/arnavvyas_"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#008170] hover:text-[#005B41] transition-all duration-300 hover:scale-110 group"
              >
                <div className="p-1.5 bg-[#232D3F] rounded-lg group-hover:bg-[#005B41]/30 transition-colors">
                  <Instagram className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium">arnavvyas_</span>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
