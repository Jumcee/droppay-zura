import Link from 'next/link';
import Cover from './Cover';

export default function ProductCard({ product }) {
  return (
    <Link className="product" href={`/product/${product.id}`}>
      <Cover product={product} />
      <h3>{product.title}</h3>
      <p className="meta"><span className="price">{product.price} {product.asset}</span><span>{product.kind}, {product.size}</span></p>
    </Link>
  );
}
