import { useNavigate } from 'react-router-dom';
import { DropZone } from '@/components/common/DropZone';
import { SectionHeading } from '@/components/common/SectionHeading';
import { handOff } from '@/lib/handoff';

const steps = [
  ['Fingerprint', 'The file type is read from its bytes, and a SHA-256 hash is computed.'],
  ['Provenance', 'Any C2PA signature is validated, and metadata is read.'],
  ['Forensics', 'Compression, noise, frequency, frames or sound are measured.'],
  ['Detectors', 'Open-source AI models score the media on your own device.'],
];

export function TryIt() {
  const go = useNavigate();
  return (
    <section id="analyze" className="relative py-24">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeading title={<>Drop in a file. <span className="text-gradient">See the evidence.</span></>} description="Your media stays on your device. TruthLens downloads the detectors to your browser instead of uploading your file." />
        <div className="mt-12">
          <DropZone
            multiple
            label="Choose or drop images, video or audio"
            hint="Images up to 30 MB, audio up to 60 MB, video up to 200 MB"
            onFiles={(f) => {
              handOff(f);
              go('/analyze');
            }}
          />
        </div>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="border-t border-cyan-glow/30 pt-4">
              <span className="font-display font-semibold">
                {i + 1}. {t}
              </span>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
