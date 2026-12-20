import Navbar from './Navbar';
import { getContent } from '../lib/storage';

/* The top bar with the name and email taken from the saved content. Use this on every page. */
export default async function SiteNav({ lined = false }: { lined?: boolean }) {
  const { site } = await getContent();
  return <Navbar name={site.name} email={site.email} lined={lined} />;
}
