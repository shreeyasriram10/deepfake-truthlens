import { AudioLines, BadgeCheck, FileSearch, FolderKanban, GitCompareArrows, Image as ImageIcon, ScanFace, Video, type LucideIcon } from 'lucide-react';

export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  to: string;
  accent: string;
}

export const features: Feature[] = [
  { icon: ImageIcon, title: 'Image analysis', description: 'An open-source detector scores the whole picture for AI generation. Compression, noise and frequency maps show where to look closer.', to: '/analyze', accent: 'from-cyan-400 to-blue-500' },
  { icon: ScanFace, title: 'Face landmarks', description: 'Faces are located and mapped with 478 points, so you can inspect their edges closely. This locates faces; it does not detect swaps.', to: '/analyze', accent: 'from-amber-400 to-orange-500' },
  { icon: Video, title: 'Video analysis', description: 'Up to 24 frames are sampled, measured and placed on a timeline, with detector scores for up to 8 of them. A low score never clears a video.', to: '/analyze', accent: 'from-violet-400 to-fuchsia-500' },
  { icon: AudioLines, title: 'Voice analysis', description: 'See a real waveform and spectrogram, find segments that stand out, and catch older voice synthesizers. Current voice clones can slip through.', to: '/analyze', accent: 'from-emerald-400 to-cyan-500' },
  { icon: BadgeCheck, title: 'Content Credentials', description: 'C2PA signatures are validated with the official library, so a file that changed after signing is caught.', to: '/provenance', accent: 'from-cyan-400 to-teal-500' },
  { icon: FileSearch, title: 'Metadata inspector', description: 'Reads camera, editing and GPS fields, plus the prompts some AI generators leave inside the file.', to: '/analyze', accent: 'from-sky-400 to-indigo-500' },
  { icon: GitCompareArrows, title: 'Compare two files', description: 'Line up an original and a suspect copy, and see exactly which pixels, frames or fields changed.', to: '/compare', accent: 'from-pink-400 to-rose-500' },
  { icon: FolderKanban, title: 'Investigations', description: 'Group files into a case with notes, an activity trail and a PDF report you can hand over.', to: '/investigations', accent: 'from-violet-400 to-indigo-500' },
];

export const navLinks = [
  { label: 'Analyze', href: '/analyze' },
  { label: 'Results', href: '/results' },
  { label: 'Cases', href: '/investigations' },
  { label: 'Compare', href: '/compare' },
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'News', href: '/intel' },
  { label: 'Learn', href: '/learn' },
];

export const footerLinks: { title: string; links: { label: string; href: string }[] }[] = [
  { title: 'Tools', links: [{ label: 'Analyze media', href: '/analyze' }, { label: 'Content Credentials', href: '/provenance' }, { label: 'Compare files', href: '/compare' }, { label: 'Verify a report', href: '/verify' }, { label: 'Model lab', href: '/lab' }] },
  { title: 'Resources', links: [{ label: 'How it works', href: '/about' }, { label: 'Learn', href: '/learn' }, { label: 'News and research', href: '/intel' }, { label: 'API', href: '/api' }, { label: 'Service status', href: '/status' }] },
  { title: 'Account', links: [{ label: 'Account and settings', href: '/account' }, { label: 'Ask about a result', href: '/copilot' }, { label: 'Privacy', href: '/privacy' }, { label: 'Terms', href: '/terms' }] },
];
