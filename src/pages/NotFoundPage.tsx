import { Link } from 'react-router-dom';
import { GlowButton } from '@/components/common/GlowButton';
import { Empty, Page } from '@/components/common/ui';

export const NotFoundPage = () => (
  <Page narrow title="Page not found">
    <Empty title="There is nothing at this address" action={<GlowButton asChild><Link to="/">Go to the home page</Link></GlowButton>}>
      The link may be old or mistyped.
    </Empty>
  </Page>
);
