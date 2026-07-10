import { Doughnut, Radar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  RadialLinearScale,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { motion } from 'framer-motion';
import { SectionHeading } from '@/components/common/SectionHeading';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, RadialLinearScale, ArcElement, Tooltip, Legend, Filler);

const baseFont = { family: 'Inter', size: 11 };

function GlassCard({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5 }}
      className={`rounded-3xl glass p-6 ${className ?? ''}`}
    >
      <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </motion.div>
  );
}

export function ResultsCharts() {
  const doughnutData = {
    labels: ['GAN Artifacts', 'Face Swap', 'Metadata Mismatch', 'Lighting', 'Authentic'],
    datasets: [
      {
        data: [34, 28, 18, 12, 8],
        backgroundColor: ['#8B5CF6', '#00E5FF', '#38BDF8', '#f59e0b', '#10b981'],
        borderColor: 'rgba(15,23,42,0.6)',
        borderWidth: 3,
        hoverOffset: 8,
      },
    ],
  };

  const radarData = {
    labels: ['Face Geometry', 'Blink Rate', 'Lip Sync', 'Skin Texture', 'Shadow', 'Lighting', 'Metadata'],
    datasets: [
      {
        label: 'Manipulation Score',
        data: [78, 92, 85, 60, 70, 65, 88],
        backgroundColor: 'rgba(139,92,246,0.2)',
        borderColor: '#8B5CF6',
        pointBackgroundColor: '#00E5FF',
        pointBorderColor: '#fff',
        borderWidth: 2,
      },
    ],
  };

  const timelineData = {
    labels: Array.from({ length: 30 }, (_, i) => `${i}s`),
    datasets: [
      {
        label: 'Deepfake Probability',
        data: Array.from({ length: 30 }, (_, i) => 40 + Math.sin(i / 3) * 25 + (i > 15 ? 20 : 0) + Math.random() * 8),
        borderColor: '#00E5FF',
        backgroundColor: 'rgba(0,229,255,0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
      },
    ],
  };

  const commonOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#94a3b8', font: baseFont } },
    },
  };

  return (
    <section className="relative py-16">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading
          eyebrow="Analytics"
          title={<>Detection <span className="text-gradient">breakdown</span></>}
          description="Interactive charts showing where and how manipulation was detected."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          <GlassCard title="Detection Breakdown" className="lg:col-span-1">
            <div className="h-64">
              <Doughnut
                data={doughnutData}
                options={{ ...commonOpts, cutout: '65%', plugins: { ...commonOpts.plugins, legend: { position: 'bottom', labels: { color: '#94a3b8', font: baseFont, padding: 12 } } } }}
              />
            </div>
          </GlassCard>

          <GlassCard title="Manipulation Radar" className="lg:col-span-1">
            <div className="h-64">
              <Radar
                data={radarData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    r: {
                      angleLines: { color: 'rgba(148,163,184,0.1)' },
                      grid: { color: 'rgba(148,163,184,0.1)' },
                      pointLabels: { color: '#94a3b8', font: baseFont },
                      ticks: { display: false },
                      suggestedMin: 0,
                      suggestedMax: 100,
                    },
                  },
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          </GlassCard>

          <GlassCard title="Confidence Over Time" className="lg:col-span-1">
            <div className="h-64">
              <Line
                data={timelineData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  scales: {
                    x: { ticks: { color: '#64748b', font: baseFont, maxTicksLimit: 8 }, grid: { display: false } },
                    y: { ticks: { color: '#64748b', font: baseFont }, grid: { color: 'rgba(148,163,184,0.08)' }, suggestedMin: 0, suggestedMax: 100 },
                  },
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
