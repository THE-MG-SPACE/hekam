import Image from 'next/image';

export default function About({ html }: { html: string }) {
  return (
    <section className="px-6 py-24" id="about">
      <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-2">
        <div className="relative h-[460px] overflow-hidden rounded-2xl border border-cyan-500/20 bg-slate-900">
          <Image
            src="/gallery/gallery-1.jpg"
            alt="Sewing machines and workshop solutions"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
        <div>
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.24em] text-cyan-400">About Us</p>
          <div
            className="about-content text-slate-300"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>
    </section>
  );
}
