import { Page, Panel } from '@/components/common/ui';
import { Scene } from '@/components/three/Scene';
import { MODELS } from '@/lib/forensics/models';
import { THRESHOLDS } from '@/lib/forensics/verdict';

const rules = [
  ['Potentially manipulated', `The file’s own signed or embedded data says it was generated or changed, or a detector scores ${THRESHOLDS.high * 100}% or higher and none contradicts it.`],
  ['No manipulation detected by available checks', `Every detector that ran scores ${THRESHOLDS.low * 100}% or lower, and nothing in the file says otherwise. Only images can get this result: in testing, current voice generators and AI video scored low, so a low score on those never counts.`],
  ['Inconclusive', 'Detectors disagree, a score falls between the two thresholds, the picture is under 440 pixels on its short side, or no detector finished.'],
];

export function AboutPage() {
  return (
    <Page title="How TruthLens works" intro="TruthLens gathers several kinds of evidence and shows all of it. Here is what decides a result, and what does not.">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <Panel title="How a result is decided">
            <dl className="space-y-4">
              {rules.map(([k, v]) => (
                <div key={k}>
                  <dt className="font-medium">{k}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-sm leading-relaxed">Compression, noise and frequency measurements never decide a result. They vary too much in ordinary photos, so they are shown only as places to look.</p>
          </Panel>
          <Panel title="The detectors">
            <ul className="space-y-5">
              {MODELS.map((m) => (
                <li key={m.key}>
                  <a href={`https://huggingface.co/${m.repo}`} target="_blank" rel="noreferrer" className="font-medium hover:text-cyan-glow">
                    {m.name}
                  </a>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {m.detects}. {m.published} {m.weakness}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="What TruthLens cannot do yet">
            <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>Detect face swaps. The open model tested for this scored real and AI faces about the same, so it was removed</li>
              <li>Recognise most AI-generated video or current voice clones</li>
              <li>Check lip-sync, or follow a face from frame to frame in video</li>
              <li>Analyse a live camera or stream</li>
              <li>Point to the exact edited area with a trained model</li>
              <li>Say who made a file, or where</li>
            </ul>
          </Panel>
        </div>
        <div className="hidden h-80 lg:block">
          <Scene name="brain" />
        </div>
      </div>
    </Page>
  );
}
