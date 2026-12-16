import Checkout from '@/components/Checkout';
export default async function Page({ params }) { return <Checkout id={(await params).id} />; }
