import type { Metadata } from 'next';
import SiteNav from '../../components/SiteNav';
import ProjectGrid from '../../components/ProjectGrid';
import { getContent } from '../../lib/storage';

export const dynamic = 'force-dynamic'; // always shows what was last saved in /admin

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return { title: 'Projects', description: `Videos, websites and design work by ${site.name}.` };
}

export default async function ProjectsPage() {
  const { projects, categories } = await getContent();
  return (
    <div className="page-shell">
      <SiteNav lined />
      <ProjectGrid projects={projects} categories={categories} />
    </div>
  );
}
