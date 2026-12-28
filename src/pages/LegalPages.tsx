import { Page } from '@/components/common/ui';

function Doc({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <Page narrow title={title} intro="Last updated 28 December 2026">
      <div className="space-y-8">
        {sections.map(([h, p]) => (
          <section key={h}>
            <h2 className="font-display text-xl font-semibold">{h}</h2>
            <p className="mt-2 leading-relaxed text-foreground/85">{p}</p>
          </section>
        ))}
      </div>
    </Page>
  );
}

export const PrivacyPage = () => (
  <Doc
    title="Privacy"
    sections={[
      ['Your media stays with you', 'Analysis runs in your browser. Images, video and recordings are not uploaded to TruthLens, and they are never used to train a model.'],
      ['What is saved in your browser', 'Results, thumbnails, investigations and settings are saved in this browser’s storage. So is a copy of each file under 50 MB, unless you turn that off. You can delete any of it in Account and settings, or set an automatic deletion period.'],
      ['What leaves your browser', 'The detectors are downloaded from Hugging Face, their runtime from jsDelivr, the face finder from Google, and fonts from Google Fonts. Those services see your IP address, but not your files. When you create a report, its SHA-256 hash is sent to our server to be sealed. If you load media from a web address, that site sees the request.'],
      ['If you create an account', 'Your email address and any findings you back up are stored with Supabase. Findings include file names, hashes and metadata, which can include a location if the file has one. Media and thumbnails are not included. You can delete the cloud copy at any time.'],
      ['If you use the AI copilot', 'When it is available and you are signed in, your question and the file’s findings are sent to an AI provider through Vercel. The media itself is not sent.'],
      ['Contact', 'Open an issue on the project’s GitHub page. Leave personal information out of it, because issues are public.'],
    ]}
  />
);

export const TermsPage = () => (
  <Doc
    title="Terms of use"
    sections={[
      ['What this is', 'TruthLens AI is a student engineering project, provided free and as is, without a warranty of any kind.'],
      ['Results are opinions', 'Detectors make mistakes. A result is not proof that media is authentic or fake, and a report is not certified evidence. Do not rely on a result alone for legal, medical, financial, employment or safety decisions.'],
      ['Use it fairly', 'Only analyse media you have the right to use. Do not use TruthLens to harass or publicly accuse someone, or to test how well a deceptive file avoids detection.'],
      ['Other people’s work', 'The detection models belong to their authors and are used under the MIT and Apache 2.0 licences. News headlines link to their publishers.'],
    ]}
  />
);
