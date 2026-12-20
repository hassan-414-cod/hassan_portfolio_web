import { loginRequired, isAdmin } from '../../lib/auth';
import { getContent, storageMode } from '../../lib/storage';
import LoginForm from '../../components/admin/LoginForm';
import AdminEditor from '../../components/admin/AdminEditor';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!(await isAdmin())) return <LoginForm />;

  const content = await getContent();
  return <AdminEditor initial={content} mode={storageMode()} locked={loginRequired()} />;
}
