import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { ProductForm } from '@/components/forms';
export default async function Page() {
  if (!(await currentUser())) redirect('/login');
  return <><h1>Add a product</h1><ProductForm /></>;
}
