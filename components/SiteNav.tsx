import Navbar from './Navbar';
import { getContent } from '../lib/storage';

/* The top bar with the name taken from the saved content. Use this on every page. */
export default async function SiteNav({ lined = false }: { lined?: boolean }) {
  const { site, home } = await getContent();
  return <Navbar name={site.name} lined={lined} services={home.services.length > 0} />;
}
