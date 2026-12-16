import { notFound, redirect } from 'next/navigation';
import { get } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { publicProduct } from '@/lib/products';
import { ProductForm } from '@/components/forms';
export default async function Page({ params }) {
  const user = await currentUser();
  if (!user) redirect('/login');
  const p = get('SELECT * FROM products WHERE id = ? AND creator_id = ?', (await params).id, user.id);
  if (!p) notFound();
  return <><h1>Edit product</h1><ProductForm product={publicProduct(p)} /></>;
}
