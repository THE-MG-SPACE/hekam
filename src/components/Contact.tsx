import Image from 'next/image';
import Link from 'next/link';

import type { ContactInfo } from '@/types/site';

export default function Contact({ contact }: { contact: ContactInfo }) {
  const telephoneLink = `tel:${contact.phone.replace(/[^\d+]/g, '')}`;
  const whatsappLink = `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`;

  return (
    <section className="px-6 py-24" id="contact">
      <div className="mx-auto max-w-7xl">
        <p className="mb-3 text-center text-sm font-bold uppercase tracking-[0.24em] text-cyan-400">Contact Us</p>
        <h2 className="mb-12 text-center text-4xl font-bold text-white md:text-5xl">Visit or contact our showroom</h2>
        <div className="grid gap-8 lg:grid-cols-[.85fr_1.15fr]">
          <div className="space-y-4">
            <div className="rounded-xl border border-cyan-500/20 bg-slate-900/70 p-6">
              <p className="mb-2 text-sm font-bold text-cyan-400">Address</p>
              <p className="whitespace-pre-line leading-relaxed text-slate-200">{contact.address}</p>
            </div>
            <a href={telephoneLink} className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-slate-900/70 p-6 transition-colors hover:border-cyan-400">
              <div>
                <p className="mb-2 text-sm font-bold text-cyan-400">Phone</p>
                <p className="font-semibold text-white">{contact.phone}</p>
              </div>
              <span className="text-2xl">📞</span>
            </a>
            <a href={whatsappLink} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-slate-900/70 p-6 transition-colors hover:border-cyan-400">
              <div>
                <p className="mb-2 text-sm font-bold text-cyan-400">WhatsApp</p>
                <p className="font-semibold text-white">Chat with us</p>
              </div>
              <span className="text-2xl">💬</span>
            </a>
            {contact.instagram && (
              <a href={contact.instagram} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-slate-900/70 p-6 transition-colors hover:border-cyan-400">
                <div>
                  <p className="mb-2 text-sm font-bold text-cyan-400">Instagram</p>
                  <p className="font-semibold text-white">Visit our Instagram</p>
                </div>
                <span className="text-2xl">📸</span>
              </a>
            )}
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="flex items-center justify-between rounded-xl border border-cyan-500/20 bg-slate-900/70 p-6 transition-colors hover:border-cyan-400">
                <div>
                  <p className="mb-2 text-sm font-bold text-cyan-400">Email</p>
                  <p className="font-semibold text-white">{contact.email}</p>
                </div>
                <span className="text-2xl">📧</span>
              </a>
            )}
            <div className="rounded-xl border border-cyan-500/20 bg-slate-900/70 p-6">
              <p className="mb-3 text-sm font-bold text-cyan-400">Opening Hours</p>
              <p className="mb-2 text-slate-200">{contact.weekdayHours}</p>
              <p className="text-slate-200">{contact.sundayHours}</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-cyan-500/20 bg-slate-900">
            <iframe
              title="SHREEM Sewing Machine Co. location"
              src={contact.mapEmbedUrl}
              width="100%"
              height="520"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block"
            />
            <a
              href={contact.mapLink}
              target="_blank"
              rel="noreferrer"
              className="flex h-14 items-center justify-center font-bold text-cyan-400 hover:text-cyan-300"
            >
              Open in Google Maps →
            </a>
          </div>
        </div>
        <footer className="mt-16 flex flex-col items-center justify-center gap-3 border-t border-slate-700/50 py-8 text-center sm:flex-row sm:gap-4">
          <Image
            src="/branding/hekam-logo.png"
            alt="HEKAM"
            width={48}
            height={48}
            sizes="48px"
            className="object-contain"
            unoptimized
          />
          <p className="text-sm text-slate-400">© 2026 SHREEM SEWING MACHINE CO. All rights reserved.</p>
          <nav aria-label="Legal information" className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-slate-400">
            <Link href="/privacy-policy" className="transition-colors hover:text-cyan-300">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="transition-colors hover:text-cyan-300">
              Terms &amp; Conditions
            </Link>
          </nav>
        </footer>
      </div>
    </section>
  );
}
