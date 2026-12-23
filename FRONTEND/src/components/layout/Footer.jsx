import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, ExternalLink } from 'lucide-react';
import { useConfig } from '../../context/ConfigContext';

export default function Footer() {
  const { config } = useConfig();
  const contact = config?.contact || {};
  const email = contact.email || 'pixelitkalasalingam@gmail.com';
  const phone = contact.phone || '+91 7032042390';
  const institution =
    contact.institution || 'Kalasalingam Academy of Research and Education, Virudhunagar';
  const socials = contact.socialLinks || {};

  return (
    <footer className="w-full border-t border-zinc-800/80 bg-[#030305]/[0.875] text-zinc-400 text-xs mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
          {/* Brand Summary */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full overflow-hidden border border-white/10 p-0.5 bg-white/5 shrink-0 shadow-sm backdrop-blur-md">
                <img
                  src="/logo.jpeg"
                  alt="PixelIT Logo"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <span className="text-sm font-bold font-sans text-white tracking-tight">
                PIXELIT
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-xs">
              A community where technology, creativity, and innovation come together.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-[11px]">
              {socials.website && (
                <a
                  href={socials.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-300 hover:text-white transition-colors"
                >
                  <span>Registrations Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {socials.instagram && (
                <a href={socials.instagram} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  Instagram
                </a>
              )}
              {socials.linkedin && (
                <a href={socials.linkedin} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  LinkedIn
                </a>
              )}
              {socials.github && (
                <a href={socials.github} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
                  GitHub
                </a>
              )}
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200 font-mono">
              Recruitments
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/apply" className="hover:text-white transition-colors">
                  Apply to PixelIT
                </Link>
              </li>
              <li>
                <Link to="/track" className="hover:text-white transition-colors">
                  Track Application Status
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-zinc-200 text-zinc-500 transition-colors">
                  Organizer Control Desk
                </Link>
              </li>
            </ul>
          </div>

          {/* Helpdesk — mirrors PixelIT Registrations */}
          <div className="md:ml-auto space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200 font-mono">
              Helpdesk
            </h4>
            <ul className="space-y-3 text-xs">
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <a href={`mailto:${email}`} className="hover:text-white font-mono">
                  {email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <a href={`tel:${phone.replace(/\s+/g, '')}`} className="hover:text-white font-mono">
                  {phone}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            © {new Date().getFullYear()} PixelIT Recruitments • {institution}. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span>Connecting to Create</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
