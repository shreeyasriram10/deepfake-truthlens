import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GlowButton } from '@/components/common/GlowButton';
import { Empty, field, Page, when } from '@/components/common/ui';
import { AskPanel } from '@/components/evidence/AskPanel';
import { store, useLive } from '@/lib/store';

export function CopilotPage() {
  const { data } = useLive(() => store.analyses());
  const [id, setId] = useState('');
  const a = data?.find((x) => x.id === id) ?? data?.[0];
  return (
    <Page narrow title="Ask about a result" intro="Pick a file you analysed and ask what its findings mean.">
      {data && !a && (
        <Empty title="Analyse something first" action={<GlowButton asChild><Link to="/analyze">Analyze a file</Link></GlowButton>}>
          Answers are based on a file’s saved evidence, so there has to be a result to ask about.
        </Empty>
      )}
      {a && (
        <div className="space-y-6">
          <select value={a.id} onChange={(e) => setId(e.target.value)} aria-label="Result" className={field}>
            {data!.map((x) => (
              <option key={x.id} value={x.id}>
                {x.file.name} ({when(x.createdAt)})
              </option>
            ))}
          </select>
          <AskPanel analysis={a} />
        </div>
      )}
    </Page>
  );
}
