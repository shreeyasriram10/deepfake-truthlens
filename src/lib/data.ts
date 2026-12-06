import {
  Image as ImageIcon,
  Video,
  AudioLines,
  ScanFace,
  Sparkles,
  FileJson,
  Flame,
  Gauge,
  BrainCircuit,
  Zap,
  Cloud,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';

export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  accent: string;
}

export const features: Feature[] = [
  { icon: ImageIcon, title: 'Image Analysis', description: 'Pixel-level forensic inspection of photographs with GAN artifact and noise profiling.', accent: 'from-cyan-400 to-blue-500' },
  { icon: Video, title: 'Video Analysis', description: 'Frame-by-frame temporal analysis detecting face-swap and lip-sync inconsistencies.', accent: 'from-violet-400 to-fuchsia-500' },
  { icon: AudioLines, title: 'Voice Analysis', description: 'Spectrogram-based synthetic voice and clone detection across any language.', accent: 'from-emerald-400 to-cyan-500' },
  { icon: ScanFace, title: 'Face Swap Detection', description: 'Facial landmark tracking reveals boundary blending and geometry mismatches.', accent: 'from-amber-400 to-orange-500' },
  { icon: Sparkles, title: 'GAN Artifact Detection', description: 'Identifies generative adversarial network fingerprints invisible to the eye.', accent: 'from-pink-400 to-rose-500' },
  { icon: FileJson, title: 'Metadata Analysis', description: 'EXIF, C2PA and provenance verification against tampered or stripped metadata.', accent: 'from-cyan-400 to-teal-500' },
  { icon: Flame, title: 'Heatmap Visualization', description: 'Attention heatmaps show exactly where the model sees manipulation.', accent: 'from-orange-400 to-red-500' },
  { icon: Gauge, title: 'Confidence Score', description: 'Calibrated probability scoring with uncertainty estimation for every verdict.', accent: 'from-violet-400 to-indigo-500' },
  { icon: BrainCircuit, title: 'Explainable AI', description: 'Human-readable reasoning — never a black box. Every flag is justified.', accent: 'from-cyan-400 to-violet-500' },
  { icon: Zap, title: 'Real-time Processing', description: 'Sub-two-second inference on edge GPUs and cloud clusters alike.', accent: 'from-yellow-400 to-amber-500' },
  { icon: Cloud, title: 'Cloud API', description: 'REST and gRPC endpoints with streaming results and webhook callbacks.', accent: 'from-sky-400 to-cyan-500' },
  { icon: ShieldAlert, title: 'Threat Intelligence', description: 'Live feed of global deepfake incidents and emerging attack signatures.', accent: 'from-red-400 to-rose-500' },
];

export interface CaseStudy {
  category: string;
  title: string;
  description: string;
  metric: string;
  metricLabel: string;
  accent: string;
}

export const caseStudies: CaseStudy[] = [
  { category: 'Political Deepfake', title: 'Synthetic broadcast of a head of state', description: 'A fabricated 90-second clip circulated during an election cycle was flagged in 1.2 seconds with 99.4% deepfake probability.', metric: '99.4%', metricLabel: 'Deepfake probability', accent: 'from-red-500/20 to-orange-500/20' },
  { category: 'Financial Fraud', title: 'CEO voice clone authorizing a transfer', description: 'A synthetic voice impersonating an executive requested an urgent wire transfer. Voice clone score: 96.1%.', metric: '96.1%', metricLabel: 'Voice clone score', accent: 'from-amber-500/20 to-yellow-500/20' },
  { category: 'Identity Theft', title: 'Stolen selfie used to open accounts', description: 'A replayed and face-swapped identity verification selfie was caught via blink-rate and liveness analysis.', metric: '0.2/s', metricLabel: 'Blink rate detected', accent: 'from-cyan-500/20 to-blue-500/20' },
  { category: 'Voice Scam', title: 'Family member impersonation call', description: 'Emotion and pitch analysis revealed a cloned voice attempting to defraud a victim.', metric: '94.8%', metricLabel: 'Synthetic voice score', accent: 'from-violet-500/20 to-fuchsia-500/20' },
  { category: 'Fake Interviews', title: 'Fabricated celebrity statement', description: 'Lip-sync mismatch and jaw-geometry drift exposed a manipulated interview recording.', metric: '88ms', metricLabel: 'Lip-sync offset', accent: 'from-emerald-500/20 to-teal-500/20' },
  { category: 'Media Manipulation', title: 'Altered protest photograph', description: 'Shadow inconsistency and compression artifacts revealed elements added after capture.', metric: '3', metricLabel: 'Regions flagged', accent: 'from-pink-500/20 to-rose-500/20' },
];

export interface AIInsight {
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
}

export const aiInsights: AIInsight[] = [
  { title: 'Eye blinking inconsistency', description: 'Blink frequency of 0.2/s deviates 4x below the natural human baseline of 0.8/s.', severity: 'high' },
  { title: 'Lip sync mismatch', description: 'Audio-to-mouth alignment offset of 88ms detected across 34% of frames.', severity: 'high' },
  { title: 'Pixel interpolation', description: 'Bilinear interpolation artifacts concentrated around the jawline and hair boundary.', severity: 'medium' },
  { title: 'GAN fingerprints', description: 'Spectral fingerprint matches the StyleGAN3 generator family with 91% confidence.', severity: 'high' },
  { title: 'Metadata mismatch', description: 'EXIF timestamp conflicts with C2PA provenance manifest embedded in the file.', severity: 'medium' },
  { title: 'Shadow inconsistency', description: 'Shadow direction implies a light source 47° off the photographed environment.', severity: 'medium' },
  { title: 'Lighting inconsistency', description: 'Facial specular highlights contradict the ambient illumination of the scene.', severity: 'medium' },
  { title: 'Face geometry mismatch', description: 'Inter-pupillary distance falls outside the anthropometric range for the claimed identity.', severity: 'low' },
];

export interface AIModel {
  name: string;
  fullName: string;
  description: string;
}

export const aiModels: AIModel[] = [
  { name: 'CNN', fullName: 'Convolutional Neural Network', description: 'Hierarchical feature extractors that learn spatial patterns — edges, textures, and structures — directly from pixels.' },
  { name: 'ViT', fullName: 'Vision Transformer', description: 'Self-attention over image patches captures global relationships that CNNs miss, ideal for subtle global manipulation.' },
  { name: 'EfficientNet', fullName: 'EfficientNet Architecture', description: 'Scaled compound architecture delivering state-of-the-art accuracy with a fraction of the parameters.' },
  { name: 'Audio Spec', fullName: 'Audio Spectrogram Models', description: 'Transforms waveforms into time-frequency spectrograms where synthetic voice artifacts become visible.' },
  { name: 'Landmark', fullName: 'Facial Landmark Detection', description: '68-point geometric tracking of facial features to measure blink, gaze, and expression dynamics.' },
  { name: 'Liveness', fullName: 'Liveness Detection', description: 'Determines whether a face is physically present or a replayed digital reproduction.' },
  { name: 'GAN Det', fullName: 'GAN Detection', description: 'Specialized classifiers trained to recognize the fingerprints left by generative models.' },
  { name: 'Transformer', fullName: 'Transformer Models', description: 'Sequence models that reason across frames and audio for temporal and multimodal forgery detection.' },
];

export const stats = [
  { value: 8, suffix: '', decimals: 0, label: 'Detector families explained' },
  { value: 8, suffix: '', decimals: 0, label: 'Signals in the sample report' },
  { value: 6, suffix: '', decimals: 0, label: 'Illustrative scenarios' },
  { value: 4, suffix: '', decimals: 0, label: 'App pages' },
  { value: 100, suffix: '%', decimals: 0, label: 'Runs in your browser' },
];

export const navLinks = [
  { label: 'Features', href: '/#features' },
  { label: 'Analyze', href: '/#analyze' },
  { label: 'Results', href: '/results' },
  { label: 'Threat Map', href: '/#cyber' },
  { label: 'Scenarios', href: '/#case-studies' },
  { label: 'API', href: '/api' },
  { label: 'About AI', href: '/about' },
];
